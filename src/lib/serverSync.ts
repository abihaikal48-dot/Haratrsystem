/**
 * HARA CHICKEN - SERVER DATABASE & CLOUD SYNC PROXY
 * Bertanggung jawab melakukan sinkronisasi aman dua arah ke backend server & Supabase.
 * Menjamin multi-perangkat (HP 1, HP 2, Laptop) selalu terhubung dan otomatis sinkron.
 */

import { db } from './storage';
import { getSupabaseConfig, saveSupabaseCredentials, pullAllFromSupabase, testSupabaseConnection } from './supabase';
import { authFetch, getAuthToken } from './authSession';
import { mergeRecords } from './syncMerge';
import {
  enqueueOfflineMutation,
  flushOfflineQueueWithSender,
  getOfflineQueueCount,
} from './offlineQueue';
import { buildDec29Day2SnapshotForBatch } from '../data/onboardingCurriculumData';

let isSyncing = false;
let isFlushingQueue = false;
let lastSyncTimestamp: string | null = null;
let hasAutoBootstrappedSession = false;
let lastKnownRevision = 0;
let lastKnownTableRevisions: Record<string, number> = {};
let lastVisibilitySyncAt = 0;
let lastServerSupabaseConnected = false;

const BOOTSTRAP_TABLES = [
  'app_users',
  'settings',
  'outlets',
  'kru',
  'bank_sop',
  'bank_soal',
  'onboarding_batches',
  'penilaian_praktik_onboarding_produk',
  'penilaian_sikap_kebersihan_kru',
  'penilaian_jobdesk_stasiun',
  'attitude_hara',
  'hasil_ujian_mingguan',
  'tna',
];

export interface ServerDbStatus {
  online: boolean;
  supabaseConfigured: boolean;
  supabaseUrlConfigured: boolean;
  lastSync: string | null;
}

/**
 * Periksa status koneksi backend server & Supabase
 */
export async function checkServerStatus(): Promise<ServerDbStatus> {
  try {
    const res = await fetch('/api/db/status');
    if (res.ok) {
      const data = await res.json();
      return {
        online: true,
        supabaseConfigured: !!data.supabaseConfigured,
        supabaseUrlConfigured: !!data.supabaseConfigured,
        lastSync: lastSyncTimestamp,
      };
    }
  } catch {
    // offline
  }
  return {
    online: false,
    supabaseConfigured: false,
    supabaseUrlConfigured: false,
    lastSync: lastSyncTimestamp,
  };
}

// mergeRecords helper is imported from ./syncMerge for deterministic multi-device reconciliation & automated unit testing.

/**
 * Tarik data master dan riwayat terbaru dari Server saat membuka aplikasi atau via polling
 */
