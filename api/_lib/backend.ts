import fs from 'fs';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';

export const DEFAULT_SUPABASE_URL = 'https://bjkbvlpaaeekdqqlxavq.supabase.co';
export const DEFAULT_SUPABASE_KEY = 'sb_publishable_0WCq2C1TbRnvmQAPtfKBOA_AlDQlkYf';
export const DEFAULT_GOOGLE_SHEETS_WEBHOOK =
  'https://script.google.com/macros/s/AKfycbyOdNACeBvN7gDxGPV0THoUDyYxTbr9CYm7aI8BtRAd4dV_Dz0gFmV4fjoEJDjkWWfPFg/exec';

export const MASTER_STAFF_REGISTRY = [
  {
    id: 'usr-haikal',
    nama: 'Haikal Abi',
    email: 'haikal@harachicken.com',
    username: 'haikal',
    password_hash: 'hara123',
    role: 'Trainer',
    kode_outlet: 'Kantor Lempongsari',
    status_aktif: 'Aktif',
  },
  {
    id: 'usr-admin',
    nama: 'Administrator HQ',
    email: 'admin@harachicken.com',
    username: 'admin',
    password_hash: 'hara123',
    role: 'Admin',
    kode_outlet: 'Kantor Lempongsari',
    status_aktif: 'Aktif',
  },
  {
    id: 'usr-jihan',
    nama: 'Jihan',
    email: 'jihan@harachicken.com',
    username: 'jihan',
    password_hash: 'hara123',
    role: 'RnD',
    kode_outlet: 'Kantor Lempongsari',
    status_aktif: 'Aktif',
  },
  {
    id: 'usr-feri',
    nama: 'Feri',
    email: 'feri@harachicken.com',
    username: 'feri',
    password_hash: 'hara123',
    role: 'RnD',
    kode_outlet: 'Kantor Lempongsari',
    status_aktif: 'Aktif',
  },
  {
    id: 'usr-ari',
    nama: 'Ari',
    email: 'ari@harachicken.com',
    username: 'ari',
    password_hash: 'hara123',
    role: 'Trainer',
    kode_outlet: 'Kantor Lempongsari',
    status_aktif: 'Aktif',
  },
];

let cachedSupabase: SupabaseClient | null = null;
let cachedAdminSupabase: SupabaseClient | null = null;
let inMemoryFallbackStore: Record<string, any[]> = {};

export function getServerSupabaseConfig() {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_URL
  ).trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || '').trim();
  const anonKey = (process.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY).trim();
  const key = serviceKey || anonKey;
  return { url, key, hasServiceRole: Boolean(serviceKey) };
}

export function getServerSupabase(): SupabaseClient | null {
  if (cachedSupabase) return cachedSupabase;
  const { url, key } = getServerSupabaseConfig();
  if (!url || !key || !url.startsWith('http')) return null;
  try {
    cachedSupabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return cachedSupabase;
  } catch {
    return null;
  }
}

export function getAdminSupabase(): SupabaseClient | null {
  if (cachedAdminSupabase) return cachedAdminSupabase;
  const { url, key, hasServiceRole } = getServerSupabaseConfig();
  if (!hasServiceRole || !url || !key) return null;
  try {
    cachedAdminSupabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return cachedAdminSupabase;
  } catch {
    return null;
  }
}

function getStorePaths() {
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const dataDir = isServerless ? path.join('/tmp', 'hara_data') : path.join(process.cwd(), 'data');
  const storeFile = path.join(dataDir, 'server_store.json');
  return { dataDir, storeFile };
}

export function readServerStore(): Record<string, any> {
  try {
    const { storeFile } = getStorePaths();
    if (fs.existsSync(storeFile)) {
      const parsed = JSON.parse(fs.readFileSync(storeFile, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        inMemoryFallbackStore = parsed;
        return parsed;
      }
    }
  } catch {
    // Fallback cleanly on read-only FS
  }
  return inMemoryFallbackStore;
}

export function writeServerStore(data: Record<string, any>): void {
  inMemoryFallbackStore = data;
  try {
    const { dataDir, storeFile } = getStorePaths();
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(storeFile, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // Ignore FS write error on read-only serverless runtime
  }
}

export async function parseRequestBody(req: any): Promise<any> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on?.('data', (chunk: any) => {
      raw += chunk.toString();
    });
    req.on?.('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on?.('error', () => resolve({}));
    if (!req.on) resolve({});
  });
}

