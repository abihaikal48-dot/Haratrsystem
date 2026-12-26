/**
 * HARA TROS - Pure Record Merge & Deduplication Engine
 * Digunakan oleh client sync dan diuji secara otomatis dengan Vitest.
 */

export interface SyncableRecord {
  id?: string;
  created_at?: string;
  updated_at?: string;
  kode_outlet?: string;
  [key: string]: any;
}

export function getRecordMergeKey(item: SyncableRecord, tableName?: string): string {
  if (tableName === 'outlets' && item?.kode_outlet) {
    return `outlet-${String(item.kode_outlet).trim().toUpperCase()}`;
  }
  return String(item?.id || '').trim();
}

/**
 * Menggabungkan daftar rekaman lokal dan cloud secara deterministik:
 * - Mempertahankan rekaman lokal yang belum ada di cloud (offline-first).
 * - Memilih versi dengan timestamp updated_at/created_at terbaru saat ID sama.
 * - Mendeduplikasi outlet berdasarkan kode_outlet (case-insensitive).
 */
export function mergeRecords<T extends SyncableRecord>(
  localList: T[],
  remoteList: T[],
  tableName?: string
): { merged: T[]; changed: boolean } {
  const safeLocal = Array.isArray(localList) ? localList : [];
  const safeRemote = Array.isArray(remoteList) ? remoteList : [];

  const map = new Map<string, T>();
  let changed = false;

  for (const item of safeLocal) {
    const key = getRecordMergeKey(item, tableName);
    if (item && key) {
      map.set(key, item);
    }
  }

  const initialCount = map.size;

  for (const remoteItem of safeRemote) {
    const itemKey = getRecordMergeKey(remoteItem, tableName);
    if (!remoteItem || !itemKey) continue;

    const existing = map.get(itemKey);
    if (!existing) {
      map.set(itemKey, remoteItem);
      changed = true;
    } else {
      const remoteTime = String(remoteItem.updated_at || remoteItem.created_at || '');
      const localTime = String(existing.updated_at || existing.created_at || '');
      if (remoteTime && (!localTime || remoteTime >= localTime)) {
        const mergedObj = { ...existing, ...remoteItem };
        if (JSON.stringify(existing) !== JSON.stringify(mergedObj)) {
          map.set(itemKey, mergedObj);
          changed = true;
        }
      }
    }
  }

  if (map.size !== initialCount) {
    changed = true;
  }

  return { merged: Array.from(map.values()), changed };
}

export function dedupeRecordsById<T extends SyncableRecord>(records: T[], tableName?: string): T[] {
  const map = new Map<string, T>();
  for (const rec of Array.isArray(records) ? records : []) {
    const key = getRecordMergeKey(rec, tableName);
    if (!key) continue;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, rec);
    } else {
      const prevTs = String(prev.updated_at || prev.created_at || '');
      const nextTs = String(rec.updated_at || rec.created_at || '');
      map.set(key, nextTs >= prevTs ? { ...prev, ...rec } : prev);
    }
  }
  return Array.from(map.values());
}