export async function initClientDataFromServer(options?: {
  tables?: string[];
  refresh?: boolean;
}): Promise<boolean> {
  if (isSyncing) return false;
  isSyncing = true;

  try {
    const params = new URLSearchParams();
    params.set('_t', String(Date.now()));
    if (options?.refresh) params.set('refresh', '1');
    if (options?.tables && options.tables.length > 0) {
      params.set('tables', options.tables.join(','));
    }

    const res = await authFetch(`/api/db/init?${params.toString()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) {
      isSyncing = false;
      if (!options?.tables) {
        await pullAllFromSupabase().catch(() => {});
      }
      return false;
    }

    if (options?.refresh) {
      lastKnownRevision = 0;
    }

    const json = await res.json();
    lastServerSupabaseConnected = Boolean(json?.supabaseConnected);
    if (json.authenticated !== false) {
      if (typeof json.revision === 'number') {
        lastKnownRevision = json.revision;
      }
      if (json.tableRevisions && typeof json.tableRevisions === 'object') {
        lastKnownTableRevisions = { ...lastKnownTableRevisions, ...json.tableRevisions };
      }
    }
    if (json.success && json.data) {
      const data = json.data;
      let anyTableChanged = false;

      // 1. Jika server menyediakan kredensial Supabase terpusat dan lokal belum sama, otomatis selaraskan
      if (json.supabaseConfig && json.supabaseConfig.url && json.supabaseConfig.anonKey) {
        const localCfg = getSupabaseConfig();
        if (
          !localCfg.isConfigured ||
          localCfg.url !== json.supabaseConfig.url ||
          localCfg.anonKey !== json.supabaseConfig.anonKey
        ) {
          saveSupabaseCredentials(json.supabaseConfig.url, json.supabaseConfig.anonKey, { skipServerSync: true }).catch(() => {});
        }
      }

      // Adopsi Webhook Google Sheets terpusat dari server jika ada
      if (json.googleSheetsWebhookUrl) {
        try {
          const savedHook = localStorage.getItem('hara_google_sheet_webhook_url');
          if (!savedHook) {
            localStorage.setItem('hara_google_sheet_webhook_url', json.googleSheetsWebhookUrl);
          }
        } catch {
          // ignore
        }
      }

      // 2. Daftar lengkap SELURUH tabel yang harus disinkronkan secara otomatis antar-perangkat
      const tablesToSync = [
        'app_users',
        'settings',
        'exam_config',
        'outlets',
        'kru',
        'onboarding_batches',
        'tna',
        'rencana_training',
        'observasi_lapangan',
        'coaching_log',
        'gap_analysis',
        'kartu_keluhan',
        'talent_tracker',
        'bank_sop',
        'bank_sop_products',
        'bank_soal',
        'penilaian_teori',
        'penilaian_praktik',
        'penilaian_lisan',
        'penilaian_onboarding_tc',
        'penilaian_praktik_onboarding_produk',
        'penilaian_sikap_kebersihan_kru',
        'penilaian_jobdesk_stasiun',
        'penilaian_tim_stasiun',
        'hasil_ujian_mingguan',
        'attitude_hara',
        'penugasan_trainer',
        'ojt_monitoring',
        'retraining_records',
        'jadwal_kunjungan',
        'rapid_audits',
        'trainee_outlet',
        'uji_lisan_v2',
        'praktik_ojt_v2',
        'laporan_trainer',
        'onboarding_progress',
        'official_audits',
        'official_rapor_kru',
        'trainer_financial_reports',
        'log_aktivitas',
      ];

      for (const tableKey of tablesToSync) {
        if (db.isTableRecentlyMutated(tableKey)) continue;
        const remoteTable = data[tableKey];

        if (tableKey === 'exam_config' && remoteTable) {
          const cfgObj = Array.isArray(remoteTable) ? remoteTable[0] : remoteTable;
          if (cfgObj && typeof cfgObj === 'object') {
            const localCfg = db.getExamConfig();
            if (JSON.stringify(localCfg) !== JSON.stringify(cfgObj)) {
              db.setDirectLocalOnly('exam_config', [cfgObj]);
              db.notify('exam_config');
              anyTableChanged = true;
            }
          }
          continue;
        }

        if (Array.isArray(remoteTable)) {
          if (tableKey === 'app_users' && remoteTable.length > 0) {
            const localUsers = db.getTable<any>('app_users');
            if (JSON.stringify(localUsers) !== JSON.stringify(remoteTable)) {
              db.setDirectLocalOnly('app_users', remoteTable);
              db.notify('app_users');
              anyTableChanged = true;
            }
            continue;
          }

          if (tableKey === 'settings' && remoteTable.length > 0) {
            const localSettings = db.getTable<any>('settings');
            if (JSON.stringify(localSettings) !== JSON.stringify(remoteTable)) {
              db.setDirectLocalOnly('settings', remoteTable);
              db.notify('settings');
              anyTableChanged = true;
            }
            continue;
          }

          const localTable = db.getTable<any>(tableKey);
          let safeRemoteTable = db.mergeWithRecentLocalProtection(tableKey, remoteTable);

          // Supabase's onboarding_batches schema omits task_allocation_snapshot — preserve local/cached snapshots
          // and apply the one-time handwritten Day II snapshot to matching Dec 29 batches (e.g. OB-HARA/2026/B010).
          if (tableKey === 'onboarding_batches') {
            const localById = new Map<string, any>(
              localTable.filter((b: any) => b?.id).map((b: any) => [String(b.id), b])
            );
            let snapCache: Record<string, any> = {};
            let appliedIds: Record<string, boolean> = {};
            try {
              const scRaw = localStorage.getItem('hara_task_allocation_snapshots_v1');
              if (scRaw) snapCache = JSON.parse(scRaw) || {};
              const apRaw = localStorage.getItem('hara_seed_dec29_applied_ids_v2');
              if (apRaw) appliedIds = JSON.parse(apRaw) || {};
            } catch {
              snapCache = {};
              appliedIds = {};
            }
            let snapCacheDirty = false;
            let appliedDirty = false;

            safeRemoteTable = safeRemoteTable.map((rb: any) => {
              if (!rb || !rb.id) return rb;
              const id = String(rb.id);
              const lb = localById.get(id);
              const localSnap = lb?.task_allocation_snapshot || snapCache[id];
              const remoteSnap = rb.task_allocation_snapshot;
              let nextBatch = rb;

              if (localSnap && (!remoteSnap || String(localSnap.updated_at || '') > String(remoteSnap.updated_at || ''))) {
                nextBatch = { ...nextBatch, task_allocation_snapshot: localSnap };
              }

              // Hydrate gender on matching peserta when remote record lacks it
              if (Array.isArray(lb?.peserta) && Array.isArray(nextBatch.peserta)) {
                const genderById = new Map<string, string>();
                lb.peserta.forEach((lp: any) => {
                  if (lp?.kru_id && lp?.jenis_kelamin) genderById.set(String(lp.kru_id), lp.jenis_kelamin);
                });
                if (genderById.size > 0) {
                  nextBatch = {
                    ...nextBatch,
                    peserta: nextBatch.peserta.map((rp: any) =>
                      rp && !rp.jenis_kelamin && genderById.has(String(rp.kru_id))
                        ? { ...rp, jenis_kelamin: genderById.get(String(rp.kru_id)) }
                        : rp
                    ),
                  };
                }
              }

              // One-time handwritten Day II hydration for live Dec 29 batch if not yet applied
              if (!nextBatch.task_allocation_snapshot && !appliedIds[id]) {
                const built = buildDec29Day2SnapshotForBatch(nextBatch);
                if (built) {
                  nextBatch = {
                    ...nextBatch,
                    peserta: built.patchedPeserta,
                    task_allocation_snapshot: built.snapshot,
                  };
                  snapCache[id] = built.snapshot;
                  appliedIds[id] = true;
                  snapCacheDirty = true;
                  appliedDirty = true;
                }
              }

              return nextBatch;
            });

            if (snapCacheDirty) {
              try {
                localStorage.setItem('hara_task_allocation_snapshots_v1', JSON.stringify(snapCache));
              } catch {
                // ignore quota
              }
            }
            if (appliedDirty) {
              try {
                localStorage.setItem('hara_seed_dec29_applied_ids_v2', JSON.stringify(appliedIds));
              } catch {
                // ignore quota
              }
            }
          }

          if (json.supabaseConnected) {
            // Saat Supabase live terhubung, jadikan data cloud sebagai sumber otoritatif namun tetap lindungi rekaman lokal baru (<90 dtk)
            const localStr = JSON.stringify(localTable);
            const remoteStr = JSON.stringify(safeRemoteTable);
            if (localStr !== remoteStr) {
              db.setDirectLocalOnly(tableKey, safeRemoteTable);
              if (tableKey === 'penilaian_praktik_onboarding_produk') {
                db.setDirectLocalOnly('penilaian_onboarding_rnd', safeRemoteTable);
                db.setDirectLocalOnly('penilaian_onboarding_tc', safeRemoteTable);
              }
              db.notify(tableKey);
              anyTableChanged = true;
            }
          } else {
            const { merged, changed } = mergeRecords(localTable, safeRemoteTable, tableKey);
            if (changed) {
              db.setDirectLocalOnly(tableKey, merged);
              if (tableKey === 'penilaian_praktik_onboarding_produk') {
                db.setDirectLocalOnly('penilaian_onboarding_rnd', merged);
                db.setDirectLocalOnly('penilaian_onboarding_tc', merged);
              }
              db.notify(tableKey);
              anyTableChanged = true;
            }
          }
        }
      }

      // Periksa tabel lain yang ada di server store
      for (const [key, val] of Object.entries(data)) {
        if (!key.startsWith('_') && !tablesToSync.includes(key) && Array.isArray(val) && !db.isTableRecentlyMutated(key)) {
          const localTable = db.getTable<any>(key);
          const safeVal = db.mergeWithRecentLocalProtection(key, val);
          if (json.supabaseConnected) {
            if (JSON.stringify(localTable) !== JSON.stringify(safeVal)) {
              db.setDirectLocalOnly(key, safeVal);
              db.notify(key);
              anyTableChanged = true;
            }
          } else if (safeVal.length > 0) {
            const { merged, changed } = mergeRecords(localTable, safeVal, key);
            if (changed) {
              db.setDirectLocalOnly(key, merged);
              db.notify(key);
              anyTableChanged = true;
            }
          }
        }
      }

      // Jika server tidak terhubung ke Supabase dan ini bukan delta pull parsial, fallback langsung via browser client
      if (!json.supabaseConnected && !options?.tables) {
        await pullAllFromSupabase().catch(() => {});
      }

      // 3. Auto-bootstrap sekali per sesi hanya bila pengguna terautentikasi sebagai Admin & ada tabel kosong di server
      const currentUserRole = db.getCurrentUser()?.role;
      if (!hasAutoBootstrappedSession && json.authenticated === true && currentUserRole === 'Admin') {
        hasAutoBootstrappedSession = true;
        const missingOnServer: Record<string, any[]> = {};
        for (const tKey of BOOTSTRAP_TABLES) {
          const serverArr = data[tKey];
          const localArr = db.getTable<any>(tKey);
          if ((!Array.isArray(serverArr) || serverArr.length === 0) && Array.isArray(localArr) && localArr.length > 0) {
            missingOnServer[tKey] = localArr;
          }
        }
        if (Object.keys(missingOnServer).length > 0) {
          bootstrapBackendFromLocal(missingOnServer).catch(() => {});
        }
      }

      if (anyTableChanged) {
        db.notify('*');
      }

      lastSyncTimestamp = new Date().toISOString();
      isSyncing = false;
      return anyTableChanged;
    }
  } catch (err) {
    // Fallback langsung ke Supabase saat server proxy tidak terjangkau (misal static build)
    await pullAllFromSupabase().catch(() => {});
  }

  isSyncing = false;
  return false;
}

let clientPushQueue: Promise<any> = Promise.resolve();

/**
 * Kirim ulang seluruh antrean offline secara FIFO ke server backend.
 */
export async function flushPendingOfflineQueue(): Promise<{ sent: number; failed: number; remaining: number }> {
  if (isFlushingQueue) {
    return { sent: 0, failed: 0, remaining: getOfflineQueueCount() };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { sent: 0, failed: 0, remaining: getOfflineQueueCount() };
  }
  if (getOfflineQueueCount() === 0) {
    return { sent: 0, failed: 0, remaining: 0 };
  }

  isFlushingQueue = true;
  try {
    const result = await flushOfflineQueueWithSender(async (item) => {
      const res = await authFetch('/api/db/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: item.table,
          records: item.records,
          action: item.action,
        }),
      });
      if (res.ok) {
        lastSyncTimestamp = new Date().toISOString();
        return { ok: true };
      }
      // Jangan retry permanen untuk error validasi/otorisasi (4xx selain 408/429)
      const isPermanent = res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429;
      return {
        ok: false,
        permanentFailure: isPermanent,
        error: `HTTP ${res.status}`,
      };
    });
    if (result.sent > 0) {
      db.notify('*');
    }
    return result;
  } finally {
    isFlushingQueue = false;
  }
}

/**
 * Kirim rekaman data yang baru disimpan / diubah ke server backend secara berurutan (FIFO)
 * agar klik simpan berturut-turut tidak saling balapan. Bila koneksi terputus / 5xx,
 * mutasi otomatis disimpan ke antrean offline untuk dikirim ulang saat online.
 */
export async function pushToServer(
  table: string,
  recordOrRecords: any | any[],
  action: 'UPSERT' | 'DELETE' | 'REPLACE' = 'UPSERT'
): Promise<boolean> {
  const run = async (): Promise<boolean> => {
    const recordsArr = Array.isArray(recordOrRecords) ? recordOrRecords : [recordOrRecords];
    const payload = {
      table,
      records: recordsArr,
      action,
    };

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      enqueueOfflineMutation(table, recordsArr, action, 'Perangkat sedang offline');
      return false;
    }

    try {
      const res = await authFetch('/api/db/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        lastSyncTimestamp = new Date().toISOString();
        return true;
      }

      // Antrekan bila server sibuk/rate-limited/5xx; jangan antrekan 401/403/400
      if (res.status >= 500 || res.status === 408 || res.status === 429) {
        enqueueOfflineMutation(table, recordsArr, action, `HTTP ${res.status}`);
      }
    } catch (err: any) {
      enqueueOfflineMutation(table, recordsArr, action, err?.message || 'Koneksi terputus');
      console.warn(`Gagal push ${table} ke server (diantrekan offline):`, err);
    }
    return false;
  };

  const queued = clientPushQueue.then(run, run);
  clientPushQueue = queued.then(() => undefined, () => undefined);
  return queued;
}

/**
 * Simpan konfigurasi Supabase terpusat ke server agar seluruh HP otomatis tersambung
 */
export async function saveCentralSupabaseConfig(url: string, anonKey: string): Promise<boolean> {
  try {
    const res = await authFetch('/api/db/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, anonKey }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function disconnectCentralSupabaseConfig(): Promise<boolean> {
  try {
    const res = await authFetch('/api/db/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ disconnect: true }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Cek perubahan data secara sangat ringan (~150 byte, 0 query Supabase) melalui /api/db/version.
 * Hanya menarik tabel yang berubah jika server revision bertambah.
 */
export async function checkServerDeltaSync(): Promise<boolean> {
  if (isSyncing) return false;
  try {
    if (getOfflineQueueCount() > 0) {
      await flushPendingOfflineQueue().catch(() => {});
    }
    const res = await authFetch(`/api/db/version?_t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return false;
    const info = await res.json();
    const nextRev = Number(info?.revision || 0);
    if (lastKnownRevision > 0 && nextRev <= lastKnownRevision) {
      return false;
    }
    const serverTableRevs: Record<string, number> = info?.tableRevisions || {};
    const changedTables = Object.entries(serverTableRevs)
      .filter(([tbl, rev]) => Number(rev) > (lastKnownTableRevisions[tbl] || 0))
      .map(([tbl]) => tbl);

    if (lastKnownRevision === 0 || changedTables.length === 0) {
      return initClientDataFromServer();
    }
    return initClientDataFromServer({ tables: changedTables });
  } catch {
    return false;
  }
}

/**
 * Jalankan sinkronisasi hemat egress: initial load sekali, lalu cek delta setiap 60 detik
 * serta cooldown minimal 30 detik saat window kembali fokus/online.
 */
export function startAutoSyncPolling(intervalMs: number = 60000): () => void {
  const safeInterval = Math.max(intervalMs, 30000);

  // 1. Sinkronkan awal sekali saat aplikasi dibuka & kirim antrean offline bila ada
  flushPendingOfflineQueue()
    .catch(() => {})
    .finally(() => {
      initClientDataFromServer().catch(() => {});
    });

  // 2. Cek delta ringan berkala (0 query Supabase bila tidak ada perubahan)
  const timer = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    checkServerDeltaSync().catch(() => {});
  }, safeInterval);

  // 3. Sinkronkan saat kembali aktif dengan cooldown 30 detik agar tidak boros egress
  const triggerGuardedSync = () => {
    const now = Date.now();
    if (now - lastVisibilitySyncAt < 30000) return;
    lastVisibilitySyncAt = now;
    checkServerDeltaSync().catch(() => {});
  };

  const onFocus = () => triggerGuardedSync();
  const onVisibilityChange = () => {
    if (!document.hidden) triggerGuardedSync();
  };
  const onOnline = () => {
    flushPendingOfflineQueue()
      .catch(() => {})
      .finally(() => triggerGuardedSync());
  };

  window.addEventListener('focus', onFocus);
  window.addEventListener('online', onOnline);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    clearInterval(timer);
    window.removeEventListener('focus', onFocus);
    window.removeEventListener('online', onOnline);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