export function sendJson(res: any, statusCode: number, data: any) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(statusCode).json(data);
  }
  res.statusCode = statusCode;
  res.setHeader?.('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

export function sanitizeRecordServerSide(table: string, record: any): any {
  if (!record || typeof record !== 'object') return {};
  const cleanId = String(
    record.id || `rec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`
  );

  if (table === 'outlets') {
    return {
      id: cleanId,
      nama_outlet: record.nama_outlet || record.nama || 'Outlet HARA',
      kode_outlet: record.kode_outlet || record.kode || cleanId,
      alamat: record.alamat || '',
      kepala_outlet: record.kepala_outlet || record.manager || '',
      area_supervisor: record.area_supervisor || record.supervisor || '',
      status_aktif: record.status_aktif || 'Aktif',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  if (table === 'kru') {
    return {
      id: cleanId,
      nama_kru: record.nama_kru || record.nama || 'Kru HARA',
      kode_outlet: record.kode_outlet || record.outletCode || 'Kantor Lempongsari',
      divisi: record.divisi || 'Kitchen',
      jabatan: record.jabatan || 'Crew Store',
      status_karyawan: record.status_karyawan || 'Karyawan Baru',
      status_aktif: record.status_aktif || 'Aktif',
      catatan: record.catatan || '',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  if (table === 'bank_sop') {
    return {
      id: cleanId,
      kode_sop: record.kode_sop || record.kode || '',
      judul_sop: record.judul_sop || record.judul || record.nama || '',
      divisi: record.divisi || 'Kitchen',
      station: record.station || '',
      durasi_standar_detik: Number(record.durasi_standar_detik || record.stdDetik || 300),
      langkah: record.langkah || record.langkahSOP || [],
      poin_kritis: record.poin_kritis || '',
      standar_waktu: record.standar_waktu || '',
      alat_bahan: record.alat_bahan || '',
      sumber: record.sumber || 'Standar Mutu HARA HQ',
      status_aktif: record.status_aktif || 'Aktif',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  if (table === 'onboarding_batches') {
    return {
      id: cleanId,
      nomor_batch: record.nomor_batch || record.kode || '',
      nama_batch: record.nama_batch || record.nama || 'Batch Onboarding',
      tanggal_mulai: record.tanggal_mulai || record.tanggal || new Date().toISOString().split('T')[0],
      tanggal_selesai: record.tanggal_selesai || record.tanggal || new Date().toISOString().split('T')[0],
      kode_outlet_lokasi: record.kode_outlet_lokasi || record.kode_outlet || 'Kantor Lempongsari',
      status: record.status || 'Berjalan',
      kuota_min: Number(record.kuota_min || 11),
      kuota_max: Number(record.kuota_max || 17),
      peserta: Array.isArray(record.peserta) ? record.peserta : [],
      lead_trainer: record.lead_trainer || 'Haikal Abi',
      catatan_batch: record.catatan_batch || '',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  if (table === 'penilaian_praktik_onboarding_produk') {
    return {
      id: cleanId,
      tanggal: record.tanggal || new Date().toISOString().split('T')[0],
      kru_id: record.kru_id || record.kruId || '',
      nama_kru: record.nama_kru || record.namaKru || record.kru_nama || 'Peserta',
      kode_outlet: record.kode_outlet || record.outletCode || 'Kantor Lempongsari',
      nama_outlet: record.nama_outlet || record.outlet_penempatan || '',
      batch_id: record.batch_id || record.batchId || '',
      nama_batch: record.nama_batch || record.batch || '',
      divisi: record.divisi || 'Kitchen',
      produk_nama: record.produk_nama || record.productNama || record.nama_produk || 'Produk SOP',
      kode_sop: record.kode_sop || record.kode || '',
      station: record.station || '',
      station_label: record.station_label || record.station || '',
      day: record.day || 'Day 1',
      waktu_detik: Number(record.waktu_detik || record.durasi_detik || record.timerSeconds || 0),
      target_detik: Number(record.target_detik || record.targetDetik || 300),
      suhu_minyak_probe: record.suhu_minyak_probe !== undefined ? Number(record.suhu_minyak_probe) : null,
      gramatur_aktual:
        record.gramatur_aktual !== undefined
          ? Number(record.gramatur_aktual)
          : record.gramaturAktual !== undefined
          ? Number(record.gramaturAktual)
          : null,
      skor_prosedur: Number(record.skor_prosedur || 0),
      skor_waktu: Number(record.skor_waktu || 0),
      skor_knowledge: Number(record.skor_knowledge !== undefined ? record.skor_knowledge : 100),
      skor_kebersihan: Number(record.skor_kebersihan || 90),
      skor_kerjasama: Number(record.skor_kerjasama || 90),
      skor_keaktifan: Number(record.skor_keaktifan || 90),
      skor_ketepatan: Number(record.skor_ketepatan || 90),
      subskor_teknis: Number(record.subskor_teknis || 0),
      subskor_sikap: Number(record.subskor_sikap || 0),
      skor_akhir: Number(record.skor_akhir || 0),
      status_kelulusan: record.status_kelulusan || record.status || 'Kompeten',
      status: record.status || record.status_kelulusan || 'Kompeten',
      gagal_titik_kritis: Boolean(record.gagal_titik_kritis),
      titik_kritis_gagal_detail: Array.isArray(record.titik_kritis_gagal_detail)
        ? record.titik_kritis_gagal_detail
        : [],
      knowledge_questions: record.knowledge_questions || null,
      checklist_langkah: Array.isArray(record.checklist_langkah)
        ? record.checklist_langkah
        : record.stepChecklist || [],
      penilai_nama: record.penilai_nama || record.trainer_nama || 'Trainer HARA',
      catatan: record.catatan || record.catatanTrainer || '',
      catatan_trainer: record.catatan_trainer || record.catatan || '',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  if (table === 'penilaian_sikap_kebersihan_kru') {
    return {
      id: cleanId,
      tanggal: record.tanggal || new Date().toISOString().split('T')[0],
      kru_id: record.kru_id || record.kruId || '',
      nama_kru: record.nama_kru || record.namaKru || 'Peserta',
      kode_outlet: record.kode_outlet || record.outletCode || '',
      nama_outlet: record.nama_outlet || '',
      batch_id: record.batch_id || record.batchId || '',
      shift: record.shift || 'Shift 1',
      skor_grooming: Number(record.skor_grooming || 90),
      skor_resik: Number(record.skor_resik || 90),
      skor_attitude: Number(record.skor_attitude || 90),
      skor_disiplin: Number(record.skor_disiplin || 90),
      skor_total: Number(record.skor_total || 90),
      status_kelulusan: record.status_kelulusan || 'Sangat Baik',
      checklist_detail: record.checklist_detail || [],
      catatan: record.catatan || '',
      penilai_nama: record.penilai_nama || 'Trainer',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  if (table === 'penilaian_jobdesk_stasiun') {
    return {
      id: cleanId,
      tanggal: record.tanggal || new Date().toISOString().split('T')[0],
      batch_id: record.batch_id || '',
      batch_name: record.batch_name || '',
      kode_outlet: record.kode_outlet || '',
      nama_outlet: record.nama_outlet || '',
      stasiun: record.stasiun || record.station || 'Station 1',
      shift: record.shift || 'Shift 1',
      kru_names: Array.isArray(record.kru_names) ? record.kru_names : [],
      penilai_nama: record.penilai_nama || 'Trainer',
      skor_5s_kebersihan: Number(record.skor_5s_kebersihan || 90),
      detail_5s: record.detail_5s || {},
      skor_kerjasama_komunikasi: Number(record.skor_kerjasama_komunikasi || 90),
      detail_kerjasama: record.detail_kerjasama || {},
      skor_akhir: Number(record.skor_akhir || record.skor_total || 90),
      catatan: record.catatan || '',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  if (table === 'app_users') {
    return {
      id: cleanId,
      nama: record.nama || 'Pengguna HARA',
      email: String(record.email || '').toLowerCase().trim(),
      username: record.username || (record.email ? String(record.email).split('@')[0] : cleanId),
      password_hash: record.password_hash || record.password || 'hara123',
      role: record.role || 'Trainer',
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      status_aktif: record.status_aktif !== false && record.status_aktif !== 'Nonaktif' ? 'Aktif' : 'Nonaktif',
      created_at: record.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  return { id: cleanId, ...record };
}

export const ALL_MANAGED_TABLES = [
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
  'penilaian_tim_stasiun',
  'attitude_hara',
  'hasil_ujian_mingguan',
  'penugasan_trainer',
  'tna',
  'rencana_training',
  'observasi_lapangan',
  'coaching_log',
  'gap_analysis',
  'kartu_keluhan',
  'talent_tracker',
  'ojt_monitoring',
];

export const WEBHOOK_RELAY_TABLES = new Set([
  'penilaian_praktik_onboarding_produk',
  'penilaian_sikap_kebersihan_kru',
  'penilaian_jobdesk_stasiun',
  'attitude_hara',
  'hasil_ujian_mingguan',
  'kru',
  'outlets',
  'onboarding_batches',
  'observasi_lapangan',
  'coaching_log',
  'tna',
  'kartu_keluhan',
  'rencana_training',
  'penugasan_trainer',
]);

export const DEFAULT_SYSTEM_SETTINGS = {
  id: 'settings-1',
  email_penerima: 'management@harachicken.com',
  notif_prioritas_tinggi: 'Ya',
  ambang_pola_berulang: 3,
  hari_pola_berulang: 30,
  nama_perusahaan: 'HARA TRAINING & OPERATIONS',
  lead_trainer: 'Haikal Abi',
  jabatan_lead_trainer: 'Trainer Operasional Cabang',
  nik_trainer: 'HC-TRN-2024-001',
  alamat_kantor: 'HQ Jl. Kebon Jeruk No. 88, Jakarta Barat',
  telepon_kantor: '+62 812-3456-7890',
  bobot_teori: 25,
  bobot_praktik: 50,
  bobot_lisan: 25,
  passing_grade_lulus: 75,
  passing_grade_mahir: 85,
  inactivity_timeout_minutes: 15,
  supervisor_security_pin: '123456',
  google_sheets_webhook_url: DEFAULT_GOOGLE_SHEETS_WEBHOOK,
};

let hasBootstrappedServer = false;

export async function seedSupabaseMasterDataIfEmpty() {
  const supabase = getServerSupabase();
  const store = readServerStore();
  let changed = false;

  if (!Array.isArray(store.app_users) || store.app_users.length === 0) {
    store.app_users = MASTER_STAFF_REGISTRY.map((u) => ({
      ...u,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));
    changed = true;
  }

  if (!Array.isArray(store.settings) || store.settings.length === 0) {
    store.settings = [DEFAULT_SYSTEM_SETTINGS];
    changed = true;
  }

  if (!supabase) {
    if (changed) writeServerStore(store);
    hasBootstrappedServer = true;
    return;
  }

  try {
    // 1. Hydrate all keys from Supabase app_store into local server cache automatically
    const { data: appStoreRows } = await supabase.from('app_store').select('key, value, updated_at');
    if (Array.isArray(appStoreRows)) {
      for (const row of appStoreRows) {
        if (!row?.key || !Array.isArray(row.value)) continue;
        const cleanKey = String(row.key).replace(/^sync_/, '');
        if (!Array.isArray(store[cleanKey]) || row.value.length > store[cleanKey].length) {
          store[cleanKey] = row.value;
          changed = true;
        }
      }
    }

    // 2. Ensure MASTER_STAFF_REGISTRY is seeded in structured app_users (if writable) & app_store['app_users']
    const { data: existingUsers } = await supabase.from('app_users').select('id, email, username');
    const existingIds = new Set((existingUsers || []).map((u: any) => String(u.id || '').toLowerCase()));
    const existingEmails = new Set((existingUsers || []).map((u: any) => String(u.email || '').toLowerCase()));

    for (const u of MASTER_STAFF_REGISTRY) {
      if (!existingIds.has(u.id.toLowerCase()) && !existingEmails.has(u.email.toLowerCase())) {
        try {
          await supabase.from('app_users').insert({
            id: u.id,
            nama: u.nama,
            email: u.email,
            username: u.username,
            password_hash: u.password_hash,
            role: u.role,
            kode_outlet: u.kode_outlet,
            status_aktif: 'Aktif',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        } catch {}
      }
    }

    const { data: liveUsers } = await supabase.from('app_users').select('*');
    if (Array.isArray(liveUsers) && liveUsers.length > 0) {
      const mergedMap = new Map<string, any>();
      (store.app_users || []).forEach((u: any) => mergedMap.set(u.id, u));
      liveUsers.forEach((u: any) => mergedMap.set(u.id, u));
      store.app_users = Array.from(mergedMap.values());
      changed = true;
    }

    // Ensure app_users & settings are always mirrored in app_store
    try {
      await supabase.from('app_store').upsert(
        [
          { key: 'app_users', value: store.app_users, updated_at: new Date().toISOString() },
          { key: 'settings', value: store.settings, updated_at: new Date().toISOString() },
        ],
        { onConflict: 'key' }
      );
    } catch {}

    if (changed) writeServerStore(store);
    hasBootstrappedServer = true;
  } catch {
    if (changed) writeServerStore(store);
    hasBootstrappedServer = true;
  }
}

export async function relayToGoogleSheetsWebhook(
  table: string,
  records: any[],
  targetWebhookUrl: string,
  actionType: 'UPSERT_RECORD' | 'DELETE_RECORD' = 'UPSERT_RECORD'
) {
  if (!targetWebhookUrl || !targetWebhookUrl.startsWith('http')) return;
  const store = readServerStore();
  let successCount = 0;

  for (const item of records) {
    if (!item) continue;
    try {
      const payload = {
        event: 'AUTO_RELAY_SYNC',
        action:
          actionType === 'DELETE_RECORD'
            ? 'DELETE_RECORD'
            : table === 'penilaian_praktik_onboarding_produk'
            ? 'ADD_PENILAIAN'
            : 'UPSERT_RECORD',
        table,
        timestamp: new Date().toISOString(),
        payload: item,
        ...item,
      };
      const resp = await fetch(targetWebhookUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      if (resp.ok || resp.status === 302 || resp.status === 200) {
        successCount++;
      }
    } catch {
      // Ignore transient webhook errors
    }
  }

  store._webhook_meta = {
    lastSyncedAt: new Date().toISOString(),
    lastTable: table,
    lastAction: actionType,
    deliveredCount: successCount,
  };
  writeServerStore(store);
}

// =========================================================================
// ROUTE HANDLERS (REUSED BY EXPRESS, VITE DEV MIDDLEWARE, AND VERCEL FUNCTIONS)
// =========================================================================

export async function handleHealth(_req: any, res: any) {
  if (!hasBootstrappedServer) {
    await seedSupabaseMasterDataIfEmpty().catch(() => {});
  }
  const supabase = getServerSupabase();
  const store = readServerStore();
  const activeTablesCount = ALL_MANAGED_TABLES.filter(
    (t) => Array.isArray(store[t]) && store[t].length > 0
  ).length;

  return sendJson(res, 200, {
    status: 'ok',
    supabaseConfigured: Boolean(supabase),
    autoBootstrapped: hasBootstrappedServer,
    activeTablesCount,
    runtime: process.env.VERCEL ? 'vercel-serverless' : 'node-server',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
}

export async function handleDbStatus(_req: any, res: any) {
  if (!hasBootstrappedServer) {
    await seedSupabaseMasterDataIfEmpty().catch(() => {});
  }
  const supabase = getServerSupabase();
  const { url, hasServiceRole } = getServerSupabaseConfig();
  const store = readServerStore();
  const sheetsWebhook =
    process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
    store._google_sheet_webhook ||
    store.settings?.[0]?.google_sheets_webhook_url ||
    DEFAULT_GOOGLE_SHEETS_WEBHOOK;

  const tableCounts: Record<string, number> = {};
  for (const t of ALL_MANAGED_TABLES) {
    tableCounts[t] = Array.isArray(store[t]) ? store[t].length : 0;
  }

  return sendJson(res, 200, {
    ok: true,
    online: true,
    supabaseConfigured: Boolean(supabase),
    supabaseUrlConfigured: Boolean(url),
    hasServiceRole,
    autoBootstrapped: hasBootstrappedServer,
    tableCounts,
    webhookMeta: store._webhook_meta || null,
    googleSheetsWebhookUrl: sheetsWebhook,
    timestamp: new Date().toISOString(),
  });
}

export async function handleAuthLogin(req: any, res: any) {
  try {
    const body = await parseRequestBody(req);
    const identifier = body?.identifier || body?.email || body?.username;
    const password = body?.password;
    if (!identifier || !password) {
      return sendJson(res, 400, {
        success: false,
        message: 'Email/username dan kata sandi wajib diisi.',
      });
    }

    const cleanId = String(identifier).trim().toLowerCase();
    const inputPass = String(password).trim();
    const supabase = getServerSupabase();
    let userFound: any = null;

    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('app_users')
          .select('*')
          .or(`email.ilike.${cleanId},username.ilike.${cleanId}`)
          .limit(1);

        if (!error && data && data.length > 0) {
          userFound = data[0];
          const validPass = String(userFound.password_hash || userFound.password || '').trim();
          if (inputPass !== validPass) {
            return sendJson(res, 401, {
              success: false,
              message: 'Kata sandi tidak sesuai dengan database Supabase.',
            });
          }
        }
      } catch {}

      // Fallback check inside app_store['app_users']
      if (!userFound) {
        try {
          const { data: storeRow } = await supabase
            .from('app_store')
            .select('value')
            .eq('key', 'app_users')
            .maybeSingle();
          if (storeRow && Array.isArray(storeRow.value)) {
            userFound = storeRow.value.find(
              (u: any) =>
                (u.email && String(u.email).toLowerCase().trim() === cleanId) ||
                (u.username && String(u.username).toLowerCase().trim() === cleanId)
            );
          }
        } catch {}
      }
    }

    if (!userFound) {
      const store = readServerStore();
      const localUsers = store.app_users || [];
      userFound = localUsers.find(
        (u: any) =>
          (u.email && u.email.toLowerCase() === cleanId) ||
          (u.username && u.username.toLowerCase() === cleanId)
      );
    }

    if (!userFound) {
      userFound = MASTER_STAFF_REGISTRY.find(
        (u) => u.email.toLowerCase() === cleanId || u.username.toLowerCase() === cleanId
      );
    }

    if (!userFound) {
      return sendJson(res, 401, {
        success: false,
        message: 'Akun dengan email/username tersebut tidak ditemukan.',
      });
    }

    const validPass = String(userFound.password_hash || userFound.password || 'hara123').trim();
    if (inputPass !== validPass) {
      return sendJson(res, 401, {
        success: false,
        message: 'Kata sandi tidak cocok. Silakan coba kembali.',
      });
    }

    const nowIso = new Date().toISOString();

    // Sinkronkan juga ke Supabase Auth bila Service Role tersedia
    const adminSupabase = getAdminSupabase();
    if (adminSupabase && userFound.email) {
      try {
        const { data: listData } = await adminSupabase.auth.admin.listUsers({ perPage: 200 });
        const existingAuth = listData?.users?.find(
          (au: any) => au.email?.toLowerCase() === String(userFound.email).toLowerCase()
        );
        if (!existingAuth) {
          await adminSupabase.auth.admin.createUser({
            email: String(userFound.email).toLowerCase(),
            password: validPass,
            email_confirm: true,
            user_metadata: {
              nama: userFound.nama,
              role: userFound.role,
              kode_outlet: userFound.kode_outlet || 'Kantor Lempongsari',
            },
          });
        }
      } catch {}
    }

    if (supabase) {
      try {
        await supabase
          .from('app_users')
          .update({ last_login: nowIso, updated_at: nowIso })
          .eq('id', userFound.id);
      } catch {}
      try {
        await supabase.from('log_aktivitas').insert({
          id: 'log-' + Date.now(),
          tipe: 'LOGIN',
          tipe_aksi: 'LOGIN',
          modul: 'Autentikasi',
          deskripsi: `Pengguna ${userFound.nama} (${userFound.role}) berhasil login via Supabase Backend.`,
          detail: `Pengguna ${userFound.nama} (${userFound.role}) berhasil login via Supabase Backend.`,
          user_nama: userFound.nama,
          role: userFound.role,
          created_at: nowIso,
          timestamp: nowIso,
        });
      } catch {}
    }

    const safeUser = {
      id: userFound.id,
      nama: userFound.nama,
      email: userFound.email,
      role: userFound.role,
      kode_outlet: userFound.kode_outlet || 'Kantor Lempongsari',
      status_aktif: 'Aktif',
      created_at: userFound.created_at || nowIso,
    };

    return sendJson(res, 200, {
      success: true,
      message: 'Login berhasil.',
      user: safeUser,
    });
  } catch (err: any) {
    return sendJson(res, 500, {
      success: false,
      message: err?.message || 'Gagal autentikasi via server.',
    });
  }
}

export async function handleAuthChangePassword(req: any, res: any) {
  try {
    const body = await parseRequestBody(req);
    const { identifier, oldPass, newPass } = body || {};
    if (!identifier || !oldPass || !newPass) {
      return sendJson(res, 400, { success: false, message: 'Semua kolom wajib diisi.' });
    }

    const cleanId = String(identifier).trim().toLowerCase();
    const cleanOld = String(oldPass).trim();
    const cleanNew = String(newPass).trim();

    if (cleanNew.length < 6) {
      return sendJson(res, 400, { success: false, message: 'Kata sandi baru minimal 6 karakter.' });
    }

    const supabase = getServerSupabase();
    let userFound: any = null;

    if (supabase) {
      try {
        const { data } = await supabase
          .from('app_users')
          .select('*')
          .or(`email.ilike.${cleanId},username.ilike.${cleanId}`)
          .limit(1);
        if (data && data.length > 0) userFound = data[0];
      } catch {}

      if (!userFound) {
        try {
          const { data: storeRow } = await supabase
            .from('app_store')
            .select('value')
            .eq('key', 'app_users')
            .maybeSingle();
          if (storeRow && Array.isArray(storeRow.value)) {
            userFound = storeRow.value.find(
              (u: any) =>
                (u.email && String(u.email).toLowerCase().trim() === cleanId) ||
                (u.username && String(u.username).toLowerCase().trim() === cleanId)
            );
          }
        } catch {}
      }
    }

    const store = readServerStore();
    if (!userFound) {
      const localUsers = store.app_users || [];
      userFound = localUsers.find(
        (u: any) =>
          (u.email && u.email.toLowerCase() === cleanId) ||
          (u.username && u.username.toLowerCase() === cleanId)
      );
    }

    if (!userFound) {
      userFound = MASTER_STAFF_REGISTRY.find(
        (u) => u.email.toLowerCase() === cleanId || u.username.toLowerCase() === cleanId
      );
    }

    if (!userFound) {
      return sendJson(res, 404, { success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const currentPass = String(userFound.password_hash || userFound.password || 'hara123').trim();
    if (cleanOld !== currentPass) {
      return sendJson(res, 401, { success: false, message: 'Kata sandi lama tidak cocok.' });
    }

    const nowIso = new Date().toISOString();

    if (supabase) {
      try {
        await supabase
          .from('app_users')
          .update({ password_hash: cleanNew, updated_at: nowIso })
          .eq('id', userFound.id);
      } catch {}

      try {
        const { data: storeRow } = await supabase
          .from('app_store')
          .select('value')
          .eq('key', 'app_users')
          .maybeSingle();
        if (storeRow && Array.isArray(storeRow.value)) {
          const updatedList = storeRow.value.map((u: any) =>
            u.id === userFound.id ? { ...u, password_hash: cleanNew, updated_at: nowIso } : u
          );
          await supabase
            .from('app_store')
            .upsert({ key: 'app_users', value: updatedList, updated_at: nowIso }, { onConflict: 'key' });
        }
      } catch {}

      try {
        await supabase.from('log_aktivitas').insert({
          id: 'log-' + Date.now(),
          tipe: 'UBAH',
          tipe_aksi: 'UBAH',
          modul: 'Keamanan',
          deskripsi: `Kata sandi akun ${userFound.nama} berhasil diperbarui di Supabase.`,
          detail: `Kata sandi akun ${userFound.nama} berhasil diperbarui di Supabase.`,
          user_nama: userFound.nama,
          role: userFound.role,
          created_at: nowIso,
          timestamp: nowIso,
        });
      } catch {}
    }

    const adminSupabase = getAdminSupabase();
    if (adminSupabase && userFound.email) {
      try {
        const { data: listData } = await adminSupabase.auth.admin.listUsers({ perPage: 200 });
        const existingAuth = listData?.users?.find(
          (au: any) => au.email?.toLowerCase() === String(userFound.email).toLowerCase()
        );
        if (existingAuth) {
          await adminSupabase.auth.admin.updateUserById(existingAuth.id, { password: cleanNew });
        }
      } catch {}
    }

    if (!store.app_users) store.app_users = [];
    const idx = store.app_users.findIndex((u: any) => u.id === userFound.id);
    if (idx >= 0) {
      store.app_users[idx].password_hash = cleanNew;
      store.app_users[idx].updated_at = nowIso;
    } else {
      store.app_users.push({ ...userFound, password_hash: cleanNew, updated_at: nowIso });
    }
    writeServerStore(store);

    return sendJson(res, 200, { success: true, message: 'Kata sandi berhasil diperbarui.' });
  } catch (err: any) {
    return sendJson(res, 500, {
      success: false,
      message: err?.message || 'Gagal mengubah kata sandi.',
    });
  }
}

function mergeArraysById(existingList: any[], incomingList: any[]) {
  const map = new Map<string, any>();
  (Array.isArray(existingList) ? existingList : []).forEach((item) => {
    if (item && item.id) map.set(String(item.id), item);
  });
  (Array.isArray(incomingList) ? incomingList : []).forEach((item) => {
    if (item && item.id) {
      const prev = map.get(String(item.id));
      map.set(String(item.id), prev ? { ...prev, ...item } : item);
    }
  });
  return Array.from(map.values());
}

export async function handleDbInit(_req: any, res: any) {
  try {
    if (!hasBootstrappedServer) {
      await seedSupabaseMasterDataIfEmpty().catch(() => {});
    }
    const store = readServerStore();
    const supabase = getServerSupabase();

    if (supabase) {
      // 1. Always read app_store first as primary cloud snapshot (works across all RLS configs)
      try {
        const { data: appData, error: appErr } = await supabase.from('app_store').select('*');
        if (!appErr && Array.isArray(appData)) {
          for (const row of appData) {
            if (row.key && Array.isArray(row.value)) {
              const cleanKey = String(row.key).replace(/^sync_/, '');
              if (row.value.length > 0) {
                store[cleanKey] = mergeArraysById(store[cleanKey] || [], row.value);
              }
            }
          }
        }
      } catch {}

      // 2. Also merge structured tables so manual SQL rows are included
      for (const table of ALL_MANAGED_TABLES) {
        if (table === 'settings') continue;
        try {
          const { data, error } = await supabase.from(table).select('*').limit(1000);
          if (!error && Array.isArray(data) && data.length > 0) {
            store[table] = mergeArraysById(store[table] || [], data);
          }
        } catch {}
      }
    }

    if (Array.isArray(store.outlets)) {
      const seenCodes = new Set<string>();
      store.outlets = store.outlets.filter((item: any) => {
        if (!item) return false;
        const code = String(item.kode_outlet || item.id || '').trim().toUpperCase();
        if (!code || seenCodes.has(code)) return false;
        seenCodes.add(code);
        return true;
      });
    }

    writeServerStore(store);

    const sheetsWebhook =
      process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
      store._google_sheet_webhook ||
      store.settings?.[0]?.google_sheets_webhook_url ||
      DEFAULT_GOOGLE_SHEETS_WEBHOOK;

    return sendJson(res, 200, {
      success: true,
      data: store,
      supabaseConfig: null,
      supabaseConnected: Boolean(supabase),
      googleSheetsWebhookUrl: sheetsWebhook,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    return sendJson(res, 500, {
      success: false,
      error: err?.message || 'Gagal memuat data dari server',
    });
  }
}

export async function handleDbBootstrap(req: any, res: any) {
  try {
    const body = await parseRequestBody(req);
    const incomingTables = body?.tables || {};
    const forceSeed = Boolean(body?.force);
    const supabase = getServerSupabase();
    const store = readServerStore();

    const seededTables: string[] = [];
    const nowIso = new Date().toISOString();

    for (const [tableName, records] of Object.entries(incomingTables)) {
      if (!Array.isArray(records) || records.length === 0) continue;
      const existing = Array.isArray(store[tableName]) ? store[tableName] : [];
      if (forceSeed || existing.length === 0) {
        store[tableName] = records;
        seededTables.push(tableName);
      } else {
        const merged = mergeArraysById(existing, records);
        if (merged.length > existing.length) {
          store[tableName] = merged;
          seededTables.push(tableName);
        }
      }

      if (supabase && seededTables.includes(tableName)) {
        try {
          await supabase.from('app_store').upsert(
            { key: tableName, value: store[tableName], updated_at: nowIso },
            { onConflict: 'key' }
          );
        } catch {}

        if (tableName !== 'app_users' && tableName !== 'settings') {
          for (const rec of store[tableName].slice(0, 100)) {
            try {
              const sanitized = sanitizeRecordServerSide(tableName, rec);
              await supabase.from(tableName).upsert(sanitized, { onConflict: 'id' });
            } catch {}
          }
        }
      }
    }

    writeServerStore(store);

    return sendJson(res, 200, {
      success: true,
      seededTables,
      totalSeededTables: seededTables.length,
      timestamp: nowIso,
    });
  } catch (err: any) {
    return sendJson(res, 500, {
      success: false,
      message: err?.message || 'Gagal bootstrap database otomatis.',
    });
  }
}

export async function handleDbAutoProvision(req: any, res: any) {
  try {
    const body = await parseRequestBody(req);
    const incomingTables = body?.tables || {};
    await seedSupabaseMasterDataIfEmpty();

    const supabase = getServerSupabase();
    const store = readServerStore();
    const nowIso = new Date().toISOString();
    const tableResults: Record<string, { count: number; cloudSynced: boolean }> = {};

    for (const [tableName, records] of Object.entries(incomingTables)) {
      if (!Array.isArray(records)) continue;
      const merged = mergeArraysById(store[tableName] || [], records);
      store[tableName] = merged;
      let cloudSynced = false;

      if (supabase) {
        try {
          const { error } = await supabase.from('app_store').upsert(
            { key: tableName, value: merged, updated_at: nowIso },
            { onConflict: 'key' }
          );
          if (!error) cloudSynced = true;
        } catch {}
      }

      tableResults[tableName] = { count: merged.length, cloudSynced };
    }

    writeServerStore(store);

    return sendJson(res, 200, {
      success: true,
      supabaseConnected: Boolean(supabase),
      provisionedAt: nowIso,
      tableResults,
      message: `Backend & database otomatis terprovision (${Object.keys(tableResults).length} tabel terverifikasi & sinkron).`,
    });
  } catch (err: any) {
    return sendJson(res, 500, {
      success: false,
      message: err?.message || 'Gagal auto-provision backend & database.',
    });
  }
}

export async function handleDbConfig(req: any, res: any) {
  try {
    const body = await parseRequestBody(req);
    const { url, anonKey, googleSheetsWebhookUrl, webhookUrl } = body || {};
    const store = readServerStore();
    if (url || anonKey) {
      store._supabase_config = { url, anonKey };
    }
    const targetWebhook = googleSheetsWebhookUrl || webhookUrl;
    if (targetWebhook) {
      store._google_sheet_webhook = String(targetWebhook).trim();
      if (!Array.isArray(store.settings) || store.settings.length === 0) {
        store.settings = [{ ...DEFAULT_SYSTEM_SETTINGS, google_sheets_webhook_url: store._google_sheet_webhook }];
      } else {
        store.settings[0] = { ...store.settings[0], google_sheets_webhook_url: store._google_sheet_webhook };
      }
      const supabase = getServerSupabase();
      if (supabase) {
        supabase
          .from('app_store')
          .upsert({ key: 'settings', value: store.settings, updated_at: new Date().toISOString() }, { onConflict: 'key' })
          .then(() => {}, () => {});
      }
    }
    writeServerStore(store);
    return sendJson(res, 200, {
      success: true,
      message: 'Konfigurasi Supabase & Webhook Google Sheets berhasil disimpan terpusat di server.',
      googleSheetsWebhookUrl: store._google_sheet_webhook || DEFAULT_GOOGLE_SHEETS_WEBHOOK,
    });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, error: err?.message });
  }
}

export async function handleDbSync(req: any, res: any) {
  try {
    const body = await parseRequestBody(req);
    const { table, records, record, action } = body || {};
    if (!table) {
      return sendJson(res, 400, { success: false, message: 'Nama tabel wajib diisi.' });
    }

    const supabase = getServerSupabase();
    const currentStore = readServerStore();

    if ((!currentStore[table] || currentStore[table].length === 0) && supabase) {
      try {
        const { data: existingRow } = await supabase
          .from('app_store')
          .select('value')
          .eq('key', table)
          .maybeSingle();
        if (existingRow && Array.isArray(existingRow.value)) {
          currentStore[table] = existingRow.value;
        }
      } catch {}
    }

    if (!Array.isArray(currentStore[table])) {
      currentStore[table] = [];
    }

    const incomingRecords: any[] = records || (record ? [record] : []);
    const webhookUrl =
      process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
      currentStore._google_sheet_webhook ||
      currentStore.settings?.[0]?.google_sheets_webhook_url ||
      DEFAULT_GOOGLE_SHEETS_WEBHOOK;

    if (action === 'DELETE') {
      const idsToDelete = new Set(incomingRecords.map((r: any) => r.id).filter(Boolean));
      currentStore[table] = currentStore[table].filter((r: any) => !idsToDelete.has(r.id));

      if (supabase) {
        for (const id of idsToDelete) {
          try {
            await supabase.from(table).delete().eq('id', id);
          } catch {}
        }
        try {
          await supabase.from('app_store').upsert(
            [
              { key: table, value: currentStore[table], updated_at: new Date().toISOString() },
              { key: `sync_${table}`, value: currentStore[table], updated_at: new Date().toISOString() },
            ],
            { onConflict: 'key' }
          );
        } catch {}
      }

      if (WEBHOOK_RELAY_TABLES.has(table) && incomingRecords.length > 0) {
        relayToGoogleSheetsWebhook(table, incomingRecords, webhookUrl, 'DELETE_RECORD').catch(() => {});
      }
    } else {
      for (const inc of incomingRecords) {
        if (!inc) continue;
        const keyId = inc.id || (table === 'settings' ? 'settings-1' : null);
        if (!keyId) continue;
        const idx = currentStore[table].findIndex((r: any) => (r.id || (table === 'settings' ? 'settings-1' : null)) === keyId);
        if (idx >= 0) {
          currentStore[table][idx] = { ...currentStore[table][idx], ...inc, id: keyId };
        } else {
          currentStore[table].unshift({ ...inc, id: keyId });
        }
      }

      if (table === 'settings' && currentStore.settings?.[0]?.google_sheets_webhook_url) {
        currentStore._google_sheet_webhook = String(currentStore.settings[0].google_sheets_webhook_url).trim();
      }

      if (supabase) {
        try {
          await supabase.from('app_store').upsert(
            [
              { key: table, value: currentStore[table], updated_at: new Date().toISOString() },
              { key: `sync_${table}`, value: currentStore[table], updated_at: new Date().toISOString() },
            ],
            { onConflict: 'key' }
          );
        } catch {}

        if (table !== 'settings' && table !== 'app_users') {
          for (const rec of incomingRecords) {
            if (!rec) continue;
            const sanitized = sanitizeRecordServerSide(table, rec);
            try {
              await supabase.from(table).upsert(sanitized, { onConflict: 'id' });
            } catch {}
          }
        }
      }

      if (WEBHOOK_RELAY_TABLES.has(table) && incomingRecords.length > 0) {
        relayToGoogleSheetsWebhook(table, incomingRecords, webhookUrl, 'UPSERT_RECORD').catch(() => {});
      }
    }

    writeServerStore(currentStore);
    return sendJson(res, 200, {
      success: true,
      count: currentStore[table].length,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    return sendJson(res, 500, {
      success: false,
      error: err?.message || 'Gagal menyimpan data via server',
    });
  }
}

export async function handleSyncSpreadsheet(req: any, res: any) {
  try {
    const body = await parseRequestBody(req);
    const { payload, webhookUrl } = body || {};
    const store = readServerStore();
    const targetUrl =
      process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
      webhookUrl ||
      store._google_sheet_webhook ||
      store.settings?.[0]?.google_sheets_webhook_url ||
      DEFAULT_GOOGLE_SHEETS_WEBHOOK;

    if (!targetUrl || !String(targetUrl).startsWith('https://script.google.com/')) {
      return sendJson(res, 400, {
        success: false,
        message: 'URL Webhook Google Sheets belum diatur atau tidak valid.',
      });
    }

    const response = await fetch(targetUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload || { action: 'PING', timestamp: new Date().toISOString() }),
    });

    const respText = await response.text().catch(() => '');
    store._webhook_meta = {
      lastSyncedAt: new Date().toISOString(),
      lastAction: payload?.action || payload?.event || 'DIRECT_SYNC',
      lastStatus: response.status,
    };
    writeServerStore(store);

    return sendJson(res, 200, {
      success: true,
      status: response.status,
      remoteResponse: respText.slice(0, 300),
      message: 'Data berhasil dikirim ke Google Spreadsheet via Server Proxy.',
    });
  } catch (err: any) {
    return sendJson(res, 500, {
      success: false,
      message: err?.message || 'Gagal mengirim ke Google Spreadsheet via server.',
    });
  }
}

export async function handleWebhookAutoSync(req: any, res: any) {
  try {
    const body = await parseRequestBody(req);
    const store = readServerStore();
    const targetUrl =
      body?.webhookUrl ||
      process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
      store._google_sheet_webhook ||
      store.settings?.[0]?.google_sheets_webhook_url ||
      DEFAULT_GOOGLE_SHEETS_WEBHOOK;

    if (!targetUrl || !String(targetUrl).startsWith('https://script.google.com/')) {
      return sendJson(res, 400, {
        success: false,
        message: 'URL Web App Google Apps Script belum diatur atau tidak valid.',
      });
    }

    const tablesToExport = [
      'penilaian_praktik_onboarding_produk',
      'kru',
      'onboarding_batches',
      'outlets',
      'penilaian_sikap_kebersihan_kru',
      'penilaian_jobdesk_stasiun',
      'attitude_hara',
      'hasil_ujian_mingguan',
      'tna',
    ];

    const tablesPayload: Record<string, any[]> = {};
    let totalRows = 0;

    for (const t of tablesToExport) {
      const candidate = Array.isArray(body?.tables?.[t])
        ? body.tables[t]
        : Array.isArray(store[t])
        ? store[t]
        : [];
      if (candidate.length > 0) {
        tablesPayload[t] = candidate;
        totalRows += candidate.length;
      }
    }

    const response = await fetch(targetUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'BULK_SYNC',
        timestamp: new Date().toISOString(),
        tables: tablesPayload,
      }),
    });

    const rawText = await response.text().catch(() => '');
    store._webhook_meta = {
      lastSyncedAt: new Date().toISOString(),
      lastAction: 'BULK_SYNC',
      deliveredCount: totalRows,
      lastStatus: response.status,
    };
    writeServerStore(store);

    return sendJson(res, 200, {
      success: true,
      syncedCount: totalRows,
      tablesSynced: Object.keys(tablesPayload),
      status: response.status,
      remoteResponse: rawText.slice(0, 300),
      message: `Sinkronisasi otomatis ${totalRows} rekaman dari ${Object.keys(tablesPayload).length} modul ke Google Sheets selesai.`,
    });
  } catch (err: any) {
    return sendJson(res, 500, {
      success: false,
      message: err?.message || 'Gagal menjalankan auto-sync ke Google Apps Script.',
    });
  }
}

export async function handleWebhookScript(_req: any, res: any) {
  try {
    const sourcePath = path.join(process.cwd(), 'src', 'lib', 'googleSheetSync.ts');
    let scriptBody = '';
    if (fs.existsSync(sourcePath)) {
      const fileContent = fs.readFileSync(sourcePath, 'utf-8');
      const match = fileContent.match(/export const HARA_APPS_SCRIPT_TEMPLATE = `([\s\S]*?)`;/);
      if (match?.[1]) {
        scriptBody = match[1];
      }
    }
    if (!scriptBody) {
      scriptBody = '// Script Apps Script tersedia di menu Pengaturan Sistem -> Ekspor & Google Sheets.';
    }
    res.statusCode = 200;
    res.setHeader?.('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader?.('Content-Disposition', 'inline; filename="HARA_AutoSync_Code.gs"');
    res.end(scriptBody);
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal membaca script.' });
  }
}

function generateDomainAdvisorFallback(prompt: string): string {
  const pLower = prompt.toLowerCase();
  if (pLower.includes('grow') || pLower.includes('coaching')) {
    return `### Rekomendasi Skenario Coaching GROW (Trainer Operasional Hara Chicken)

**1. Goal (Tujuan):**
* Menyelaraskan target kru dengan standar operasional restoran (kecepatan saji, kepatuhan gramasi bumbu, dan keramahan pelayanan).
* Kru memahami ekspektasi pencapaian skor audit minimal 85% pada evaluasi berikutnya.

**2. Reality (Kondisi Saat Ini):**
* Evaluasi kesenjangan antara SOP riil di outlet dengan praktik yang dilakukan (misal: suhu minyak turun akibat batch terlalu padat, atau kelalaian ucapan greeting/upselling).

**3. Options (Pilihan Solusi):**
* **Opsi A:** Pendampingan (Shadowing) langsung oleh Senior Cook / Kepala Outlet selama 3 shift operasional.
* **Opsi B:** Refreshment modul 15 menit sebelum open store (fokus pada titik kritis SOP).

**4. Will (Komitmen Tindakan):**
* Kru menandatangani lembar komitmen GROW perbaikan mandiri dalam 7 hari kalender.`;
  }

  return `### Rekomendasi Trainer Operasional Hara Chicken

Terkait topik **"${prompt}"**, berikut panduan operasional terstandarisasi untuk tim outlet:

1. **Standarisasi Prosedur Kerja Baku:**
   * Pastikan setiap kru mematuhi lembar panduan SOP baku terkini: Deep Fryer 160°C selama 12 menit, Core Temp >= 74°C, Holding Warmer maks 120 menit (60-70°C), dan Sambal Bawang 30g.
2. **Evaluasi Berkala 4 Pilar Terpadu:**
   * Lakukan pengujian berkala melalui 4 pilar uji resmi: Teori SOP (20%), Praktik SOS (40%), Lisan HACCP (15%), dan Sikap Budaya H.A.R.A (25%).
3. **Tindak Lanjut Perbaikan Berkelanjutan:**
   * Catat setiap anomali ke dalam Modul Observasi Lapangan & TNA untuk pemetaan tren performa outlet secara menyeluruh.`;
}

export async function handleGeminiAdvisor(req: any, res: any) {
  const body = await parseRequestBody(req);
  const { prompt, contextData } = body || {};
  if (!prompt) {
    return sendJson(res, 400, { error: 'Prompt is required' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const systemInstruction = `Anda adalah "Hara Trainer AI Advisor" - Konsultan Ahli Trainer Operasional & Pelatihan Lapangan Restoran Cepat Saji (F&B) untuk Hara Chicken.
Gunakan bahasa Indonesia profesional, tegas, ramah, dan solutif. Gunakan bullet points atau penomoran rapi.`;
      const contents = contextData
        ? `[DATA OPERASIONAL HARA CHICKEN]\n${contextData}\n\n[PERMINTAAN USER]\n${prompt}`
        : prompt;

      for (const model of ['gemini-2.5-flash', 'gemini-2.5-flash-lite']) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents,
            config: { systemInstruction, temperature: 0.7 },
          });
          if (response?.text) {
            return sendJson(res, 200, { text: response.text });
          }
        } catch {}
      }
    } catch {}
  }

  return sendJson(res, 200, { text: generateDomainAdvisorFallback(prompt) });
}

export async function handleGeminiTrainingPlan(req: any, res: any) {
  const body = await parseRequestBody(req);
  const { tnaDescription, divisi, kodeOutlet } = body || {};

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Berdasarkan temuan TNA berikut di Outlet ${kodeOutlet || 'Semua'} untuk divisi ${divisi || 'Operasional'}:
"${tnaDescription || 'Kesenjangan standar operasional'}"

Buatkan rencana training terstruktur dengan format JSON valid persis seperti ini:
{
  "topik": "Judul Training Singkat & Menarik",
  "tujuan": "Tujuan pembelajaran spesifik (SMART)",
  "metode": "Demonstrasi Praktik / Roleplay / Simulasi",
  "durasi": "90 Menit",
  "alatBantu": "Alat bantu yang dibutuhkan",
  "rencanaLangkah": ["Langkah 1", "Langkah 2", "Langkah 3", "Langkah 4"]
}`;
      for (const model of ['gemini-2.5-flash', 'gemini-2.5-flash-lite']) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: { responseMimeType: 'application/json' },
          });
          if (response?.text) {
            return sendJson(res, 200, JSON.parse(response.text));
          }
        } catch {}
      }
    } catch {}
  }

  return sendJson(res, 200, {
    topik: `Pelatihan Standarisasi ${divisi || 'Operasional'} (${kodeOutlet || 'Semua Outlet'})`,
    tujuan: `Mengatasi gap: ${(tnaDescription || 'Kesesuaian standar operasional F&B').slice(0, 80)}...`,
    metode: 'Demonstrasi Praktik & Evaluasi Langsung',
    durasi: '90 Menit',
    alatBantu: 'Checklist SOP, Timer, Alat Masak & Bahan Praktik',
    rencanaLangkah: [
      'Briefing tujuan dan review materi titik kritis SOP',
      'Demonstrasi langsung oleh Lead Trainer / PIC Outlet',
      'Praktik mandiri berulang oleh kru yang dinilai',
      'Evaluasi rubrik skor dan komitmen GROW',
    ],
  });
}
