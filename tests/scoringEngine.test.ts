import { describe, it, expect } from 'vitest';
import {
  calculatePracticeScore503020,
  computeSpeedScore,
  buildPracticeDedupKey,
  findDuplicatePracticeRecord,
} from '../src/lib/scoringEngine';

describe('SOP Practice Scoring Engine (50/30/20)', () => {
  it('computes exact 50/30/20 weighted score and Lulus status', () => {
    const res = calculatePracticeScore503020({
      skorProsedur: 90,
      skorWaktu: 80,
      skorKnowledge: 100,
    });
    // 90*0.5 + 80*0.3 + 100*0.2 = 45 + 24 + 20 = 89
    expect(res.skorAkhir).toBe(89);
    expect(res.statusKelulusan).toBe('Lulus');
    expect(res.gagalTitikKritis).toBe(false);
  });

  it('caps final score at 65 and fails when gagalTitikKritis is true', () => {
    const res = calculatePracticeScore503020({
      skorProsedur: 95,
      skorWaktu: 100,
      skorKnowledge: 90,
      gagalTitikKritis: true,
    });
    expect(res.skorAkhir).toBe(65);
    expect(res.statusKelulusan).toBe('Tidak Lulus');
  });

  it('classifies score between 70 and 79 as Perlu Pendampingan', () => {
    const res = calculatePracticeScore503020({
      skorProsedur: 75,
      skorWaktu: 75,
      skorKnowledge: 75,
    });
    expect(res.skorAkhir).toBe(75);
    expect(res.statusKelulusan).toBe('Perlu Pendampingan');
  });

  it('clamps out-of-range inputs cleanly', () => {
    const res = calculatePracticeScore503020({
      skorProsedur: 140,
      skorWaktu: -20,
      skorKnowledge: NaN,
    });
    expect(res.skorProsedur).toBe(100);
    expect(res.skorWaktu).toBe(0);
    expect(res.skorKnowledge).toBe(0);
    expect(res.skorAkhir).toBe(50);
    expect(res.statusKelulusan).toBe('Tidak Lulus');
  });

  it('scores speed 100 when within target and penalizes overtime smoothly', () => {
    expect(computeSpeedScore(120, 180)).toBe(100);
    expect(computeSpeedScore(180, 180)).toBe(100);
    // 20% overtime -> 80
    expect(computeSpeedScore(216, 180)).toBe(80);
    // Extreme overtime floored at 30
    expect(computeSpeedScore(600, 180)).toBe(30);
    expect(computeSpeedScore(0, 180)).toBe(0);
  });
});

describe('Anti-Duplicate Practice Assessment Protection', () => {
  const existing = [
    {
      id: 'rec-1',
      batch_id: 'BATCH-12',
      kru_id: 'kru-01',
      nama_kru: 'Budi Santoso',
      produk_nama: 'Ayam Geprek Original',
      kode_sop: 'SOP-GPK-01',
      tanggal: '2026-12-10T08:30:00.000Z',
    },
  ];

  it('detects duplicate assessment on same batch, crew, product, and date', () => {
    const dup = findDuplicatePracticeRecord(existing, {
      batch_id: 'batch-12',
      kru_id: 'kru-01',
      kode_sop: 'sop-gpk-01',
      tanggal: '2026-12-10T15:00:00.000Z',
    });
    expect(dup?.id).toBe('rec-1');
  });

  it('allows assessment on a different date or when editing same record ID', () => {
    const diffDate = findDuplicatePracticeRecord(existing, {
      batch_id: 'BATCH-12',
      kru_id: 'kru-01',
      kode_sop: 'SOP-GPK-01',
      tanggal: '2026-12-11',
    });
    expect(diffDate).toBeNull();

    const selfEdit = findDuplicatePracticeRecord(
      existing,
      {
        batch_id: 'BATCH-12',
        kru_id: 'kru-01',
        kode_sop: 'SOP-GPK-01',
        tanggal: '2026-12-10',
      },
      'rec-1'
    );
    expect(selfEdit).toBeNull();
  });

  it('normalizes whitespace and casing in dedup key', () => {
    const k1 = buildPracticeDedupKey({
      batch_id: '  B1 ',
      nama_kru: 'Siti   Aminah',
      produk_nama: 'Es Teh Manis',
      tanggal: '2026-12-11T09:00:00Z',
    });
    const k2 = buildPracticeDedupKey({
      batch_id: 'b1',
      nama_kru: 'siti aminah',
      produk_nama: 'es  teh  manis',
      tanggal: '2026-12-11',
    });
    expect(k1).toBe(k2);
  });
});
