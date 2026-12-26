import { describe, it, expect } from 'vitest';
import {
  resolveCanonicalOutletCode,
  backfillPracticeKruIds,
  recoverMissingPracticeBatchIds,
  deduplicateHistoricalPractices,
  auditDataIntegrity,
} from '../src/lib/dataIntegrityRepair';
import type { Kru, OnboardingBatch, Outlet, PenilaianPraktikOnboardingProduk } from '../src/types';

const SAMPLE_OUTLETS: Outlet[] = [
  { id: '1', kode_outlet: 'HC-MGL01', nama_outlet: 'Magelang Tidar', alamat: '', kepala_outlet: 'Budi', area_supervisor: '', status_aktif: 'Aktif', created_at: '2026-10-01T00:00:00Z' },
  { id: '2', kode_outlet: 'HC-POOL01', nama_outlet: 'Crew Support Mobile Outlet (Tim Pooling)', alamat: '', kepala_outlet: '', area_supervisor: '', status_aktif: 'Aktif', created_at: '2026-10-01T00:00:00Z' },
  { id: '3', kode_outlet: 'HC-LMP01', nama_outlet: 'Kantor Lempongsari', alamat: '', kepala_outlet: '', area_supervisor: '', status_aktif: 'Aktif', created_at: '2026-10-01T00:00:00Z' },
  { id: '4', kode_outlet: 'HC-DMA01', nama_outlet: 'Jl Damai', alamat: '', kepala_outlet: '', area_supervisor: '', status_aktif: 'Aktif', created_at: '2026-10-01T00:00:00Z' },
  { id: '5', kode_outlet: 'HC-PRS01', nama_outlet: 'Hara Chicken Jl Paris', alamat: '', kepala_outlet: '', area_supervisor: '', status_aktif: 'Aktif', created_at: '2026-10-01T00:00:00Z' },
  { id: '6', kode_outlet: 'HC-KLK01', nama_outlet: 'Hara Chicken Kalakijo', alamat: '', kepala_outlet: '', area_supervisor: '', status_aktif: 'Aktif', created_at: '2026-10-01T00:00:00Z' },
];

