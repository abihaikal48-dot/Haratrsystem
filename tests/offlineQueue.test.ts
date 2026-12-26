import { describe, it, expect, beforeEach } from 'vitest';
import {
  enqueueOfflineMutation,
  getOfflineQueue,
  getOfflineQueueCount,
  clearOfflineQueue,
  flushOfflineQueueWithSender,
} from '../src/lib/offlineQueue';

// Minimal localStorage shim for Node test runner
const memStore = new Map<string, string>();
if (typeof globalThis.localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => memStore.get(k) ?? null,
      setItem: (k: string, v: string) => {
        memStore.set(k, String(v));
      },
      removeItem: (k: string) => {
        memStore.delete(k);
      },
      clear: () => {
        memStore.clear();
      },
    },
    configurable: true,
  });
}

describe('Fase 4 — Offline Mutation Queue (Store-and-Forward)', () => {
  beforeEach(() => {
    clearOfflineQueue();
  });

  it('enqueues mutations in FIFO order and coalesces repeated single-record UPSERTs', () => {
    enqueueOfflineMutation('penilaian_praktik_onboarding_produk', [{ id: 'p-1', skor_akhir: 72 }], 'UPSERT');
    enqueueOfflineMutation('penilaian_praktik_onboarding_produk', [{ id: 'p-2', skor_akhir: 84 }], 'UPSERT');
    // Same table + id should coalesce instead of duplicating egress
    enqueueOfflineMutation('penilaian_praktik_onboarding_produk', [{ id: 'p-1', skor_akhir: 90 }], 'UPSERT');

    const queue = getOfflineQueue();
    expect(queue.length).toBe(2);
    expect(queue[0].records[0].id).toBe('p-1');
    expect(queue[0].records[0].skor_akhir).toBe(90);
    expect(queue[1].records[0].id).toBe('p-2');
  });

  it('flushes FIFO and stops immediately on transient network failure to preserve order', async () => {
    enqueueOfflineMutation('tna', [{ id: 't-1' }], 'UPSERT');
    enqueueOfflineMutation('tna', [{ id: 't-2' }], 'UPSERT');
    enqueueOfflineMutation('tna', [{ id: 't-3' }], 'UPSERT');

    const seen: string[] = [];
    const res = await flushOfflineQueueWithSender(async (item) => {
      const id = item.records[0].id;
      seen.push(id);
      if (id === 't-2') {
        return { ok: false, error: 'Network timeout' };
      }
      return { ok: true };
    });

    expect(seen).toEqual(['t-1', 't-2']);
    expect(res).toEqual({ sent: 1, failed: 0, remaining: 2 });
    expect(getOfflineQueue().map((q) => q.records[0].id)).toEqual(['t-2', 't-3']);
    expect(getOfflineQueue()[0].attempts).toBe(1);
  });

  it('drops permanent 4xx rejections without blocking subsequent valid writes', async () => {
    enqueueOfflineMutation('outlets', [{ id: 'bad' }], 'UPSERT');
    enqueueOfflineMutation('outlets', [{ id: 'good' }], 'UPSERT');

    const res = await flushOfflineQueueWithSender(async (item) => {
      if (item.records[0].id === 'bad') {
        return { ok: false, permanentFailure: true, error: 'HTTP 403' };
      }
      return { ok: true };
    });

    expect(res).toEqual({ sent: 1, failed: 1, remaining: 0 });
    expect(getOfflineQueueCount()).toBe(0);
  });
});