export const startServerPollingSync = startAutoSyncPolling;

/**
 * Sinkronisasi paksa dua arah (Server Proxy + Supabase langsung)
 */
export async function forceSyncAllNow(): Promise<{ connected: boolean; totalRecords: number }> {
  let connected = false;
  let totalRecords = 0;

  // 1. Kirim seluruh antrean offline lebih dulu agar perubahan lokal tidak tertimpa
  await flushPendingOfflineQueue().catch(() => {});

  try {
    await initClientDataFromServer({ refresh: true });
    const serverStatus = await checkServerStatus();
    if (serverStatus.online && serverStatus.supabaseConfigured && lastServerSupabaseConnected) {
      connected = true;
    }
  } catch {}

  // 2. Hemat egress: hanya tarik langsung dari Supabase di browser jika proxy server belum terhubung
  if (!connected) {
    try {
      const conn = await testSupabaseConnection();
      if (conn.success) {
        connected = true;
        const pulled = await pullAllFromSupabase();
        totalRecords = pulled.totalRecords;
      }
    } catch {}
  }

  db.notify('*');
  return { connected, totalRecords };
}

/**
 * Kirim rekaman penilaian ke Google Spreadsheet via Backend Proxy
 */
export async function proxyGoogleSheetSync(
  payload: any,
  customWebhookUrl?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const res = await authFetch('/api/sync/spreadsheet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload, webhookUrl: customWebhookUrl }),
    });

    const data = await res.json();
    return {
      success: res.ok && data.success,
      message: data.message || (res.ok ? 'Terkirim ke Spreadsheet' : 'Gagal kirim ke Spreadsheet'),
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Gagal menghubungi server proxy spreadsheet: ${err?.message || 'Koneksi putus'}`,
    };
  }
}

export function collectLocalManagedTables(): Record<string, any[]> {
  const tables: Record<string, any[]> = {};
  for (const tKey of BOOTSTRAP_TABLES) {
    const arr = db.getTable<any>(tKey);
    if (Array.isArray(arr) && arr.length > 0) {
      tables[tKey] = arr;
    }
  }
  return tables;
}

/**
 * Seed otomatis tabel backend/Supabase yang masih kosong dari data master lokal
 */
export async function bootstrapBackendFromLocal(
  customTables?: Record<string, any[]>,
  force = false
): Promise<{ success: boolean; seededTables: string[] }> {
  try {
    const tables = customTables || collectLocalManagedTables();
    const res = await authFetch('/api/db/bootstrap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tables, force }),
    });
    const data = await res.json().catch(() => ({}));
    return {
      success: res.ok && !!data.success,
      seededTables: Array.isArray(data.seededTables) ? data.seededTables : [],
    };
  } catch {
    return { success: false, seededTables: [] };
  }
}

/**
 * Jalankan Auto-Provision penuh: verifikasi & sinkronkan semua tabel ke server + Supabase app_store
 */
export async function runAutoProvisionBackend(
  customTables?: Record<string, any[]>
): Promise<{
  success: boolean;
  supabaseConnected: boolean;
  tableResults?: Record<string, { count: number; cloudSynced: boolean }>;
  message: string;
}> {
  try {
    const tables = customTables || collectLocalManagedTables();
    const res = await authFetch('/api/db/auto-provision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tables }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      lastSyncTimestamp = new Date().toISOString();
      return {
        success: true,
        supabaseConnected: !!data.supabaseConnected,
        tableResults: data.tableResults,
        message: data.message || 'Backend & database otomatis terprovision.',
      };
    }
    return {
      success: false,
      supabaseConnected: false,
      message: data.message || 'Gagal menjalankan auto-provision backend.',
    };
  } catch (err: any) {
    return {
      success: false,
      supabaseConnected: false,
      message: `Error auto-provision: ${err?.message || 'Koneksi gagal'}`,
    };
  }
}

/**
 * Trigger sinkronisasi penuh multi-sheet ke Google Apps Script Webhook melalui backend proxy
 */
export async function triggerAutoWebhookBulkSync(
  customTables?: Record<string, any[]>,
  webhookUrl?: string
): Promise<{ success: boolean; syncedCount?: number; message: string }> {
  try {
    const tables = customTables || collectLocalManagedTables();
    const res = await authFetch('/api/webhook/auto-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tables, webhookUrl }),
    });
    const data = await res.json().catch(() => ({}));
    return {
      success: res.ok && !!data.success,
      syncedCount: data.syncedCount,
      message: data.message || (res.ok ? 'Webhook auto-sync selesai.' : 'Webhook auto-sync gagal.'),
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Gagal memicu webhook auto-sync: ${err?.message || 'Koneksi terputus'}`,
    };
  }
}