describe('Data Integrity & Canonicalization Engine', () => {
  it('resolves free-text outlet names and aliases to canonical HC-XXX codes', () => {
    expect(resolveCanonicalOutletCode('Magelang Tidar', SAMPLE_OUTLETS)).toBe('HC-MGL01');
    expect(resolveCanonicalOutletCode('hc-mgl01', SAMPLE_OUTLETS)).toBe('HC-MGL01');
    expect(resolveCanonicalOutletCode('Pooling', SAMPLE_OUTLETS)).toBe('HC-POOL01');
    expect(resolveCanonicalOutletCode('Support Mobile Outlet', SAMPLE_OUTLETS)).toBe('HC-POOL01');
    expect(resolveCanonicalOutletCode('Office', SAMPLE_OUTLETS)).toBe('HC-LMP01');
    expect(resolveCanonicalOutletCode('TC-LMP01', SAMPLE_OUTLETS)).toBe('HC-LMP01');
    expect(resolveCanonicalOutletCode('Damai', SAMPLE_OUTLETS)).toBe('HC-DMA01');
    expect(resolveCanonicalOutletCode('Jl Parangtritis', SAMPLE_OUTLETS)).toBe('HC-PRS01');
    expect(resolveCanonicalOutletCode('Kalakijo', SAMPLE_OUTLETS)).toBe('HC-KLK01');
    // Unregistered outlet names must remain intact (non-destructive)
    expect(resolveCanonicalOutletCode('Blok O', SAMPLE_OUTLETS)).toBe('Blok O');
  });

  it('backfills missing kru_id using normalized name and outlet tie-breaker', () => {
    const kruList: Kru[] = [
      { id: 'kru-1', nama_kru: 'Rizky Pratama', jabatan: 'Crew', divisi: 'Kitchen', kode_outlet: 'HC-MGL01', tanggal_masuk: '2026-10-01', status_aktif: 'Aktif', created_at: '2026-10-01T00:00:00Z' },
      { id: 'kru-2', nama_kru: 'Rizky Pratama', jabatan: 'Crew', divisi: 'Kasir', kode_outlet: 'HC-DMA01', tanggal_masuk: '2026-10-01', status_aktif: 'Aktif', created_at: '2026-10-01T00:00:00Z' },
    ];
    const practices: PenilaianPraktikOnboardingProduk[] = [
      {
        id: 'p1',
        tanggal: '2026-10-23',
        batch_id: 'batch-1',
        nama_kru: '  rizky   pratama ',
        kode_outlet: 'Damai',
        produk_nama: 'Ayam Crispy',
        skor_akhir: 86,
      } as PenilaianPraktikOnboardingProduk,
    ];

    const res = backfillPracticeKruIds(practices, kruList, SAMPLE_OUTLETS);
    expect(res.backfilledCount).toBe(1);
    expect(res.normalizedOutletCount).toBe(1);
    expect(res.records[0].kru_id).toBe('kru-2');
    expect(res.records[0].kode_outlet).toBe('HC-DMA01');
    expect(res.records[0].nama_outlet).toBe('Jl Damai');
  });

  it('recovers missing batch_id via participant match or batch date window', () => {
    const batches: OnboardingBatch[] = [
      {
        id: 'batch-oct-23',
        nama_batch: 'Batch 23-24 Okt 2026',
        tanggal_mulai: '2026-10-23',
        tanggal_selesai: '2026-10-24',
        peserta: [{ kru_id: 'kru-10', nama_kru: 'Ani Wijaya', kode_outlet: 'HC-MGL01' }],
      } as OnboardingBatch,
    ];
    const practices: PenilaianPraktikOnboardingProduk[] = [
      { id: 'p-member', tanggal: '2026-10-25', batch_id: '', nama_kru: 'Ani Wijaya', produk_nama: 'Sup Sayur' } as PenilaianPraktikOnboardingProduk,
      { id: 'p-date', tanggal: '2026-10-23', batch_id: '', nama_kru: 'Budi Santoso', produk_nama: 'Sup Sayur' } as PenilaianPraktikOnboardingProduk,
    ];

    const res = recoverMissingPracticeBatchIds(practices, batches);
    expect(res.recoveredCount).toBe(2);
    expect(res.records[0].batch_id).toBe('batch-oct-23');
    expect(res.records[1].batch_id).toBe('batch-oct-23');
  });

  it('deduplicates historical practice records while preserving the most complete record', () => {
    const practices: PenilaianPraktikOnboardingProduk[] = [
      {
        id: 'prak-1700000000001',
        tanggal: '2026-10-23',
        batch_id: 'batch-oct-23',
        nama_kru: 'Budi Santoso',
        produk_nama: 'Sup Sayur',
        skor_akhir: 75,
      } as PenilaianPraktikOnboardingProduk,
      {
        id: 'prak-1700000000099',
        tanggal: '2026-10-23',
        batch_id: 'batch-oct-23',
        kru_id: 'kru-budi',
        nama_kru: 'Budi Santoso',
        produk_nama: 'Sup Sayur',
        skor_prosedur: 90,
        skor_waktu: 85,
        skor_knowledge: 80,
        waktu_detik: 165,
        skor_akhir: 87,
        catatan: 'Lengkap dan cepat',
      } as PenilaianPraktikOnboardingProduk,
    ];

    const res = deduplicateHistoricalPractices(practices);
    expect(res.removedDuplicateCount).toBe(1);
    expect(res.records).toHaveLength(1);
    expect(res.records[0].id).toBe('prak-1700000000099');
  });

  it('audits fixable integrity anomalies accurately without mutating inputs', () => {
    const kru: Kru[] = [
      { id: 'k1', nama_kru: 'Dina', jabatan: 'Crew', divisi: 'Kitchen', kode_outlet: 'Magelang Tidar', tanggal_masuk: '2026-10-01', status_aktif: 'Aktif', created_at: '2026-10-01T00:00:00Z' },
    ];
    const batches: OnboardingBatch[] = [
      {
        id: 'batch-1',
        nama_batch: 'Batch 1',
        tanggal_mulai: '2026-10-23',
        tanggal_selesai: '2026-10-24',
        peserta: [{ kru_id: 'k1', nama_kru: 'Dina', kode_outlet: 'HC-MGL01' }],
      } as OnboardingBatch,
    ];
    const practices: PenilaianPraktikOnboardingProduk[] = [
      { id: 'p1', tanggal: '2026-10-23', batch_id: '', nama_kru: 'Dina', produk_nama: 'Nasi' } as PenilaianPraktikOnboardingProduk,
      { id: 'p2', tanggal: '2026-10-23', batch_id: '', nama_kru: 'Dina', produk_nama: 'Nasi' } as PenilaianPraktikOnboardingProduk,
    ];

    const report = auditDataIntegrity({ outlets: SAMPLE_OUTLETS, kru, batches, practices });
    expect(report.nonCanonicalKruOutlets).toBe(1);
    expect(report.autoLinkablePracticeKruIds).toBe(2);
    expect(report.recoverablePracticeBatchIds).toBe(2);
    expect(report.duplicatePracticeRecords).toBe(1);
    expect(report.outletsMissingKepala).toBe(5);
    expect(report.totalFixableIssues).toBe(6);
  });
});
