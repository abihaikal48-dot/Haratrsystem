/**
 * HARA CHICKEN - SERVER DATABASE & CLOUD SYNC PROXY
 * Bertanggung jawab melakukan sinkronisasi aman dua arah ke backend server & Supabase.
 * Menjamin multi-perangkat (HP 1, HP 2, Laptop) selalu terhubung dan otomatis sinkron.
 */

import { db } from './storage';
import { getSupabaseConfig, saveSupabaseCredentials, pullAllFromSupabase, testSupabaseConnection } from './supabase';

let isSyncing = false;
let lastSyncTimestamp: string | null = null;
let hasAutoBootstrappedSession = false;
let lastKnownRevision = 0;
let lastKnownTableRevisions: Record<string, number> = {};
let lastVisibilitySyncAt = 0;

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

/**
 * Helper merge rekaman berdasarkan id dengan menjaga keutuhan data terbaru
 */
function mergeRecords<T extends { id?: string; created_at?: string; updated_at?: string; kode_outlet?: string }>(
  localList: T[],
  remoteList: T[],
  tableName?: string
): { merged: T[]; changed: boolean } {
  if (!Array.isArray(localList)) localList = [];
  if (!Array.isArray(remoteList)) remoteList = [];

  const map = new Map<string, T>();
  let changed = false;

  const getKey = (item: any): string => {
    if (tableName === 'outlets' && item.kode_outlet) {
      return `outlet-${String(item.kode_outlet).trim().toUpperCase()}`;
    }
    return String(item.id || '');
  };

  // 1. Masukkan semua data lokal ke map
  localList.forEach((item) => {
    if (item && (item.id || (item as any).kode_outlet)) {
      map.set(getKey(item), item);
    }
  });

  const initialCount = map.size;

  // 2. Gabungkan data remote (cloud/server)
  remoteList.forEach((remoteItem) => {
    if (!remoteItem || (!remoteItem.id && !(remoteItem as any).kode_outlet)) return;
    const itemKey = getKey(remoteItem);
    const existing = map.get(itemKey);

    if (!existing) {
      map.set(itemKey, remoteItem);
      changed = true;
    } else {
      // Bandingkan timestamp jika ada
      const remoteTime = (remoteItem as any).updated_at || (remoteItem as any).created_at || '';
      const localTime = (existing as any).updated_at || (existing as any).created_at || '';
      if (remoteTime && (!localTime || remoteTime >= localTime)) {
        if (JSON.stringify(existing) !== JSON.stringify(remoteItem)) {
          map.set(itemKey, { ...existing, ...remoteItem });
          changed = true;
        }
      }
    }
  });

  if (map.size !== initialCount) {
    changed = true;
  }

  return { merged: Array.from(map.values()), changed };
}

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

    const res = await fetch(`/api/db/init?${params.toString()}`, {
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

    const json = await res.json();
    if (typeof json.revision === 'number') {
      lastKnownRevision = json.revision;
    }
    if (json.tableRevisions && typeof json.tableRevisions === 'object') {
      lastKnownTableRevisions = { ...lastKnownTableRevisions, ...json.tableRevisions };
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
          const safeRemoteTable = db.mergeWithRecentLocalProtection(tableKey, remoteTable);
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

      // Jika server tidak terhubung ke Supabase, tarik langsung dari Supabase via browser client
      if (!json.supabaseConnected) {
        await pullAllFromSupabase().catch(() => {});
      }

      // 3. Auto-bootstrap sekali per sesi bila ada tabel master/operasional yang kosong di server tetapi ada di klien
      if (!hasAutoBootstrappedSession) {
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
 * Kirim rekaman data yang baru disimpan / diubah ke server backend secara berurutan (FIFO)
 * agar klik simpan berturut-turut tidak saling balapan di jaringan maupun server.
 */
export async function pushToServer(
  table: string,
  recordOrRecords: any | any[],
  action: 'UPSERT' | 'DELETE' | 'REPLACE' = 'UPSERT'
): Promise<boolean> {
  const run = async (): Promise<boolean> => {
    try {
      const payload = {
        table,
        records: Array.isArray(recordOrRecords) ? recordOrRecords : [recordOrRecords],
        action,
      };

      const res = await fetch('/api/db/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        lastSyncTimestamp = new Date().toISOString();
        return true;
      }
    } catch (err) {
      console.warn(`Gagal push ${table} ke server:`, err);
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
    const res = await fetch('/api/db/config', {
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
    const res = await fetch('/api/db/config', {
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
    const res = await fetch(`/api/db/version?_t=${Date.now()}`, { cache: 'no-store' });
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

  // 1. Sinkronkan awal sekali saat aplikasi dibuka
  initClientDataFromServer().catch(() => {});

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
  const onOnline = () => triggerGuardedSync();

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

  try {
    await initClientDataFromServer({ refresh: true });
    const serverStatus = await checkServerStatus();
    if (serverStatus.online && serverStatus.supabaseConfigured) {
      connected = true;
    }
  } catch {}

  try {
    const conn = await testSupabaseConnection();
    if (conn.success) {
      connected = true;
      const pulled = await pullAllFromSupabase();
      totalRecords = pulled.totalRecords;
    }
  } catch {}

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
    const res = await fetch('/api/sync/spreadsheet', {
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
    const res = await fetch('/api/db/bootstrap', {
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
    const res = await fetch('/api/db/auto-provision', {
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
    const res = await fetch('/api/webhook/auto-sync', {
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

