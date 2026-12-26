import { describe, it, expect } from 'vitest';
import {
  EVALUATION_STANDARDS,
  CANONICAL_GRADE_BANDS,
  classifyCanonicalGrade,
  formatCanonicalGradeLabel,
  computePrePostDelta,
  computeUjiLisanPercent,
} from '../src/lib/evaluationStandards';
import {
  classifyOutletType,
  getActiveOperationalOutlets,
  normalizeCrewName,
  isTestOrGarbageKru,
  getActiveCanonicalKru,
  resolveCanonicalEmployeeId,
  computePairedRetentionDelta,
  areAllOjtGatesPassed,
} from '../src/lib/canonicalMaster';
import {
  isDiscontinuedProduct,
  normalizeCanonicalProductName,
  getActiveMasterProducts,
} from '../src/lib/sopProductCatalog';
import { hitungProfilPsikologis } from '../src/data/bankSoalMingguan';

describe('Fase 2 — Evaluation Standards (Single Source of Truth)', () => {
  it('fixes Uji Lisan v2 threshold accuracy: 57/75 = 76% (not 75%)', () => {
    expect(EVALUATION_STANDARDS.ujiLisanV2.passingScore).toBe(57);
    expect(EVALUATION_STANDARDS.ujiLisanV2.maxScore).toBe(75);
    expect(EVALUATION_STANDARDS.ujiLisanV2.passingPercent).toBe(76);
    expect(computeUjiLisanPercent(57)).toBe(76);
  });

  it('unifies Audit Budaya H.A.R.A weight at 25% and OJT composite sums to 100%', () => {
    expect(EVALUATION_STANDARDS.budayaHara.weightPercent).toBe(25);
    const w = EVALUATION_STANDARDS.ojtCompositeWeights;
    expect(w.budayaHara).toBe(0.25);
    const sum = Number((w.harian + w.gates + w.teori + w.budayaHara).toFixed(2));
    expect(sum).toBe(1);
  });

  it('uses canonical grade terms: Mahir (>=85), Lulus (70-84), Remedial (<70)', () => {
    expect(CANONICAL_GRADE_BANDS.map((b) => b.grade)).toEqual(['Mahir', 'Lulus', 'Remedial']);
    expect(classifyCanonicalGrade(90)).toBe('Mahir');
    expect(classifyCanonicalGrade(85)).toBe('Mahir');
    expect(classifyCanonicalGrade(70)).toBe('Lulus');
    expect(classifyCanonicalGrade(84)).toBe('Lulus');
    expect(classifyCanonicalGrade(69.9)).toBe('Remedial');
    expect(formatCanonicalGradeLabel(75)).toBe('Lulus (70–84)');
  });

  it('computes Pre->Post delta cleanly without double rounding (86.9 -> 87.1 = +0.2)', () => {
    expect(computePrePostDelta(86.9, 87.1)).toBe(0.2);
  });
});

