import { describe, it, expect } from 'vitest';
import {
  autoBalanceSK,
  computeAutoScaledQuantities,
  allocateOnboardingTasks,
  formatAllocationForWhatsApp,
  SOP_ALLOCATOR_PRODUCTS,
  resolveSopProductName,
  buildSopQueueForParticipant,
  type AllocatorParticipantState,
} from '../src/lib/smartTaskAllocator';
import { HARA_ONBOARDING_PRODUCTS_MASTER } from '../src/data/haraOnboardingProducts';

function makeParticipants(count: number): AllocatorParticipantState[] {
  return Array.from({ length: count }, (_, i) => ({
    kru_id: `kru-${i + 1}`,
    nama_kru: `Peserta ${i + 1}`,
    kode_outlet: `OUT-${String(i + 1).padStart(2, '0')}`,
    hadir: true,
    sk: i % 2 === 0 ? 'SK I' : 'SK II',
  }));
}

describe('Smart Onboarding Station & Task Allocator', () => {
  it('autoBalanceSK maintains exact ratios and merges <= 4 into SK I', () => {
    const cases: Array<[number, number, number]> = [
      [10, 5, 5],
      [9, 5, 4],
      [8, 4, 4],
      [7, 4, 3],
      [6, 3, 3],
      [5, 3, 2],
      [4, 4, 0],
      [3, 3, 0],
    ];

    cases.forEach(([total, expectedSK1, expectedSK2]) => {
      const balanced = autoBalanceSK(makeParticipants(total));
      const sk1 = balanced.filter((p) => p.sk === 'SK I').length;
      const sk2 = balanced.filter((p) => p.sk === 'SK II').length;
      expect(sk1).toBe(expectedSK1);
      expect(sk2).toBe(expectedSK2);
    });
  });

  it('computeAutoScaledQuantities matches the 3-category scaling matrix & manual overrides', () => {
    // 9–10 orang: 18 porsi Bag II, 18 gelas Minuman
    const tier910 = computeAutoScaledQuantities(10);
    expect(tier910.day1Bag2Total).toBe(18);
    expect(tier910.day2DrinksTotal).toBe(18);
    expect(tier910.quantities['jamur_enoki']).toBe(10);
    expect(tier910.quantities['kentang_goreng']).toBe(10);

    // 7–8 orang: 16 default, 18 with toggle, 13 gelas Minuman
    const tier78 = computeAutoScaledQuantities(8);
    expect(tier78.day1Bag2Total).toBe(16);
    expect(tier78.day2DrinksTotal).toBe(13);
    const tier78Full = computeAutoScaledQuantities(8, { full18Day1Bag2: true });
    expect(tier78Full.day1Bag2Total).toBe(18);
    expect(tier78Full.day2DrinksTotal).toBe(13);

    // 5–6 orang: 12 porsi Bag II, 9 gelas Minuman
    const tier56 = computeAutoScaledQuantities(6);
    expect(tier56.day1Bag2Total).toBe(12);
    expect(tier56.day2DrinksTotal).toBe(9);

    // <= 4 orang: 12 porsi Bag II, 7 gelas Minuman, distinct SK II items remain mandatory
    const tier4 = computeAutoScaledQuantities(4);
    expect(tier4.day1Bag2Total).toBe(12);
    expect(tier4.day2DrinksTotal).toBe(7);
    expect(tier4.quantities['teh_racikan_d1']).toBe(1);
    expect(tier4.quantities['sambal_bawang_d1']).toBe(1);
    expect(tier4.quantities['teh_racikan_d2']).toBe(1);
    expect(tier4.quantities['sambal_daun_jeruk_d2']).toBe(1);

    // Manual override
    const overridden = computeAutoScaledQuantities(8, {
      manualOverrides: { orange_ice: 6, geprek_ori: 3 },
    });
    expect(overridden.quantities['orange_ice']).toBe(6);
    expect(overridden.quantities['geprek_ori']).toBe(3);
  });

  it('enforces zero forbidden heavy pairs on 4-person SKs (8 participants)', () => {
    const plan = allocateOnboardingTasks({
      participants: autoBalanceSK(makeParticipants(8)),
    });
    expect(plan.isMergedSingleSK).toBe(false);
    expect(plan.forbiddenWarnings).toHaveLength(0);
    expect(plan.day1Bag2Total).toBe(16);
    expect(plan.day2DrinksTotal).toBe(13);
  });

  it('enforces exact 3-person SK II Day I & Day II pairing (7 participants)', () => {
    const plan = allocateOnboardingTasks({
      participants: autoBalanceSK(makeParticipants(7)),
    });
    expect(plan.sk1Count).toBe(4);
    expect(plan.sk2Count).toBe(3);

    const sk2 = plan.participants.filter((p) => p.sk === 'SK II');
    const day1Sets = sk2.map((p) => new Set(p.day1Bag1.map((t) => t.productId)));

    // 1. Teh + Spinach + Scramble
    expect(
      day1Sets.some(
        (s) => s.has('teh_racikan_d1') && s.has('spinach_d1') && s.has('scramble_egg_d1')
      )
    ).toBe(true);
    // 2. Sambal Bawang + Terong + Indomie
    expect(
      day1Sets.some(
        (s) => s.has('sambal_bawang_d1') && s.has('terong_krispi_d1') && s.has('indomie_d1')
      )
    ).toBe(true);
    // 3. Ayam + Ayam Utuh
    expect(
      day1Sets.some((s) => s.has('ayam_krispi_d1') && s.has('ayam_utuh_d1'))
    ).toBe(true);

    // Day II SK II (3 people): Teh + Sambal Daun Jeruk paired on 1 person
    expect(
      sk2.some((p) => {
        const ids = new Set(p.day2Main.map((t) => t.productId));
        return ids.has('teh_racikan_d2') && ids.has('sambal_daun_jeruk_d2');
      })
    ).toBe(true);
  });

  it('splits Ayam Krispi and Ayam Utuh across 2 people on 5-person SKs (10 participants)', () => {
    const plan = allocateOnboardingTasks({
      participants: autoBalanceSK(makeParticipants(10)),
    });
    expect(plan.sk1Count).toBe(5);
    expect(plan.sk2Count).toBe(5);

    ['SK I', 'SK II'].forEach((sk) => {
      const group = plan.participants.filter((p) => p.sk === sk);
      const both = group.some((p) => {
        const ids = new Set(p.day1Bag1.map((t) => t.productId));
        return ids.has('ayam_krispi_d1') && ids.has('ayam_utuh_d1');
      });
      expect(both).toBe(false);
    });
  });

  it('marks Enoki first, prioritizes non-blender for Sambal Matah, pairs MS Coklat + Susu Coklat, and orders Blender waves', () => {
    const plan = allocateOnboardingTasks({
      participants: autoBalanceSK(makeParticipants(8)),
    });

    // Jamur Enoki mandatory first on every crew member
    plan.participants.forEach((p) => {
      expect(p.day2AllCrew[0].productId).toBe('jamur_enoki');
      expect(p.day2AllCrew[0].isFirstMandatoryDay2).toBe(true);
    });

    // MS Coklat holder also carries Susu Coklat
    const msCoklatHolders = plan.participants.filter((p) =>
      p.day2Drinks.some((d) => d.productId === 'ms_coklat')
    );
    expect(msCoklatHolders.length).toBeGreaterThan(0);
    expect(
      msCoklatHolders.some((p) => p.day2Drinks.some((d) => d.productId === 'susu_coklat'))
    ).toBe(true);

    // Sambal Matah holder prioritized with 0 blender usage when team size > total milkshakes (8 > 6)
    const matahHolder = plan.participants.find((p) =>
      p.day2Main.some((t) => t.productId === 'sambal_matah_d2')
    );
    expect(matahHolder?.blenderUsesDay2).toBe(0);

    // Blender waves exact flavor order
    expect(plan.blenderWaves.map((w) => w.flavor)).toEqual(['Vanilla', 'Strawberry', 'Coklat']);
    expect(plan.blenderWaves[0].rizeAfterLabel).toBe('Bilas 1×');
    expect(plan.blenderWaves[1].rizeAfterLabel).toBe('Bilas 1×');
    expect(plan.blenderWaves[2].rizeAfterLabel).toBeNull();
  });

  it('formats WhatsApp summary with key sections for Day I & Day II', () => {
    const plan = allocateOnboardingTasks({
      participants: autoBalanceSK(makeParticipants(8)),
    });
    const waDay1 = formatAllocationForWhatsApp({
      batchName: 'Batch Uji',
      batchNumber: 'OB-01',
      day: 'Day I',
      plan,
    });
    expect(waDay1).toContain('DAY I');
    expect(waDay1).toContain('OB-01');
    expect(waDay1).toContain('STATION KERJA I (SK I)');
    expect(waDay1).toContain('STATION KERJA II (SK II)');

    const waDay2 = formatAllocationForWhatsApp({
      batchName: 'Batch Uji',
      batchNumber: 'OB-01',
      day: 'Day II',
      plan,
    });
    expect(waDay2).toContain('ANTRIAN 1 BLENDER');
    expect(waDay2).toContain('Vanilla');
    expect(waDay2).toContain('Strawberry');
    expect(waDay2).toContain('Coklat');
  });

  it('maps every allocator product ID to an existing official SOP product in Penilaian Praktik', () => {
    const validNames = new Set(HARA_ONBOARDING_PRODUCTS_MASTER.map((p) => p.nama));
    SOP_ALLOCATOR_PRODUCTS.forEach((prod) => {
      const mapped = resolveSopProductName(prod.id);
      expect(mapped, `Missing SOP mapping for ${prod.id}`).toBeTruthy();
      expect(validNames.has(mapped!), `Mapped SOP name "${mapped}" not found for ${prod.id}`).toBe(true);
    });

    const plan = allocateOnboardingTasks({
      participants: autoBalanceSK(makeParticipants(8)),
    });
    const first = plan.participants[0];
    const day1Queue = buildSopQueueForParticipant(first, 'Day I');
    const day2Queue = buildSopQueueForParticipant(first, 'Day II');
    expect(day1Queue.length).toBeGreaterThan(0);
    expect(day2Queue.length).toBeGreaterThan(0);
    expect(new Set(day1Queue).size).toBe(day1Queue.length);
    expect(new Set(day2Queue).size).toBe(day2Queue.length);
    day1Queue.forEach((name) => expect(validNames.has(name)).toBe(true));
    day2Queue.forEach((name) => expect(validNames.has(name)).toBe(true));
  });

  it('guarantees zero duplicate products per person and fair Bagian I & II allocation for 4-10 participants', () => {
    [4, 5, 6, 7, 8, 9, 10].forEach((count) => {
      const plan = allocateOnboardingTasks({
        participants: autoBalanceSK(makeParticipants(count)),
      });

      const bag1Counts = plan.participants.map((p) => p.day1Bag1.length);
      const bag2Counts = plan.participants.map((p) => p.day1Bag2.length);

      // Every participant must get tasks in BOTH Bagian I (sesi 1) and Bagian II (sesi 2)
      bag1Counts.forEach((c) => expect(c, `Bag I empty for count=${count}`).toBeGreaterThanOrEqual(1));
      bag2Counts.forEach((c) => expect(c, `Bag II empty for count=${count}`).toBeGreaterThanOrEqual(1));

      // Bagian II distribution must be fair (max - min <= 1)
      expect(Math.max(...bag2Counts) - Math.min(...bag2Counts), `Bag II unfair for count=${count}: ${bag2Counts}`).toBeLessThanOrEqual(1);

      // Zero duplicate product IDs within each person's Day I (Bag I + Bag II) and Day II (All Crew + Main + Drinks)
      plan.participants.forEach((p) => {
        const d1Ids = [...p.day1Bag1, ...p.day1Bag2].map((t) => t.productId);
        expect(new Set(d1Ids).size, `Duplicate Day I product for ${p.nama_kru} (n=${count})`).toBe(d1Ids.length);
        p.day1Bag2.forEach((t) => {
          expect(t.qty, `Duplicate qty for ${t.productId} on ${p.nama_kru} (n=${count})`).toBe(1);
        });

        const d2Ids = [...p.day2AllCrew, ...p.day2Main, ...p.day2Drinks].map((t) => t.productId);
        expect(new Set(d2Ids).size, `Duplicate Day II product for ${p.nama_kru} (n=${count})`).toBe(d2Ids.length);
        p.day2Drinks.forEach((t) => {
          if ((plan.quantities[t.productId] || 0) <= count) {
            expect(t.qty, `Duplicate drink qty for ${t.productId} on ${p.nama_kru} (n=${count})`).toBe(1);
          }
        });
      });
    });
  });

  it('balances gender (L/P) and kru baru/lama evenly across SK I and SK II', () => {
    const mixed: AllocatorParticipantState[] = [
      { kru_id: '1', nama_kru: 'A', jenis_kelamin: 'L', status_kru: 'baru', kode_outlet: 'O1', hadir: true, sk: 'SK I' },
      { kru_id: '2', nama_kru: 'B', jenis_kelamin: 'L', status_kru: 'baru', kode_outlet: 'O2', hadir: true, sk: 'SK I' },
      { kru_id: '3', nama_kru: 'C', jenis_kelamin: 'L', status_kru: 'lama', kode_outlet: 'O3', hadir: true, sk: 'SK I' },
      { kru_id: '4', nama_kru: 'D', jenis_kelamin: 'L', status_kru: 'lama', kode_outlet: 'O4', hadir: true, sk: 'SK I' },
      { kru_id: '5', nama_kru: 'E', jenis_kelamin: 'P', status_kru: 'baru', kode_outlet: 'O5', hadir: true, sk: 'SK II' },
      { kru_id: '6', nama_kru: 'F', jenis_kelamin: 'P', status_kru: 'baru', kode_outlet: 'O6', hadir: true, sk: 'SK II' },
      { kru_id: '7', nama_kru: 'G', jenis_kelamin: 'P', status_kru: 'lama', kode_outlet: 'O7', hadir: true, sk: 'SK II' },
      { kru_id: '8', nama_kru: 'H', jenis_kelamin: 'P', status_kru: 'lama', kode_outlet: 'O8', hadir: true, sk: 'SK II' },
    ];
    const balanced = autoBalanceSK(mixed);
    const sk1 = balanced.filter((p) => p.sk === 'SK I');
    const sk2 = balanced.filter((p) => p.sk === 'SK II');
    expect(sk1.length).toBe(4);
    expect(sk2.length).toBe(4);
    expect(sk1.filter((p) => p.jenis_kelamin === 'L').length).toBe(2);
    expect(sk1.filter((p) => p.jenis_kelamin === 'P').length).toBe(2);
    expect(sk1.filter((p) => p.status_kru === 'baru').length).toBe(2);
    expect(sk1.filter((p) => p.status_kru === 'lama').length).toBe(2);

    // Odd total (9 participants: 5L 4P, 5 Baru 4 Lama) -> diff <= 1 on every dimension
    const oddMixed: AllocatorParticipantState[] = [
      ...mixed,
      { kru_id: '9', nama_kru: 'I', jenis_kelamin: 'L', status_kru: 'baru', kode_outlet: 'O9', hadir: true, sk: 'SK I' },
    ];
    const oddBalanced = autoBalanceSK(oddMixed);
    const o1 = oddBalanced.filter((p) => p.sk === 'SK I');
    const o2 = oddBalanced.filter((p) => p.sk === 'SK II');
    expect(Math.abs(o1.length - o2.length)).toBeLessThanOrEqual(1);
    expect(Math.abs(o1.filter((p) => p.jenis_kelamin === 'L').length - o2.filter((p) => p.jenis_kelamin === 'L').length)).toBeLessThanOrEqual(1);
    expect(Math.abs(o1.filter((p) => p.jenis_kelamin === 'P').length - o2.filter((p) => p.jenis_kelamin === 'P').length)).toBeLessThanOrEqual(1);
    expect(Math.abs(o1.filter((p) => p.status_kru === 'baru').length - o2.filter((p) => p.status_kru === 'baru').length)).toBeLessThanOrEqual(1);
    expect(Math.abs(o1.filter((p) => p.status_kru === 'lama').length - o2.filter((p) => p.status_kru === 'lama').length)).toBeLessThanOrEqual(1);
  });
});
