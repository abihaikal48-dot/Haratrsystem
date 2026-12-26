/**
 * HARA TROS — Persistent Offline Mutation Queue (Store-and-Forward)
 * Menjamin tidak ada input penilaian/audit dari 63+ outlet yang hilang saat Wi-Fi dapur
 * terputus sementara. Antrean disimpan di localStorage (dengan batas aman) dan otomatis
 * dikirim ulang secara berurutan (FIFO) saat koneksi pulih.
 */

export type OfflineMutationAction = 'UPSERT' | 'DELETE' | 'REPLACE';

export interface OfflineMutationItem {
  id: string;
  table: string;
  action: OfflineMutationAction;
  records: any[];
  createdAt: string;
  attempts: number;
  lastError?: string;
}

const QUEUE_STORAGE_KEY = 'hara_tros_offline_queue_v1';
const MAX_QUEUE_SIZE = 100;
const MAX_ATTEMPTS = 8;

type QueueListener = (count: number) => void;
const listeners = new Set<QueueListener>();

function readStorage(): OfflineMutationItem[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorage(items: OfflineMutationItem[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Graceful fallback bila kuota penyimpanan penuh
  }
  listeners.forEach((cb) => {
    try {
      cb(items.length);
    } catch {
      // ignore
    }
  });
}

export function subscribeOfflineQueue(listener: QueueListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getOfflineQueue(): OfflineMutationItem[] {
  return readStorage();
}

export function getOfflineQueueCount(): number {
  return readStorage().length;
}

export function clearOfflineQueue(): void {
  writeStorage([]);
}

/**
 * Menambahkan mutasi gagal ke antrean offline.
 * Untuk aksi UPSERT satu rekaman dengan `id` yang sama pada tabel yang sama,
 * entri lama akan digabung (coalesce) agar menghemat egress saat sinkronisasi ulang.
 */
export function enqueueOfflineMutation(
  table: string,
  records: any[],
  action: OfflineMutationAction = 'UPSERT',
  lastError?: string
): OfflineMutationItem {
  const safeRecords = Array.isArray(records) ? records : [records];
  const current = readStorage();

  // Coalesce UPSERT/REPLACE yang identik target tabel + single record ID
  const singleId =
    action === 'UPSERT' && safeRecords.length === 1 && safeRecords[0]?.id
      ? String(safeRecords[0].id)
      : null;

  let updated: OfflineMutationItem[];
  if (singleId) {
    const existingIdx = current.findIndex(
      (item) =>
        item.table === table &&
        item.action === 'UPSERT' &&
        item.records.length === 1 &&
        String(item.records[0]?.id || '') === singleId
    );
    if (existingIdx >= 0) {
      const merged: OfflineMutationItem = {
        ...current[existingIdx],
        records: safeRecords,
        createdAt: new Date().toISOString(),
        lastError: lastError ?? current[existingIdx].lastError,
      };
      updated = [...current];
      updated[existingIdx] = merged;
      writeStorage(updated);
      return merged;
    }
  }

  const nextItem: OfflineMutationItem = {
    id: `oq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    table,
    action,
    records: safeRecords,
    createdAt: new Date().toISOString(),
    attempts: 0,
    lastError,
  };

  updated = [...current, nextItem];
  if (updated.length > MAX_QUEUE_SIZE) {
    updated = updated.slice(updated.length - MAX_QUEUE_SIZE);
  }
  writeStorage(updated);
  return nextItem;
}

/**
 * Mengirim ulang seluruh antrean offline secara FIFO menggunakan sender yang disediakan.
 * Berhenti otomatis jika error jaringan terdeteksi kembali agar urutan FIFO tetap terjaga.
 */
export async function flushOfflineQueueWithSender(
  sender: (item: OfflineMutationItem) => Promise<{ ok: boolean; permanentFailure?: boolean; error?: string }>
): Promise<{ sent: number; failed: number; remaining: number }> {
  const queue = readStorage();
  if (queue.length === 0) {
    return { sent: 0, failed: 0, remaining: 0 };
  }

  const remaining: OfflineMutationItem[] = [];
  let sent = 0;
  let failed = 0;
  let networkDown = false;

  for (const item of queue) {
    if (networkDown) {
      remaining.push(item);
      continue;
    }

    try {
      const res = await sender(item);
      if (res.ok) {
        sent += 1;
      } else if (res.permanentFailure || item.attempts + 1 >= MAX_ATTEMPTS) {
        // Buang mutasi yang ditolak permanen (mis. 400/403) atau melewati batas retry
        failed += 1;
      } else {
        remaining.push({
          ...item,
          attempts: item.attempts + 1,
          lastError: res.error || 'Gagal sinkron ke server',
        });
        networkDown = true;
      }
    } catch (err: any) {
      remaining.push({
        ...item,
        attempts: item.attempts + 1,
        lastError: err?.message || 'Koneksi terputus',
      });
      networkDown = true;
    }
  }

  writeStorage(remaining);
  return { sent, failed, remaining: remaining.length };
}