describe('Fase 2 — Canonical Master Outlet, Kru & Retention Delta', () => {
  it('filters non-operational outlets, dummy codes, and duplicates', () => {
    expect(classifyOutletType({ kode_outlet: 'HC-CNT01', nama_outlet: 'Outlet Contoh' })).toBe('test');
    expect(classifyOutletType({ kode_outlet: 'HQ', nama_outlet: 'Office' })).toBe('office');
    expect(classifyOutletType({ kode_outlet: 'SPV1', nama_outlet: 'SPV Area Jogja' })).toBe('spv_area');
    expect(classifyOutletType({ kode_outlet: 'POOL', nama_outlet: 'Tim Pooling' })).toBe('pooling');
    expect(classifyOutletType({ kode_outlet: 'EVT', nama_outlet: 'Event : Jl Parangtritis' })).toBe('event');

    const cleaned = getActiveOperationalOutlets([
      { kode_outlet: 'HC-PWR01', nama_outlet: 'Hara Chicken Purworejo', status_aktif: 'Aktif' },
      { kode_outlet: 'HC-PWR02', nama_outlet: 'Purworejo', status_aktif: 'Aktif' },
      { kode_outlet: 'HC-CNT01', nama_outlet: 'Outlet Test', status_aktif: 'Aktif' },
      { kode_outlet: 'HQ', nama_outlet: 'Kantor Lempongsari', status_aktif: 'Aktif' },
      { kode_outlet: 'EVT1', nama_outlet: 'Event : Jl Parangtritis', status_aktif: 'Aktif' },
    ]);
    expect(cleaned.length).toBe(1);
    expect(cleaned[0].kode_outlet).toBe('HC-PWR01');
  });

  it('cleans garbage/test kru rows and strips (New) suffix', () => {
    expect(normalizeCrewName('Budi Santoso (New)')).toBe('Budi Santoso');
    expect(isTestOrGarbageKru({ nama_kru: 'Contoh' })).toBe(true);
    expect(isTestOrGarbageKru({ nama_kru: 'contohhhhh' })).toBe(true);
    expect(isTestOrGarbageKru({ nama_kru: 'Contoh 1' })).toBe(true);
    expect(isTestOrGarbageKru({ nama_kru: 'Akhmad Rusdi Prasetya' })).toBe(false);

    const active = getActiveCanonicalKru([
      { id: 'emp-1', nama_kru: 'Akhmad Rusdi Prasetya', status_aktif: 'Aktif' },
      { id: 'emp-2', nama_kru: 'contohhhhh', status_aktif: 'Aktif' },
    ]);
    expect(active.length).toBe(1);
    expect(resolveCanonicalEmployeeId(active, undefined, 'Akhmad Rusdi')).toBe('emp-1');
  });

  it('returns Menunggu Data OJT when Praktik OJT v2 is empty and pairs strictly by employee_id when present', () => {
    const waiting = computePairedRetentionDelta(
      [{ kru_id: 'emp-1', nama_kru: 'Akhmad Rusdi', skor_akhir: 87 }],
      [],
      [{ kru_id: 'emp-1', nama_kru: 'Akhmad Rusdi', nilai_persen: 61 }],
      [{ id: 'emp-1', nama_kru: 'Akhmad Rusdi Prasetya' }]
    );
    expect(waiting.status).toBe('waiting_ojt');
    expect(waiting.delta).toBeNull();
    expect(waiting.label).toBe('Menunggu Data OJT');

    const paired = computePairedRetentionDelta(
      [
        { kru_id: 'emp-1', nama_kru: 'Akhmad Rusdi Prasetya', skor_akhir: 80 },
        { kru_id: 'emp-2', nama_kru: 'Kru Lain', skor_akhir: 95 },
      ],
      [{ kru_id: 'emp-1', nama_kru: 'Akhmad Rusdi', capaian_persen: 90 }],
      [],
      [{ id: 'emp-1', nama_kru: 'Akhmad Rusdi Prasetya' }]
    );
    expect(paired.status).toBe('ready');
    expect(paired.pairedEmployeeCount).toBe(1);
    expect(paired.delta).toBe(10);
  });

  it('blocks Lulus Bersertifikat when any of Gates 1–4 is missing or failed', () => {
    expect(
      areAllOjtGatesPassed({
        gate_4_day_30: { status: 'LULUS_MANDIRI' } as any,
      })
    ).toBe(false);

    expect(
      areAllOjtGatesPassed({
        gate_1_day_7: { status: 'LULUS_MANDIRI' } as any,
        gate_2_day_14: { status: 'LULUS_BERSYARAT' } as any,
        gate_3_day_21: { status: 'LULUS_MANDIRI' } as any,
        gate_4_day_30: { status: 'LULUS_MANDIRI' } as any,
      })
    ).toBe(true);
  });
});

describe('Fase 2 — SOP Product Normalization & Discontinued Filtering', () => {
  it('archives discontinued menus and filters them from active product lists', () => {
    for (const item of [
      'Nasgor Geprek',
      'Nasi Goreng Telur',
      'Rice Bowl',
      'Kol Goreng',
      'Telur Dadar',
      'Telur Berenda',
      'Milo',
      'Kopi Susu',
      'Tahu Goreng',
      'Tempe',
      'Lemon Tea',
      'Es Jeruk',
    ]) {
      expect(isDiscontinuedProduct(item)).toBe(true);
    }
    const active = getActiveMasterProducts([
      { id: '1', nama: 'Ayam Krispi' } as any,
      { id: '2', nama: 'Nasgor Geprek' } as any,
    ]);
    expect(active.map((p) => p.nama)).toEqual(['Ayam Krispi']);
  });

  it('merges duplicate product strings into canonical names', () => {
    expect(normalizeCanonicalProductName('Indomie (IndomieGeprek)').canonicalName).toBe('Indomie Geprek');
    expect(normalizeCanonicalProductName('Sambal Bawang Extra').canonicalName).toBe('Sambal Bawang');
    expect(normalizeCanonicalProductName('Bayam Krispi').canonicalName).toBe('Bayam Krispi (Spinach)');
    expect(normalizeCanonicalProductName('Spinach').canonicalName).toBe('Bayam Krispi (Spinach)');
    expect(normalizeCanonicalProductName('Teh (Racikan 8 LiterD2)').canonicalName).toBe('Teh (Racikan 8 Liter)');
    expect(normalizeCanonicalProductName('Nasi 4Cup').canonicalName).toBe('Nasi 4 Cup');
  });
});

describe('Fase 2 — Psychological Profile Scoring Bug Fix', () => {
  it('returns Belum Dinilai (0) when no situational/psychological answers exist', () => {
    const res = hitungProfilPsikologis({});
    expect(res.skor_rata_rata).toBe(0);
    expect(res.archetype_name).toBe('Belum Dinilai');
    expect(res.red_flag_detected).toBe(false);
  });
});
