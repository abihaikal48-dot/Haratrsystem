import { describe, it, expect } from 'vitest';
import { mergeRecords, dedupeRecordsById } from '../src/lib/syncMerge';

describe('Multi-Device Sync Merge Engine', () => {
  it('preserves offline local records while adding new cloud records', () => {
    const local = [{ id: 'a1', nama_kru: 'Local Crew', updated_at: '2026-12-10T10:00:00Z' }];
    const remote = [{ id: 'b2', nama_kru: 'Cloud Crew', updated_at: '2026-12-10T10:05:00Z' }];

    const { merged, changed } = mergeRecords(local, remote);
    expect(changed).toBe(true);
    expect(merged).toHaveLength(2);
    expect(merged.map((x) => x.id).sort()).toEqual(['a1', 'b2']);
  });

  it('prefers newer remote updates and protects newer local edits', () => {
    const local = [
      { id: 'r1', skor_akhir: 75, updated_at: '2026-12-10T09:00:00Z' },
      { id: 'r2', skor_akhir: 95, updated_at: '2026-12-10T12:00:00Z' },
    ];
    const remote = [
      { id: 'r1', skor_akhir: 88, updated_at: '2026-12-10T11:00:00Z' },
      { id: 'r2', skor_akhir: 60, updated_at: '2026-12-10T10:00:00Z' },
    ];

    const { merged, changed } = mergeRecords(local, remote);
    expect(changed).toBe(true);
    const r1 = merged.find((x) => x.id === 'r1');
    const r2 = merged.find((x) => x.id === 'r2');
    expect(r1?.skor_akhir).toBe(88);
    expect(r2?.skor_akhir).toBe(95);
  });

  it('deduplicates outlets case-insensitively by kode_outlet', () => {
    const local = [{ id: 'o-1', kode_outlet: 'hc-bnt01', nama_outlet: 'Hara Bantul', updated_at: '2026-12-10T08:00:00Z' }];
    const remote = [{ id: 'o-99', kode_outlet: 'HC-BNT01', nama_outlet: 'Hara Bantul Baru', updated_at: '2026-12-10T10:00:00Z' }];

    const { merged } = mergeRecords(local, remote, 'outlets');
    expect(merged).toHaveLength(1);
    expect(merged[0].nama_outlet).toBe('Hara Bantul Baru');
  });

  it('dedupeRecordsById keeps the latest version of duplicate IDs', () => {
    const result = dedupeRecordsById([
      { id: 'x1', status: 'Draft', updated_at: '2026-12-10T08:00:00Z' },
      { id: 'x1', status: 'Final', updated_at: '2026-12-10T09:00:00Z' },
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('Final');
  });
});
