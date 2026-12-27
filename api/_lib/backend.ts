import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  signSessionToken,
  getSessionFromRequest,
  requireAuth,
  requireRole,
  sha256Hex,
  hashPasswordScrypt,
  verifyPasswordAgainstStored,
  validateGoogleWebhookUrl,
  validateSupabaseProjectUrl,
  STAFF_ROLES,
  PUBLIC_EXAM_READ_TABLES,
  PUBLIC_EXAM_WRITE_TABLES,
  SETTINGS_EDITOR_ROLES,
  EXAM_SESSION_CREATOR_ROLES,
  sendSecurityError,
  buildSessionCookieHeader,
  validateCleanUsername,
  generateExamPin,
  hashExamPin,
  verifyExamPin,
} from './security.ts';

export const DEFAULT_SUPABASE_URL = 'https://hunafmbuefjnizcffwgp.supabase.co';
export const DEFAULT_SUPABASE_KEY = 'sb_publishable_INztCJFhf6ul2aB2piKgdg_0uppPBaR';
export const DEFAULT_GOOGLE_SHEETS_WEBHOOK =
  process.env.GOOGLE_SHEETS_WEBHOOK_URL || '';

const LEGACY_EXPIRED_SUPABASE_HOST = 'bjkbvlpaaeekdqqlxavq.supabase.co';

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
  {
    id: 'onboard',
    nama: 'onboard',
    email: 'onboard',
    username: 'onboard',
    password_hash: 'hara123',
    role: 'Trainer',
    kode_outlet: 'ALL',
    status_aktif: 'Aktif',
  },
];

let cachedSupabase: SupabaseClient | null = null;
let cachedSupabaseSig = '';
let cachedAdminSupabase: SupabaseClient | null = null;
let cachedAdminSig = '';
let inMemoryFallbackStore: Record<string, any[]> = {};

let serverStoreRevision = 1;
const serverTableRevisions: Record<string, number> = {};
let hasLoadedCloudInit = false;
let lastCloudInitAt = 0;

function bumpStoreRevision(tableName?: string) {
  serverStoreRevision += 1;
  if (tableName) {
    serverTableRevisions[tableName] = serverStoreRevision;
  }
}

export function resetServerSupabaseClients() {
  cachedSupabase = null;
  cachedSupabaseSig = '';
  cachedAdminSupabase = null;
  cachedAdminSig = '';
  hasLoadedCloudInit = false;
  lastCloudInitAt = 0;
}

export function getServerSupabaseConfig() {
  const rawEnvUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_URL
  ).trim();
  const isLegacyEnv = rawEnvUrl.includes(LEGACY_EXPIRED_SUPABASE_HOST);
  const envUrl = isLegacyEnv ? DEFAULT_SUPABASE_URL : (rawEnvUrl || DEFAULT_SUPABASE_URL);

  const rawServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || '').trim();
  const serviceKey = isLegacyEnv ? '' : rawServiceKey;

  const rawAnonKey = (process.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY).trim();
  const anonKey = isLegacyEnv ? DEFAULT_SUPABASE_KEY : (rawAnonKey || DEFAULT_SUPABASE_KEY);

  try {
    const store = readServerStore();
    const runtimeCfg = store?._supabase_config;
    if (runtimeCfg && typeof runtimeCfg === 'object') {
      if (runtimeCfg.disconnected === true) {
        return { url: '', key: '', publicAnonKey: '', hasServiceRole: false, isCustomRuntime: true };
      }
      const rtUrl = String(runtimeCfg.url || '').trim();
      const rtKey = String(runtimeCfg.anonKey || '').trim();
      if (rtUrl && !rtUrl.includes(LEGACY_EXPIRED_SUPABASE_HOST)) {
        // Never downgrade the configured Supabase project from service_role to anon key
        if (envUrl && rtUrl === envUrl && serviceKey) {
          return {
            url: envUrl,
            key: serviceKey,
            publicAnonKey: anonKey || rtKey,
            hasServiceRole: true,
            isCustomRuntime: false,
          };
        }
        if (rtUrl.startsWith('http') && rtKey.length >= 20) {
          return { url: rtUrl, key: rtKey, publicAnonKey: rtKey, hasServiceRole: false, isCustomRuntime: true };
        }
      }
    }
  } catch {}

  const key = serviceKey || anonKey;
  return { url: envUrl, key, publicAnonKey: anonKey, hasServiceRole: Boolean(serviceKey), isCustomRuntime: false };
}

export function getServerSupabase(): SupabaseClient | null {
  const { url, key } = getServerSupabaseConfig();
  if (!url || !key || !url.startsWith('http')) return null;
  const sig = `${url}::${key}`;
  if (cachedSupabase && cachedSupabaseSig === sig) return cachedSupabase;
  try {
    cachedSupabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedSupabaseSig = sig;
    return cachedSupabase;
  } catch {
    return null;
  }
}

export function getAdminSupabase(): SupabaseClient | null {
  const { url, key, hasServiceRole } = getServerSupabaseConfig();
  if (!hasServiceRole || !url || !key) return null;
  const sig = `${url}::${key}`;
  if (cachedAdminSupabase && cachedAdminSig === sig) return cachedAdminSupabase;
  try {
    cachedAdminSupabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedAdminSig = sig;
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

let storeHydratedFromDisk = false;
let storeLastMtimeMs = 0;
let storeMutationChain: Promise<any> = Promise.resolve();

function runSerializedStoreOp<T>(fn: () => Promise<T>): Promise<T> {
  const next = storeMutationChain.then(fn, fn);
  storeMutationChain = next.then(() => undefined, () => undefined);
  return next;
}

export function readServerStore(): Record<string, any> {
  try {
    const { storeFile } = getStorePaths();
    if (fs.existsSync(storeFile)) {
      const stat = fs.statSync(storeFile);
      if (
        storeHydratedFromDisk &&
        inMemoryFallbackStore &&
        typeof inMemoryFallbackStore === 'object' &&
        stat.mtimeMs === storeLastMtimeMs
      ) {
        return inMemoryFallbackStore;
      }
      const parsed = JSON.parse(fs.readFileSync(storeFile, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        inMemoryFallbackStore = parsed;
        storeHydratedFromDisk = true;
        storeLastMtimeMs = stat.mtimeMs;
        return inMemoryFallbackStore;
      }
    }
  } catch {
    // Fallback cleanly on read-only FS
  }
  storeHydratedFromDisk = true;
  return inMemoryFallbackStore;
}

export function writeServerStore(data: Record<string, any>): void {
  inMemoryFallbackStore = data;
  storeHydratedFromDisk = true;
  try {
    const { dataDir, storeFile } = getStorePaths();
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const tmpFile = `${storeFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpFile, storeFile);
    storeLastMtimeMs = fs.statSync(storeFile).mtimeMs;
  } catch {
    try {
      const { storeFile } = getStorePaths();
      fs.writeFileSync(storeFile, JSON.stringify(data, null, 2), 'utf-8');
      storeLastMtimeMs = fs.statSync(storeFile).mtimeMs;
    } catch {
      // Ignore FS write error on read-only serverless runtime
    }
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

function toNumOrNull(v: any): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function toNumOrDefault(v: any, def: number): number {
  if (v === null || v === undefined || v === '') return def;
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

function toIntOrNull(v: any): number | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'string') {
    const m = v.match(/\d+/);
    if (m) return parseInt(m[0], 10);
  }
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export const STRUCTURED_SQL_TABLES = new Set([
  'outlets',
  'kru',
  'bank_sop',
  'bank_soal',
  'onboarding_batches',
  'penilaian_praktik_onboarding_produk',
  'hasil_ujian_mingguan',
  'penilaian_sikap_kebersihan_kru',
  'penilaian_jobdesk_stasiun',
  'penilaian_tim_stasiun',
  'penugasan_trainer',
  'talent_tracker',
  'attitude_hara',
  'kartu_keluhan',
  'tna',
  'rencana_training',
  'observasi_lapangan',
  'coaching_log',
  'gap_analysis',
  'ojt_monitoring',
  'log_aktivitas',
  'app_users',
]);

export function sanitizeRecordServerSide(table: string, record: any): any {
  if (!record || typeof record !== 'object') return {};
  const nowIso = new Date().toISOString();
  const todayStr = nowIso.split('T')[0];
  const cleanId = String(
    record.id || `rec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`
  );

  if (table === 'outlets') {
    return {
      id: cleanId,
      kode_outlet: String(record.kode_outlet || record.kode || cleanId).trim(),
      nama_outlet: String(record.nama_outlet || record.nama || 'Outlet HARA').trim(),
      alamat: record.alamat || '',
      kepala_outlet: record.kepala_outlet || record.manager || '',
      area_supervisor: record.area_supervisor || record.supervisor || '',
      jumlah_kru: toNumOrDefault(record.jumlah_kru, 0),
      status_operasional: record.status_operasional || 'Aktif',
      status_aktif: record.status_aktif || 'Aktif',
      created_at: record.created_at || nowIso,
      updated_at: nowIso,
      raw_data: record,
    };
  }

  if (table === 'kru') {
    return {
      id: cleanId,
      nama_kru: String(record.nama_kru || record.nama || 'Kru HARA').trim(),
      kode_outlet: record.kode_outlet || record.outletCode || 'Kantor Lempongsari',
      nama_outlet: record.nama_outlet || record.kode_outlet || '',
      divisi: record.divisi || 'Kitchen',
      jabatan: record.jabatan || 'Crew Store',
      posisi: record.posisi || record.jabatan || 'Crew Store',
      status_karyawan: record.status_karyawan || 'Karyawan Baru',
      batch_id: record.batch_id || null,
      shift: record.shift || null,
      station_day1: record.station_day1 || null,
      station_day2: record.station_day2 || null,
      tanggal_masuk: record.tanggal_masuk || null,
      tanggal_bergabung: record.tanggal_bergabung || record.tanggal_masuk || null,
      level_kompetensi: record.level_kompetensi || null,
      catatan: record.catatan || '',
      status_aktif: record.status_aktif || 'Aktif',
      created_at: record.created_at || nowIso,
      updated_at: nowIso,
      raw_data: record,
    };
  }

  if (table === 'bank_sop') {
    return {
      id: cleanId,
      kode_sop: record.kode_sop || record.kode || '',
      judul_sop: record.judul_sop || record.judul || record.nama || '',
      judul: record.judul || record.judul_sop || record.nama || '',
      kategori: record.kategori || record.divisi || 'Kitchen',
      divisi: record.divisi || 'Kitchen',
      station: record.station || '',
      durasi_standar_detik: toNumOrDefault(record.durasi_standar_detik ?? record.stdDetik, 300),
      langkah: record.langkah || record.langkahSOP || record.langkah_langkah || [],
      poin_kritis:
        typeof record.poin_kritis === 'string'
          ? record.poin_kritis
          : Array.isArray(record.parameter_kritis)
          ? record.parameter_kritis.join('; ')
          : '',
      standar_waktu: record.standar_waktu || '',
      alat_bahan: record.alat_bahan || [],
      sumber: record.sumber || 'Standar Mutu HARA HQ',
      status_aktif: record.status_aktif || record.status || 'Aktif',
      created_at: record.created_at || nowIso,
      raw_data: record,
    };
  }

  if (table === 'bank_soal') {
    return {
      id: cleanId,
      nomor_soal: toIntOrNull(record.nomor_soal),
      tipe_form: record.tipe_form || 'Ujian Mingguan',
      minggu: record.minggu ? String(record.minggu) : null,
      divisi: record.divisi || 'Kitchen',
      modul: record.modul || record.topik || '',
      topik: record.topik || record.modul || '',
      pertanyaan: record.pertanyaan || 'Pertanyaan SOP',
      opsi_a: record.opsi_a || '',
      opsi_b: record.opsi_b || '',
      opsi_c: record.opsi_c || '',
      opsi_d: record.opsi_d || '',
      jawaban_benar: record.jawaban_benar || 'A',
      pembahasan_sop: record.pembahasan_sop || '',
      rujukan_sop: record.rujukan_sop || '',
      bobot: toNumOrDefault(record.bobot, 20),
      created_at: record.created_at || nowIso,
    };
  }

  if (table === 'onboarding_batches') {
    return {
      id: cleanId,
      nomor_batch: record.nomor_batch || record.kode || '',
      nama_batch: record.nama_batch || record.nama || 'Batch Onboarding',
      tanggal_mulai: record.tanggal_mulai || record.tanggal || todayStr,
      tanggal_selesai: record.tanggal_selesai || record.tanggal_mulai || todayStr,
      kode_outlet_lokasi: record.kode_outlet_lokasi || record.lokasi_tc || record.kode_outlet || 'Kantor Lempongsari',
      lokasi_tc: record.lokasi_tc || record.kode_outlet_lokasi || 'Training Center Lempongsari',
      status: record.status || 'Berjalan',
      kuota_min: toIntOrNull(record.kuota_min) ?? 11,
      kuota_max: toIntOrNull(record.kuota_max) ?? 17,
      peserta: Array.isArray(record.peserta) ? record.peserta : [],
      lead_trainer: record.lead_trainer || 'Haikal Abi',
      catatan_batch: record.catatan_batch || record.catatan || '',
      catatan: record.catatan || record.catatan_batch || '',
      created_at: record.created_at || nowIso,
      updated_at: nowIso,
      raw_data: record,
    };
  }

  if (table === 'penilaian_praktik_onboarding_produk') {
    const waktuDetik = toNumOrDefault(record.waktu_detik ?? record.durasi_detik ?? record.timerSeconds, 0);
    const targetDetik = toNumOrDefault(record.target_detik ?? record.targetDetik ?? record.standar_durasi_detik, 300);
    const skorProsedur = toNumOrDefault(record.skor_prosedur ?? record.skor_langkah_sop, 0);
    const skorWaktu = toNumOrDefault(record.skor_waktu ?? record.skor_kecepatan, 0);
    const skorKnowledge = toNumOrDefault(record.skor_knowledge, 100);
    const skorAkhir = toNumOrDefault(record.skor_akhir ?? record.total_skor, 0);
    const statusText = record.status_kelulusan || record.status || 'Kompeten';
    return {
      id: cleanId,
      tanggal: record.tanggal || todayStr,
      batch_id: record.batch_id || record.batchId || '',
      batch_name: record.batch_name || record.nama_batch || record.batch || '',
      nama_batch: record.nama_batch || record.batch_name || record.batch || '',
      kru_id: record.kru_id || record.kruId || '',
      nama_kru: record.nama_kru || record.namaKru || record.kru_nama || 'Peserta',
      kru_nama: record.kru_nama || record.nama_kru || record.namaKru || 'Peserta',
      kode_outlet: record.kode_outlet || record.outletCode || 'Kantor Lempongsari',
      nama_outlet: record.nama_outlet || record.outlet_penempatan || record.outlet || '',
      outlet: record.outlet || record.nama_outlet || record.kode_outlet || '',
      outlet_penempatan: record.outlet_penempatan || record.nama_outlet || record.kode_outlet || '',
      lokasi_tc: record.lokasi_tc || '',
      divisi: record.divisi || 'Kitchen',
      produk_id: record.produk_id || record.productId || '',
      produk_nama: record.produk_nama || record.productNama || record.nama_produk || record.produk || 'Produk SOP',
      produk: record.produk || record.produk_nama || record.productNama || 'Produk SOP',
      kode_sop: record.kode_sop || record.kode || '',
      station: record.station || '',
      station_label: record.station_label || record.station || '',
      posisi_stasiun: record.posisi_stasiun || record.station || '',
      day: record.day || 'Day 1',
      hari: toIntOrNull(record.hari ?? record.day),
      waktu_detik: waktuDetik,
      durasi_detik: waktuDetik,
      target_detik: targetDetik,
      standar_durasi_detik: targetDetik,
      status_waktu: record.status_waktu || (waktuDetik > 0 && waktuDetik <= targetDetik ? 'Tepat Waktu' : 'Melebihi Target'),
      suhu_minyak_probe: toNumOrNull(record.suhu_minyak_probe ?? record.suhu_minyak),
      suhu_minyak: toNumOrNull(record.suhu_minyak ?? record.suhu_minyak_probe),
      gramatur_aktual: toNumOrNull(record.gramatur_aktual ?? record.gramaturAktual),
      gramatur_target: toNumOrNull(record.gramatur_target),
      skor_prosedur: skorProsedur,
      skor_langkah_sop: skorProsedur,
      skor_langkah_teknis: skorProsedur,
      skor_ketepatan: toNumOrDefault(record.skor_ketepatan, skorProsedur),
      skor_waktu: skorWaktu,
      skor_kecepatan: skorWaktu,
      skor_knowledge: skorKnowledge,
      skor_kebersihan: toNumOrDefault(record.skor_kebersihan, 0),
      skor_kerjasama: toNumOrDefault(record.skor_kerjasama, 0),
      skor_keaktifan: toNumOrDefault(record.skor_keaktifan, 0),
      subskor_teknis: toNumOrDefault(record.subskor_teknis, skorAkhir),
      subskor_sikap: toNumOrDefault(record.subskor_sikap, 0),
      skor_akhir: skorAkhir,
      total_skor: skorAkhir,
      status_kelulusan: statusText,
      status: statusText,
      gagal_titik_kritis: Boolean(record.gagal_titik_kritis),
      titik_kritis_gagal_detail: Array.isArray(record.titik_kritis_gagal_detail)
        ? record.titik_kritis_gagal_detail
        : [],
      knowledge_questions: record.knowledge_questions || null,
      checklist_langkah: Array.isArray(record.checklist_langkah)
        ? record.checklist_langkah
        : Array.isArray(record.stepChecklist)
        ? record.stepChecklist
        : [],
      penilai_nama: record.penilai_nama || record.trainer_nama || record.nama_trainer || 'Trainer HARA',
      nama_trainer: record.nama_trainer || record.penilai_nama || record.trainer_nama || 'Trainer HARA',
      trainer_nama: record.trainer_nama || record.penilai_nama || record.nama_trainer || 'Trainer HARA',
      catatan: record.catatan || record.catatan_trainer || record.catatanTrainer || '',
      catatan_trainer: record.catatan_trainer || record.catatan || record.catatanTrainer || '',
      catatan_evaluasi: record.catatan_evaluasi || record.catatan || '',
      created_at: record.created_at || nowIso,
      updated_at: nowIso,
      raw_data: record,
    };
  }

  if (table === 'hasil_ujian_mingguan') {
    const skorVal = toNumOrDefault(record.skor ?? record.skor_akhir_komposit, 0);
    return {
      id: cleanId,
      tanggal: record.tanggal || (record.tanggal_ujian ? String(record.tanggal_ujian).split('T')[0] : todayStr),
      nama_kru: record.nama_kru || 'Peserta',
      kru_id: record.kru_id || '',
      kode_outlet: record.kode_outlet || record.nama_outlet || '',
      divisi: record.divisi || 'Kitchen',
      minggu_ke: toIntOrNull(record.minggu_ke) ?? 1,
      tipe_ujian: record.tipe_ujian || 'Ujian Mingguan',
      skor: skorVal,
      skor_akhir_komposit: toNumOrDefault(record.skor_akhir_komposit, skorVal),
      status_kelulusan: record.status_kelulusan || (skorVal >= 75 ? 'Lulus' : 'Remedial'),
      jawaban_detail: record.jawaban_detail || record.detail_jawaban || {},
      topik_salah: Array.isArray(record.topik_salah) ? record.topik_salah : [],
      created_at: record.created_at || nowIso,
      raw_data: record,
    };
  }

  if (table === 'penilaian_sikap_kebersihan_kru') {
    return {
      id: cleanId,
      tanggal: record.tanggal || todayStr,
      kru_id: record.kru_id || record.kruId || '',
      nama_kru: record.nama_kru || record.namaKru || 'Peserta',
      kode_outlet: record.kode_outlet || record.outletCode || '',
      nama_outlet: record.nama_outlet || '',
      batch_id: record.batch_id || record.batchId || '',
      shift: record.shift || 'Shift 1',
      skor_grooming: toNumOrDefault(record.skor_grooming, 90),
      skor_resik: toNumOrDefault(record.skor_resik, 90),
      skor_attitude: toNumOrDefault(record.skor_attitude, 90),
      skor_disiplin: toNumOrDefault(record.skor_disiplin, 90),
      skor_total: toNumOrDefault(record.skor_total, 90),
      status_kelulusan: record.status_kelulusan || 'Sangat Baik',
      checklist_detail: record.checklist_detail || [],
      catatan: record.catatan || '',
      penilai_nama: record.penilai_nama || 'Trainer',
      created_at: record.created_at || nowIso,
      raw_data: record,
    };
  }

  if (table === 'penilaian_jobdesk_stasiun') {
    return {
      id: cleanId,
      tanggal: record.tanggal || todayStr,
      batch_id: record.batch_id || '',
      batch_name: record.batch_name || '',
      kode_outlet: record.kode_outlet || '',
      nama_outlet: record.nama_outlet || '',
      stasiun: record.stasiun || record.station || 'Station 1',
      shift: record.shift || 'Shift 1',
      kru_names: Array.isArray(record.kru_names) ? record.kru_names : [],
      penilai_nama: record.penilai_nama || 'Trainer',
      skor_5s_kebersihan: toNumOrDefault(record.skor_5s_kebersihan, 90),
      detail_5s: record.detail_5s || {},
      skor_kerjasama_komunikasi: toNumOrDefault(record.skor_kerjasama_komunikasi, 90),
      detail_kerjasama: record.detail_kerjasama || {},
      skor_akhir: toNumOrDefault(record.skor_akhir ?? record.skor_total, 90),
      catatan: record.catatan || '',
      created_at: record.created_at || nowIso,
      raw_data: record,
    };
  }

  if (table === 'penilaian_tim_stasiun') {
    return {
      id: cleanId,
      tanggal: record.tanggal || todayStr,
      batch_id: record.batch_id || '',
      batch_name: record.batch_name || '',
      stasiun: record.stasiun || record.station || 'Station 1',
      shift: record.shift || 'Shift 1',
      kru_names: Array.isArray(record.kru_names) ? record.kru_names : [],
      penilai_nama: record.penilai_nama || 'Trainer',
      skor_akhir: toNumOrDefault(record.skor_akhir ?? record.skor_total, 0),
      catatan: record.catatan || '',
      created_at: record.created_at || nowIso,
      updated_at: nowIso,
      raw_data: record,
    };
  }

  if (table === 'penugasan_trainer') {
    return {
      id: cleanId,
      nama_trainer: record.nama_trainer || record.trainer_nama || 'Trainer HARA',
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      tanggal_mulai: record.tanggal_mulai || record.tanggal || todayStr,
      tanggal_selesai: record.tanggal_selesai || record.tanggal_mulai || todayStr,
      fokus_materi: record.fokus_materi || record.fokus_divisi || record.topik || record.tujuan_tugas || 'Penugasan Trainer',
      status: record.status || 'Terjadwal',
      catatan: record.catatan || record.laporan_kegiatan || record.catatan_kepala_outlet || '',
      created_at: record.created_at || nowIso,
      updated_at: nowIso,
      raw_data: record,
    };
  }

  if (table === 'talent_tracker') {
    return {
      id: cleanId,
      nama_kandidat: record.nama_kandidat || record.nama_kru || 'Kandidat HARA',
      divisi: record.divisi || 'Kitchen',
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      target_posisi: record.target_posisi || '',
      tanggung_jawab_uji_coba: record.tanggung_jawab_uji_coba || '',
      progres_terkini: record.progres_terkini || '',
      target_waktu_siap: record.target_waktu_siap || '',
      created_at: record.created_at || nowIso,
      updated_at: nowIso,
      raw_data: record,
    };
  }

  if (table === 'attitude_hara') {
    return {
      id: cleanId,
      tanggal: record.tanggal || todayStr,
      kru_id: record.kru_id || '',
      nama_kru: record.nama_kru || 'Kru HARA',
      kode_outlet: record.kode_outlet || '',
      divisi: record.divisi || 'Kitchen',
      skor_h_higienis: toNumOrDefault(record.skor_h_higienis, 90),
      skor_a_antusias: toNumOrDefault(record.skor_a_antusias, 90),
      skor_r_resik: toNumOrDefault(record.skor_r_resik, 90),
      skor_a_amanah: toNumOrDefault(record.skor_a_amanah, 90),
      skor_rata_rata: toNumOrDefault(record.skor_rata_rata, 90),
      checklist_items: record.checklist_items || {},
      catatan_perilaku: record.catatan_perilaku || '',
      created_at: record.created_at || nowIso,
    };
  }

  if (table === 'kartu_keluhan') {
    return {
      id: cleanId,
      tanggal_shift: record.tanggal_shift || record.tanggal || todayStr,
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      divisi: record.divisi || record.divisi_terkait || 'Kitchen',
      tipe: record.tipe || record.sumber_keluhan || 'Internal',
      jenis_keluhan: record.jenis_keluhan || record.keluhan || '',
      deskripsi_keluhan: record.deskripsi_keluhan || record.keluhan || '',
      nama_kru_terkait: record.nama_kru_terkait || record.pelapor || '',
      faktor_penyebab: record.faktor_penyebab || record.akar_masalah || '',
      tindakan_diambil: record.tindakan_diambil || record.tindakan_perbaikan || '',
      tindak_lanjut_training: record.tindak_lanjut_training || '',
      status: record.status || 'Dalam kajian',
      created_at: record.created_at || nowIso,
    };
  }

  if (table === 'tna') {
    return {
      id: cleanId,
      tanggal: record.tanggal || todayStr,
      kode_outlet: record.kode_outlet || '',
      divisi: record.divisi || 'Kitchen',
      sumber_temuan: record.sumber_temuan || '',
      deskripsi_gap: record.deskripsi_gap || '',
      jenis_gap: record.jenis_gap || '',
      prioritas: record.prioritas || 'Sedang',
      rencana_tindak_lanjut: record.rencana_tindak_lanjut || '',
      status: record.status || 'Belum',
      created_at: record.created_at || nowIso,
    };
  }

  if (table === 'rencana_training') {
    return {
      id: cleanId,
      tanggal_pelaksanaan: record.tanggal_pelaksanaan || todayStr,
      kode_outlet: record.kode_outlet || '',
      topik: record.topik || 'Pelatihan SOP',
      tujuan_pembelajaran: record.tujuan_pembelajaran || '',
      peserta: record.peserta || '',
      metode: record.metode || '',
      durasi: record.durasi || '',
      alat_bantu: record.alat_bantu || '',
      fasilitator: record.fasilitator || '',
      status: record.status || 'Direncanakan',
      created_at: record.created_at || nowIso,
    };
  }

  if (table === 'observasi_lapangan') {
    return {
      id: cleanId,
      tanggal_shift: record.tanggal_shift || record.tanggal || todayStr,
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      nama_kru: record.nama_kru || 'Kru HARA',
      jabatan_kru: record.jabatan_kru || '',
      divisi: record.divisi || 'Kitchen',
      standar_sop_diamati: record.standar_sop_diamati || '',
      evaluasi_teknis_sop: record.evaluasi_teknis_sop || '',
      evaluasi_attitude_disiplin: record.evaluasi_attitude_disiplin || '',
      hasil: record.hasil || '',
      rekomendasi_tindak_lanjut: record.rekomendasi_tindak_lanjut || record.rencana_follow_up || '',
      auditor: record.auditor || '',
      catatan_detail: record.catatan_detail || '',
      created_at: record.created_at || nowIso,
    };
  }

  if (table === 'coaching_log') {
    return {
      id: cleanId,
      tanggal: record.tanggal || todayStr,
      kode_outlet: record.kode_outlet || '',
      nama_kru: record.nama_kru || '',
      goal: record.goal || '',
      reality: record.reality || '',
      options: record.options || '',
      will: record.will || '',
      hasil_follow_up: record.hasil_follow_up || '',
      created_at: record.created_at || nowIso,
    };
  }

  if (table === 'gap_analysis') {
    return {
      id: cleanId,
      nama_kru: record.nama_kru || '',
      divisi: record.divisi || 'Kitchen',
      kode_outlet: record.kode_outlet || '',
      kompetensi_dinilai: record.kompetensi_dinilai || '',
      skor_standar: toNumOrDefault(record.skor_standar, 80),
      skor_aktual: toNumOrDefault(record.skor_aktual, 0),
      gap_score: toNumOrDefault(record.gap_score, 0),
      rekomendasi: record.rekomendasi || '',
      created_at: record.created_at || nowIso,
    };
  }

  if (table === 'ojt_monitoring') {
    return {
      id: cleanId,
      kru_id: record.kru_id || '',
      nama_kru: record.nama_kru || '',
      kode_outlet: record.kode_outlet || '',
      batch_id: record.batch_id || '',
      data: record.data && typeof record.data === 'object' ? record.data : record,
      status: record.status || 'Berjalan',
      created_at: record.created_at || nowIso,
      updated_at: nowIso,
    };
  }

  if (table === 'log_aktivitas') {
    return {
      id: cleanId,
      user_nama: record.user_nama || 'Sistem',
      aksi: record.aksi || record.tipe || record.tipe_aksi || 'AKSI',
      tabel: record.tabel || record.modul || 'Sistem',
      detail: record.detail || record.deskripsi || '',
      created_at: record.created_at || record.timestamp || nowIso,
    };
  }

  if (table === 'app_users') {
    const out: Record<string, any> = {
      id: cleanId,
      nama: record.nama || 'Pengguna HARA',
      email: String(record.email || '').toLowerCase().trim(),
      username: record.username || (record.email ? String(record.email).split('@')[0] : cleanId),
      role: record.role || 'Trainer',
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      status_aktif: record.status_aktif !== false && record.status_aktif !== 'Nonaktif' ? 'Aktif' : 'Nonaktif',
      created_at: record.created_at || nowIso,
      updated_at: nowIso,
    };
    const pw = String(record.password_hash || record.password || '').trim();
    if (pw) out.password_hash = pw;
    if (Array.isArray(record.outlet_akses)) out.outlet_akses = record.outlet_akses;
    if (Array.isArray(record.divisi_akses)) out.divisi_akses = record.divisi_akses;
    return out;
  }

  return { id: cleanId, ...record };
}

export function stripUserSecrets(u: any) {
  if (!u || typeof u !== 'object') return u;
  const { password_hash: _ph, password: _pw, pin_akses: _pin, raw_data: rawData, ...rest } = u;
  const safeRaw =
    rawData && typeof rawData === 'object'
      ? Object.fromEntries(
          Object.entries(rawData).filter(
            ([k]) => !k.toLowerCase().includes('password') && !k.toLowerCase().includes('secret')
          )
        )
      : undefined;
  return safeRaw ? { ...rest, raw_data: safeRaw } : rest;
}

export async function upsertStructuredRows(
  supabase: SupabaseClient,
  table: string,
  records: any[]
): Promise<{ ok: boolean; count: number; error?: string }> {
  if (!STRUCTURED_SQL_TABLES.has(table) || !Array.isArray(records) || records.length === 0) {
    return { ok: true, count: 0 };
  }
  const sanitizedList = records
    .filter((r) => r && typeof r === 'object')
    .map((r) => sanitizeRecordServerSide(table, r));

  if (sanitizedList.length === 0) return { ok: true, count: 0 };

  let working = sanitizedList;
  for (let attempt = 0; attempt < 10; attempt++) {
    const { error } = await supabase.from(table).upsert(working, { onConflict: 'id' });
    if (!error) {
      return { ok: true, count: working.length };
    }
    // Graceful skip if structured table has not been provisioned in Supabase yet (data remains safe in app_store)
    if (error.code === 'PGRST205' || error.code === '42P01') {
      return { ok: false, count: 0, error: error.message };
    }
    // Auto-strip unknown column on PostgREST PGRST204 and retry cleanly
    const colMatch = error.message?.match(/Could not find the '([^']+)' column/);
    if (error.code === 'PGRST204' && colMatch?.[1]) {
      const badCol = colMatch[1];
      working = working.map((row) => {
        const copy = { ...row };
        delete copy[badCol];
        return copy;
      });
      continue;
    }
    console.warn(`[Backend SQL Upsert Notice] table=${table}:`, error.code, error.message);
    return { ok: false, count: 0, error: error.message };
  }
  return { ok: false, count: 0, error: 'Retry limit reached' };
}

export const ALL_MANAGED_TABLES = [
  'app_users',
  'settings',
  'exam_config',
  'outlets',
  'kru',
  'bank_sop',
  'bank_sop_products',
  'bank_soal',
  'onboarding_batches',
  'onboarding_progress',
  'penilaian_praktik_onboarding_produk',
  'penilaian_onboarding_tc',
  'penilaian_sikap_kebersihan_kru',
  'penilaian_jobdesk_stasiun',
  'penilaian_tim_stasiun',
  'penilaian_teori',
  'penilaian_praktik',
  'penilaian_lisan',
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
  'retraining_records',
  'jadwal_kunjungan',
  'rapid_audits',
  'trainee_outlet',
  'uji_lisan_v2',
  'praktik_ojt_v2',
  'laporan_trainer',
  'official_audits',
  'official_rapor_kru',
  'trainer_financial_reports',
  'log_aktivitas',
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
  nama_perusahaan: 'Hara TROS — HARA Chicken',
  lead_trainer: 'Haikal Abi',
  jabatan_lead_trainer: 'Trainer Operasional Cabang',
  nik_trainer: 'HC-TRN-2024-001',
  alamat_kantor: 'Kantor Lempongsari, Sleman, Yogyakarta',
  telepon_kantor: '+62 812-3456-7890',
  bobot_teori: 20,
  bobot_praktik: 50,
  bobot_lisan: 30,
  passing_grade_lulus: 70,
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
      // public.app_users is the single authoritative source of truth for user accounts.
      // Strip password_hash before mirroring to app_store['app_users'] & local store.
      store.app_users = liveUsers.map((u: any) => stripUserSecrets(u));
      changed = true;
    }

    // Mirror sanitized user list & settings to app_store (never write plaintext passwords to app_store)
    try {
      await supabase.from('app_store').upsert(
        [
          { key: 'app_users', value: (store.app_users || []).map((u: any) => stripUserSecrets(u)), updated_at: new Date().toISOString() },
          { key: 'settings', value: store.settings, updated_at: new Date().toISOString() },
        ],
        { onConflict: 'key' }
      );
    } catch {}

    // 3. Ensure live public.app_users accounts exist & are email-confirmed in Supabase Auth
    const adminSupabase = getAdminSupabase();
    if (adminSupabase && Array.isArray(liveUsers) && liveUsers.length > 0) {
      try {
        const { data: listData } = await adminSupabase.auth.admin.listUsers({ perPage: 200 });
        const authByEmail = new Map<string, any>();
        (listData?.users || []).forEach((au: any) => {
          if (au.email) authByEmail.set(String(au.email).toLowerCase(), au);
        });
        for (const u of liveUsers) {
          const em = String(u.email || '').trim().toLowerCase();
          if (!em) continue;
          const existingAuth = authByEmail.get(em);
          const dbPass = String(u.password_hash || '').trim();
          if (!existingAuth && dbPass.length >= 6) {
            await adminSupabase.auth.admin
              .createUser({
                email: em,
                password: dbPass,
                email_confirm: true,
                user_metadata: {
                  nama: u.nama,
                  role: u.role,
                  kode_outlet: u.kode_outlet || 'Kantor Lempongsari',
                },
              })
              .catch(() => {});
          } else if (existingAuth && !existingAuth.email_confirmed_at) {
            // Confirm unconfirmed accounts without clobbering any password change
            await adminSupabase.auth.admin
              .updateUserById(existingAuth.id, { email_confirm: true })
              .catch(() => {});
          }
        }
      } catch {}
    }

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

const INTERNAL_AUTH_STORE_KEYS = new Set([
  'app_users_credentials',
  'app_users_deleted_ids',
]);

function isRlsError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '42501' ||
    msg.includes('row-level security') ||
    msg.includes('row level security') ||
    msg.includes('permission denied') ||
    msg.includes('violates row-level')
  );
}

// Password hashing and verification helpers are imported from ./security.ts

interface CloudCredentialRecord {
  id: string;
  email: string;
  hash: string;
  updated_at: string;
  base_table_pass_sig: string;
}

interface CloudDeletedRecord {
  id: string;
  deleted_at: string;
}

async function readAppStoreKey<T>(supabase: SupabaseClient, key: string, fallback: T): Promise<T> {
  try {
    const { data, error } = await supabase
      .from('app_store')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    if (!error && data && data.value !== undefined && data.value !== null) {
      return data.value as T;
    }
  } catch {}
  return fallback;
}

async function writeAppStoreKey(supabase: SupabaseClient, key: string, value: any): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('app_store')
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    return !error;
  } catch {
    return false;
  }
}

function normalizeUserStatus(val: any): 'Aktif' | 'Nonaktif' {
  if (val === false || String(val || '').toLowerCase() === 'nonaktif') return 'Nonaktif';
  return 'Aktif';
}

function matchUserIdentifier(u: any, cleanId: string): boolean {
  if (!u || !cleanId) return false;
  const em = String(u.email || '').trim().toLowerCase();
  const emPrefix = em.includes('@') ? em.split('@')[0] : em;
  const un = String(u.username || '').trim().toLowerCase();
  const nm = String(u.nama || '').trim().toLowerCase();
  const id = String(u.id || '').trim().toLowerCase();
  const cleanIdPrefix = cleanId.endsWith('@harachicken.com') ? cleanId.split('@')[0] : '';
  return (
    em === cleanId ||
    emPrefix === cleanId ||
    un === cleanId ||
    nm === cleanId ||
    id === `usr-${cleanId}` ||
    id === cleanId ||
    Boolean(
      cleanIdPrefix &&
        (em === cleanIdPrefix ||
          emPrefix === cleanIdPrefix ||
          un === cleanIdPrefix ||
          id === cleanIdPrefix ||
          id === `usr-${cleanIdPrefix}`)
    )
  );
}

/**
 * Loads the authoritative merged user directory combining:
 * 1) Live public.app_users rows (authoritative source of truth for direct Supabase Table Editor edits)
 * 2) app_store['app_users'] profiles (only for accounts not already present in live public.app_users)
 * 3) app_store['app_users_credentials'] (salted scrypt/pbkdf2 hashes for web password changes)
 * 4) app_store['app_users_deleted_ids'] (tombstones for deleted accounts)
 */
async function loadMergedCloudAccounts(supabase: SupabaseClient): Promise<{
  users: any[];
  tableMap: Map<string, any>;
  tableByEmail: Map<string, any>;
  credMap: Map<string, CloudCredentialRecord>;
  deletedMap: Map<string, string>;
  tableReadable: boolean;
}> {
  const tableMap = new Map<string, any>();
  const tableByEmail = new Map<string, any>();
  let tableReadable = false;

  try {
    const { data, error } = await supabase.from('app_users').select('*').order('created_at', { ascending: true });
    if (!error && Array.isArray(data)) {
      tableReadable = true;
      data.forEach((row: any) => {
        if (row?.id) {
          const cleanId = String(row.id);
          tableMap.set(cleanId, row);
          const cleanEmail = String(row.email || '').trim().toLowerCase();
          if (cleanEmail) tableByEmail.set(cleanEmail, row);
        }
      });
    }
  } catch {}

  const [storeUsersRaw, syncUsersRaw, credsRaw, deletedRaw] = await Promise.all([
    readAppStoreKey<any[]>(supabase, 'app_users', []),
    readAppStoreKey<any[]>(supabase, 'sync_app_users', []),
    readAppStoreKey<CloudCredentialRecord[]>(supabase, 'app_users_credentials', []),
    readAppStoreKey<CloudDeletedRecord[]>(supabase, 'app_users_deleted_ids', []),
  ]);

  const credMap = new Map<string, CloudCredentialRecord>();
  if (Array.isArray(credsRaw)) {
    credsRaw.forEach((c) => {
      if (c && c.id && c.hash) credMap.set(String(c.id), c);
    });
  }

  const deletedMap = new Map<string, string>();
  if (Array.isArray(deletedRaw)) {
    deletedRaw.forEach((d) => {
      if (d && d.id) deletedMap.set(String(d.id), d.deleted_at || '1970-01-01T00:00:00.000Z');
    });
  }

  // Merge profiles cleanly: live public.app_users ALWAYS takes priority over app_store snapshots
  const mergedById = new Map<string, any>();
  const seenEmails = new Set<string>();

  tableMap.forEach((row, id) => {
    const cleanEmail = String(row.email || '').trim().toLowerCase();
    if (cleanEmail) seenEmails.add(cleanEmail);
    mergedById.set(id, {
      ...stripUserSecrets(row),
      id,
      email: cleanEmail || id,
      username: row.username || (cleanEmail ? cleanEmail.split('@')[0] : id),
      kode_outlet: row.kode_outlet || 'Kantor Lempongsari',
      status_aktif: normalizeUserStatus(row.status_aktif),
      created_at: row.created_at || new Date().toISOString(),
      updated_at: row.updated_at || row.created_at || '1970-01-01T00:00:00.000Z',
    });
  });

  const storeCandidates = [
    ...(Array.isArray(syncUsersRaw) ? syncUsersRaw : []),
    ...(Array.isArray(storeUsersRaw) ? storeUsersRaw : []),
  ];

  for (const sRow of storeCandidates) {
    if (!sRow || !sRow.id || !sRow.email) continue;
    const id = String(sRow.id);
    const cleanEmail = String(sRow.email).trim().toLowerCase();
    // Skip stale app_store duplicate if live public.app_users already owns this email under another ID
    if (tableReadable && cleanEmail && seenEmails.has(cleanEmail) && !tableMap.has(id)) {
      continue;
    }
    const prev = mergedById.get(id);
    const sTs = new Date(sRow.updated_at || sRow.created_at || 0).getTime();
    const pTs = prev ? new Date(prev.updated_at || prev.created_at || 0).getTime() : -1;

    if (!prev || (!tableMap.has(id) && sTs > pTs)) {
      if (cleanEmail) seenEmails.add(cleanEmail);
      mergedById.set(id, {
        ...(prev || {}),
        ...stripUserSecrets(sRow),
        id,
        email: cleanEmail,
        username: sRow.username || prev?.username || cleanEmail.split('@')[0],
        kode_outlet: sRow.kode_outlet || prev?.kode_outlet || 'Kantor Lempongsari',
        status_aktif: normalizeUserStatus(sRow.status_aktif),
        created_at: sRow.created_at || prev?.created_at || new Date().toISOString(),
        updated_at: sRow.updated_at || sRow.created_at || new Date().toISOString(),
      });
    }
  }

  // Exclude deleted accounts unless recreated later
  const finalUsers: any[] = [];
  mergedById.forEach((userObj, id) => {
    const delAt = deletedMap.get(id);
    if (delAt && !tableMap.has(id)) {
      const delTs = new Date(delAt).getTime();
      const updTs = new Date(userObj.updated_at || userObj.created_at || 0).getTime();
      if (delTs >= updTs) return;
    }
    finalUsers.push(userObj);
  });

  // Sort deterministically by created_at ascending
  finalUsers.sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));

  return { users: finalUsers, tableMap, tableByEmail, credMap, deletedMap, tableReadable };
}

/**
 * Resolves the active password verification source for a user:
 * - Always checks live public.app_users.password_hash (by ID or email) so direct edits in Supabase Table Editor work immediately.
 * - Also supports salted web credentials in app_store['app_users_credentials'].
 */
function resolveActivePasswordForUser(
  userId: string,
  tableMap: Map<string, any>,
  credMap: Map<string, CloudCredentialRecord>,
  userEmail?: string,
  tableByEmail?: Map<string, any>
): { mode: 'cred_hash' | 'table_pass' | 'none'; secret: string; liveTablePass: string } {
  const cleanEmail = String(userEmail || '').trim().toLowerCase();
  const tableRow = tableMap.get(userId) || (cleanEmail && tableByEmail ? tableByEmail.get(cleanEmail) : undefined);
  const liveTablePass = String(tableRow?.password_hash ?? tableRow?.password ?? '').trim();
  const cred = credMap.get(userId);

  if (cred && cred.hash) {
    if (liveTablePass) {
      const liveSig = sha256Hex(liveTablePass);
      // Detect direct manual edit in Supabase Table Editor!
      if (cred.base_table_pass_sig && liveSig !== cred.base_table_pass_sig) {
        return { mode: 'table_pass', secret: liveTablePass, liveTablePass };
      }
    }
    return { mode: 'cred_hash', secret: cred.hash, liveTablePass };
  }

  if (liveTablePass) {
    return { mode: 'table_pass', secret: liveTablePass, liveTablePass };
  }

  return { mode: 'none', secret: '', liveTablePass: '' };
}

async function verifyPasswordWithSupabaseAuth(
  email: string,
  password: string
): Promise<{ ok: boolean; authUpdatedAt: string | null }> {
  const { url } = getServerSupabaseConfig();
  const anonKey = (process.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY).trim();
  if (!url || !anonKey || !email || !password) return { ok: false, authUpdatedAt: null };
  try {
    const tempClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await tempClient.auth.signInWithPassword({ email, password });
    return {
      ok: Boolean(!error && data?.user),
      authUpdatedAt: data?.user?.updated_at || null,
    };
  } catch {
    return { ok: false, authUpdatedAt: null };
  }
}

async function resolveEmailAndProfileWithoutServiceRole(
  supabase: SupabaseClient | null,
  cleanId: string
): Promise<{ email: string; profile: any | null }> {
  if (supabase) {
    try {
      const { data: row } = await supabase
        .from('app_store')
        .select('value')
        .eq('key', 'app_users')
        .maybeSingle();
      if (Array.isArray(row?.value)) {
        const hit = row.value.find((u: any) => matchUserIdentifier(u, cleanId));
        if (hit?.email) {
          return { email: String(hit.email).trim().toLowerCase(), profile: stripUserSecrets(hit) };
        }
      }
    } catch {}
  }

  const store = readServerStore();
  const localHit = (Array.isArray(store.app_users) ? store.app_users : []).find((u: any) =>
    matchUserIdentifier(u, cleanId)
  );
  if (localHit?.email) {
    return { email: String(localHit.email).trim().toLowerCase(), profile: stripUserSecrets(localHit) };
  }

  const masterHit = MASTER_STAFF_REGISTRY.find((u) => matchUserIdentifier(u, cleanId));
  if (masterHit) {
    return { email: masterHit.email.toLowerCase(), profile: stripUserSecrets(masterHit) };
  }

  if (cleanId.includes('@')) {
    return { email: cleanId, profile: null };
  }
  return { email: `${cleanId}@harachicken.com`, profile: null };
}

export async function handleAuthLogin(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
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
    const nowIso = new Date().toISOString();
    const supabase = getServerSupabase();
    const adminSupabase = getAdminSupabase();

    if (supabase) {
      const merged = await loadMergedCloudAccounts(supabase);
      const userFound = merged.users.find((u) => matchUserIdentifier(u, cleanId)) || null;

      if (merged.users.length > 0) {
        if (!userFound) {
          return sendJson(res, 401, {
            success: false,
            message: 'Akun dengan email/username tersebut tidak terdaftar atau sudah dihapus.',
          });
        }

        if (normalizeUserStatus(userFound.status_aktif) === 'Nonaktif') {
          return sendJson(res, 403, {
            success: false,
            message: 'Akun ini berstatus Nonaktif. Hubungi Administrator HQ.',
          });
        }

        const resolved = resolveActivePasswordForUser(
          userFound.id,
          merged.tableMap,
          merged.credMap,
          userFound.email,
          merged.tableByEmail
        );
        let authenticated = false;

        if (resolved.mode === 'cred_hash' || resolved.mode === 'table_pass') {
          authenticated = verifyPasswordAgainstStored(inputPass, resolved.secret);
        }
        if (!authenticated && resolved.liveTablePass && resolved.liveTablePass !== resolved.secret) {
          authenticated = verifyPasswordAgainstStored(inputPass, resolved.liveTablePass);
        }
        if (!authenticated && userFound.email && String(userFound.email).includes('@')) {
          const check = await verifyPasswordWithSupabaseAuth(String(userFound.email).toLowerCase(), inputPass);
          authenticated = check.ok;
        }

        if (!authenticated) {
          return sendJson(res, 401, {
            success: false,
            message: 'Kata sandi tidak sesuai dengan data akun Supabase.',
          });
        }

        // Silently sync Supabase Auth if Service Role Key is configured and user has a valid email address
        if (adminSupabase && userFound.email && String(userFound.email).includes('@') && inputPass.length >= 6) {
          try {
            const { data: listData } = await adminSupabase.auth.admin.listUsers({ perPage: 200 });
            const authUser =
              listData?.users?.find(
                (au: any) => String(au.email || '').toLowerCase() === String(userFound.email).toLowerCase()
              ) || null;
            if (!authUser) {
              await adminSupabase.auth.admin.createUser({
                email: String(userFound.email).toLowerCase(),
                password: inputPass,
                email_confirm: true,
                user_metadata: {
                  nama: userFound.nama,
                  role: userFound.role,
                  kode_outlet: userFound.kode_outlet || 'Kantor Lempongsari',
                },
              });
            } else {
              await adminSupabase.auth.admin.updateUserById(authUser.id, {
                password: inputPass,
                email_confirm: true,
              });
            }
          } catch {}
        }

        try {
          await supabase.from('log_aktivitas').insert({
            id: 'log-' + Date.now(),
            user_nama: userFound.nama,
            aksi: 'LOGIN',
            tabel: 'app_users',
            detail: `Pengguna ${userFound.nama} (${userFound.role}) berhasil login.`,
            created_at: nowIso,
          });
        } catch {}

        const assignedOutlets: string[] = Array.isArray(userFound.assigned_outlet_ids)
          ? userFound.assigned_outlet_ids.map((x: any) => String(x).trim()).filter(Boolean)
          : Array.isArray(userFound.outlet_akses)
          ? userFound.outlet_akses.map((x: any) => String(x).trim()).filter(Boolean)
          : [];

        const safeUser = {
          id: userFound.id,
          nama: userFound.nama,
          email: userFound.email,
          username: userFound.username || (userFound.email ? String(userFound.email).split('@')[0] : ''),
          role: userFound.role,
          kode_outlet: userFound.kode_outlet || 'Kantor Lempongsari',
          assigned_outlet_ids: assignedOutlets,
          status_aktif: 'Aktif',
          created_at: userFound.created_at || nowIso,
        };

        const token = signSessionToken({
          id: safeUser.id,
          nama: safeUser.nama,
          email: safeUser.email,
          role: safeUser.role,
          kode_outlet: safeUser.kode_outlet,
          assigned_outlet_ids: assignedOutlets,
        });
        res.setHeader?.(
          'Set-Cookie',
          buildSessionCookieHeader(req, token, 60 * 60 * 24 * 7)
        );

        return sendJson(res, 200, {
          success: true,
          message: 'Login berhasil.',
          user: safeUser,
          token,
        });
      }
    }

    // Fallback: verify strictly via Supabase Auth when neither table nor app_store has users yet
    const { url: cfgUrl } = getServerSupabaseConfig();
    if (cfgUrl && cfgUrl.startsWith('http')) {
      const { email: resolvedEmail, profile } = await resolveEmailAndProfileWithoutServiceRole(supabase, cleanId);
      const authClient = createClient(
        cfgUrl,
        (process.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY).trim(),
        { auth: { persistSession: false, autoRefreshToken: false } }
      );
      const { data: authData, error: authErr } = await authClient.auth.signInWithPassword({
        email: resolvedEmail,
        password: inputPass,
      });

      if (!authErr && authData?.user) {
        const meta = authData.user.user_metadata || {};
        const safeUser = {
          id: profile?.id || `usr-${authData.user.id.slice(0, 8)}`,
          nama: profile?.nama || meta.nama || resolvedEmail.split('@')[0],
          email: resolvedEmail,
          role: profile?.role || meta.role || 'Trainer',
          kode_outlet: profile?.kode_outlet || meta.kode_outlet || 'Kantor Lempongsari',
          status_aktif: 'Aktif',
          created_at: profile?.created_at || authData.user.created_at || nowIso,
        };
        const token = signSessionToken({
          id: safeUser.id,
          nama: safeUser.nama,
          email: safeUser.email,
          role: safeUser.role,
          kode_outlet: safeUser.kode_outlet,
        });
        res.setHeader?.(
          'Set-Cookie',
          buildSessionCookieHeader(req, token, 60 * 60 * 24 * 7)
        );
        return sendJson(res, 200, {
          success: true,
          message: 'Login berhasil via Supabase Auth.',
          user: safeUser,
          token,
        });
      }

      return sendJson(res, 401, {
        success: false,
        message: 'Email/username atau kata sandi tidak sesuai dengan Supabase.',
      });
    }

    return sendJson(res, 503, {
      success: false,
      message: 'Konfigurasi Supabase belum tersedia di server.',
    });
  } catch (err: any) {
    return sendJson(res, 500, {
      success: false,
      message: err?.message || 'Gagal autentikasi via server.',
    });
  }
}

export async function handleAuthMe(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireAuth(req, res);
  if (!session) return;
  return sendJson(res, 200, {
    success: true,
    user: {
      id: session.id,
      nama: session.nama,
      email: session.email,
      role: session.role,
      kode_outlet: session.kode_outlet,
      assigned_outlet_ids: Array.isArray(session.assigned_outlet_ids) ? session.assigned_outlet_ids : [],
      status_aktif: 'Aktif',
    },
  });
}

export async function handleAuthLogout(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader?.('Set-Cookie', buildSessionCookieHeader(req, '', 0));
  return sendJson(res, 200, { success: true, message: 'Sesi berhasil diakhiri.' });
}

export async function handleAuthChangePassword(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireAuth(req, res);
  if (!session) return;
  try {
    const body = await parseRequestBody(req);
    const { identifier, oldPass, newPass } = body || {};
    if (!identifier || !oldPass || !newPass) {
      return sendJson(res, 400, { success: false, message: 'Semua kolom wajib diisi.' });
    }

    const cleanId = String(identifier).trim().toLowerCase();
    const isSelf =
      session.id.toLowerCase() === cleanId ||
      session.email.toLowerCase() === cleanId ||
      session.email.split('@')[0].toLowerCase() === cleanId;
    if (session.role !== 'Admin' && !isSelf) {
      return sendSecurityError(res, 403, 'Anda hanya dapat mengubah kata sandi akun Anda sendiri.');
    }

    const cleanOld = String(oldPass).trim();
    const cleanNew = String(newPass).trim();

    if (cleanNew.length < 6) {
      return sendJson(res, 400, { success: false, message: 'Kata sandi baru minimal 6 karakter.' });
    }

    const supabase = getServerSupabase();
    const adminSupabase = getAdminSupabase();
    if (!supabase) {
      return sendJson(res, 503, {
        success: false,
        message: 'Database Supabase belum terhubung untuk mengubah kata sandi.',
      });
    }

    const merged = await loadMergedCloudAccounts(supabase);
    const userFound = merged.users.find((u) => matchUserIdentifier(u, cleanId)) || null;
    if (!userFound) {
      return sendJson(res, 404, { success: false, message: 'Akun pengguna tidak ditemukan di Supabase.' });
    }

    const resolved = resolveActivePasswordForUser(
      userFound.id,
      merged.tableMap,
      merged.credMap,
      userFound.email,
      merged.tableByEmail
    );
    let oldVerified = false;
    if (resolved.mode === 'cred_hash' || resolved.mode === 'table_pass') {
      oldVerified = verifyPasswordAgainstStored(cleanOld, resolved.secret);
    }
    if (!oldVerified && userFound.email && String(userFound.email).includes('@')) {
      const check = await verifyPasswordWithSupabaseAuth(String(userFound.email).toLowerCase(), cleanOld);
      oldVerified = check.ok;
    }

    if (!oldVerified) {
      return sendJson(res, 401, { success: false, message: 'Kata sandi saat ini tidak cocok.' });
    }

    const nowIso = new Date().toISOString();

    // 1. Sync Supabase Auth if Service Role Key is available
    if (adminSupabase && userFound.email) {
      try {
        const { data: listData } = await adminSupabase.auth.admin.listUsers({ perPage: 200 });
        const existingAuth = listData?.users?.find(
          (au: any) => String(au.email || '').toLowerCase() === String(userFound.email).toLowerCase()
        );
        if (existingAuth) {
          await adminSupabase.auth.admin.updateUserById(existingAuth.id, {
            password: cleanNew,
            email_confirm: true,
          });
        } else {
          await adminSupabase.auth.admin.createUser({
            email: String(userFound.email).toLowerCase(),
            password: cleanNew,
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

    // 2. Attempt direct update to public.app_users with salted scrypt hash (never plaintext)
    const hashedNewPass = hashPasswordScrypt(cleanNew);
    let tableUpdated = false;
    let tableErr: any = null;
    try {
      const { error } = await supabase
        .from('app_users')
        .update({ password_hash: hashedNewPass, updated_at: nowIso })
        .eq('id', userFound.id);
      if (!error) {
        tableUpdated = true;
      } else {
        tableErr = error;
      }
    } catch (e) {
      tableErr = e;
    }

    // 3. Always persist salted scrypt credential into cloud app_store so password change works even if public.app_users has RLS enabled!
    const nextCreds = Array.from(merged.credMap.values()).filter((c) => c.id !== userFound.id);
    nextCreds.push({
      id: userFound.id,
      email: String(userFound.email || '').toLowerCase(),
      hash: hashedNewPass,
      updated_at: nowIso,
      base_table_pass_sig: sha256Hex(tableUpdated ? hashedNewPass : resolved.liveTablePass),
    });

    const credSaved = await writeAppStoreKey(supabase, 'app_users_credentials', nextCreds);
    if (!tableUpdated && !credSaved) {
      return sendJson(res, 500, {
        success: false,
        message: `Gagal menyimpan kata sandi ke Supabase: ${tableErr?.message || 'Koneksi cloud gagal'}`,
      });
    }

    // Refresh sanitized profiles mirror
    const updatedUsers = merged.users.map((u) =>
      u.id === userFound.id ? { ...stripUserSecrets(u), updated_at: nowIso } : stripUserSecrets(u)
    );
    await writeAppStoreKey(supabase, 'app_users', updatedUsers);
    await writeAppStoreKey(supabase, 'sync_app_users', updatedUsers);

    try {
      await supabase.from('log_aktivitas').insert({
        id: 'log-' + Date.now(),
        user_nama: userFound.nama,
        aksi: 'UBAH_PASSWORD',
        tabel: 'app_users',
        detail: `Kata sandi akun ${userFound.nama} berhasil diperbarui & disinkronkan ke semua perangkat.`,
        created_at: nowIso,
      });
    } catch {}

    return sendJson(res, 200, {
      success: true,
      rlsFallbackUsed: !tableUpdated && isRlsError(tableErr),
      message: 'Kata sandi berhasil diperbarui dan langsung aktif di semua perangkat!',
    });
  } catch (err: any) {
    return sendJson(res, 500, {
      success: false,
      message: err?.message || 'Gagal mengubah kata sandi.',
    });
  }
}

const ALLOWED_USER_ROLES = new Set([
  'Admin',
  'Onboarding',
  'Trainer',
  'RnD',
  'Area Supervisor',
  'Kepala Outlet',
  'SPV Rekrutmen',
]);

async function persistSanitizedUsersToStore(supabase: SupabaseClient, safeUsers: any[]) {
  const nowIso = new Date().toISOString();
  const cleanList = safeUsers.map((u) => stripUserSecrets(u));
  try {
    await supabase.from('app_store').upsert(
      { key: 'app_users', value: cleanList, updated_at: nowIso },
      { onConflict: 'key' }
    );
  } catch {}
  const store = readServerStore();
  store.app_users = cleanList;
  writeServerStore(store);
  bumpStoreRevision('app_users');
  return cleanList;
}

export async function handleAuthUsersGet(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireRole(req, res, STAFF_ROLES);
  if (!session) return;
  try {
    const supabase = getServerSupabase();
    if (supabase) {
      const merged = await loadMergedCloudAccounts(supabase);
      if (merged.users.length > 0) {
        const safeUsers = merged.users.map((u) => stripUserSecrets(u));
        const store = readServerStore();
        store.app_users = safeUsers;
        writeServerStore(store);
        return sendJson(res, 200, { success: true, users: safeUsers, source: 'supabase_table' });
      }
    }
    const store = readServerStore();
    const fallbackUsers = (Array.isArray(store.app_users) ? store.app_users : MASTER_STAFF_REGISTRY).map((u: any) =>
      stripUserSecrets(u)
    );
    return sendJson(res, 200, { success: true, users: fallbackUsers, source: 'server_cache' });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal memuat daftar akun.' });
  }
}

export async function handleAuthUsersUpsert(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireRole(req, res, ['Admin']);
  if (!session) return;
  try {
    const body = await parseRequestBody(req);
    const {
      id,
      nama,
      email,
      username,
      role,
      kode_outlet,
      assigned_outlet_ids,
      status_aktif,
      password,
    } = body || {};

    const cleanNama = String(nama || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanRole = String(role || 'Trainer').trim();
    const cleanOutlet = String(kode_outlet || 'Kantor Lempongsari').trim();
    const cleanAssignedOutlets: string[] = Array.isArray(assigned_outlet_ids)
      ? Array.from(new Set(assigned_outlet_ids.map((x: any) => String(x || '').trim()).filter(Boolean)))
      : [];
    const cleanPassword = typeof password === 'string' ? password.trim() : '';
    const isActive = status_aktif !== false && String(status_aktif || 'Aktif').toLowerCase() !== 'nonaktif';

    if (!cleanNama || cleanNama.length < 2) {
      return sendJson(res, 400, { success: false, message: 'Nama lengkap minimal 2 karakter.' });
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return sendJson(res, 400, { success: false, message: 'Format alamat email tidak valid.' });
    }
    if (!ALLOWED_USER_ROLES.has(cleanRole)) {
      return sendJson(res, 400, { success: false, message: 'Peran/role pengguna tidak valid.' });
    }
    if (cleanPassword && cleanPassword.length < 6) {
      return sendJson(res, 400, { success: false, message: 'Kata sandi minimal 6 karakter.' });
    }

    const rawUsernameInput = String(username || '').trim();
    if (rawUsernameInput) {
      const checkU = validateCleanUsername(rawUsernameInput);
      if (!checkU.valid) {
        return sendJson(res, 400, { success: false, message: checkU.reason || 'Format username tidak valid.' });
      }
    }

    const supabase = getServerSupabase();
    const adminSupabase = getAdminSupabase();
    if (!supabase) {
      return sendJson(res, 503, { success: false, message: 'Koneksi Supabase belum tersedia di server.' });
    }

    const merged = await loadMergedCloudAccounts(supabase);
    const nowIso = new Date().toISOString();
    const targetId = String(id || `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`).trim();
    const cleanUsername =
      (rawUsernameInput ? validateCleanUsername(rawUsernameInput).username : '') ||
      cleanEmail.split('@')[0].replace(/[^a-z0-9._-]/g, '');

    const existingUser = merged.users.find((u) => u.id === targetId) || null;
    const duplicateEmail = merged.users.find(
      (u) => u.id !== targetId && String(u.email || '').trim().toLowerCase() === cleanEmail
    );
    if (duplicateEmail) {
      return sendJson(res, 409, {
        success: false,
        message: `Email ${cleanEmail} sudah digunakan oleh akun ${duplicateEmail.nama}.`,
      });
    }

    if (!existingUser && !cleanPassword) {
      return sendJson(res, 400, {
        success: false,
        message: 'Kata sandi awal (minimal 6 karakter) wajib diisi untuk akun baru.',
      });
    }

    const tableRow = merged.tableMap.get(targetId);
    const prevTablePass = String(tableRow?.password_hash ?? tableRow?.password ?? '').trim();

    // 1. Attempt direct upsert into public.app_users using salted scrypt hash (never plaintext)
    const hashedPassword = cleanPassword ? hashPasswordScrypt(cleanPassword) : '';
    const tablePayload: Record<string, any> = {
      id: targetId,
      nama: cleanNama,
      email: cleanEmail,
      username: cleanUsername,
      role: cleanRole,
      kode_outlet: cleanOutlet,
      assigned_outlet_ids: cleanAssignedOutlets,
      outlet_akses: cleanAssignedOutlets,
      status_aktif: isActive,
      updated_at: nowIso,
    };
    if (!existingUser) {
      tablePayload.created_at = nowIso;
      tablePayload.password_hash = hashedPassword;
    } else if (hashedPassword) {
      tablePayload.password_hash = hashedPassword;
    }

    let tableSaved = false;
    let tableErr: any = null;
    try {
      let attemptPayload = { ...tablePayload };
      for (let i = 0; i < 4; i += 1) {
        const { error } = await supabase.from('app_users').upsert(attemptPayload, { onConflict: 'id' });
        if (!error) {
          tableSaved = true;
          tableErr = null;
          break;
        }
        const colMatch = error.message?.match(/Could not find the '([^']+)' column/);
        if (error.code === 'PGRST204' && colMatch?.[1]) {
          delete attemptPayload[colMatch[1]];
          continue;
        }
        if (error.code === '22P02' || String(error.message || '').toLowerCase().includes('boolean')) {
          attemptPayload = { ...attemptPayload, status_aktif: isActive ? 'Aktif' : 'Nonaktif' };
          continue;
        }
        tableErr = error;
        break;
      }
    } catch (e) {
      tableErr = e;
    }

    // 2. Sync Supabase Auth if Service Role Key is configured
    if (adminSupabase && cleanEmail) {
      try {
        const { data: listData } = await adminSupabase.auth.admin.listUsers({ perPage: 200 });
        const existingAuth = listData?.users?.find(
          (au: any) =>
            String(au.email || '').toLowerCase() === cleanEmail ||
            (existingUser?.email && String(au.email || '').toLowerCase() === String(existingUser.email).toLowerCase())
        );
        const passForAuth = cleanPassword || prevTablePass;
        if (existingAuth) {
          const authPatch: Record<string, any> = {
            email: cleanEmail,
            email_confirm: true,
            user_metadata: {
              nama: cleanNama,
              role: cleanRole,
              kode_outlet: cleanOutlet,
              assigned_outlet_ids: cleanAssignedOutlets,
            },
          };
          if (cleanPassword.length >= 6) authPatch.password = cleanPassword;
          await adminSupabase.auth.admin.updateUserById(existingAuth.id, authPatch);
        } else if (passForAuth.length >= 6) {
          await adminSupabase.auth.admin.createUser({
            email: cleanEmail,
            password: passForAuth,
            email_confirm: true,
            user_metadata: {
              nama: cleanNama,
              role: cleanRole,
              kode_outlet: cleanOutlet,
              assigned_outlet_ids: cleanAssignedOutlets,
            },
          });
        }
      } catch {}
    }

    // 3. Always persist sanitized profile + salted password credential (if password set) in cloud app_store
    //    so Account Management works seamlessly even when public.app_users has RLS enabled!
    const savedProfile = {
      id: targetId,
      nama: cleanNama,
      email: cleanEmail,
      username: cleanUsername,
      role: cleanRole,
      kode_outlet: cleanOutlet,
      assigned_outlet_ids: cleanAssignedOutlets,
      status_aktif: isActive ? 'Aktif' : 'Nonaktif',
      created_at: existingUser?.created_at || nowIso,
      updated_at: nowIso,
    };

    const nextUsers = existingUser
      ? merged.users.map((u) => (u.id === targetId ? savedProfile : stripUserSecrets(u)))
      : [...merged.users.map((u) => stripUserSecrets(u)), savedProfile];

    const storeOk = await writeAppStoreKey(supabase, 'app_users', nextUsers);
    await writeAppStoreKey(supabase, 'sync_app_users', nextUsers);

    // Clear deleted tombstone if this ID was previously deleted
    if (merged.deletedMap.has(targetId)) {
      const nextDeleted = Array.from(merged.deletedMap.entries())
        .filter(([delId]) => delId !== targetId)
        .map(([delId, deleted_at]) => ({ id: delId, deleted_at }));
      await writeAppStoreKey(supabase, 'app_users_deleted_ids', nextDeleted);
    }

    let credOk = true;
    if (cleanPassword) {
      const nextCreds = Array.from(merged.credMap.values()).filter((c) => c.id !== targetId);
      nextCreds.push({
        id: targetId,
        email: cleanEmail,
        hash: hashedPassword,
        updated_at: nowIso,
        base_table_pass_sig: sha256Hex(tableSaved ? hashedPassword : prevTablePass),
      });
      credOk = await writeAppStoreKey(supabase, 'app_users_credentials', nextCreds);
    }

    if (!tableSaved && (!storeOk || !credOk)) {
      return sendJson(res, 500, {
        success: false,
        message: `Gagal menyimpan akun ke Supabase: ${tableErr?.message || 'Koneksi penyimpanan gagal'}`,
      });
    }

    await persistSanitizedUsersToStore(supabase, nextUsers);

    return sendJson(res, 200, {
      success: true,
      rlsFallbackUsed: !tableSaved && isRlsError(tableErr),
      message: existingUser
        ? cleanPassword
          ? `Profil & kata sandi ${cleanNama} berhasil diperbarui dan langsung aktif di semua perangkat.`
          : `Profil akun ${cleanNama} berhasil diperbarui dan disinkronkan ke semua perangkat.`
        : `Akun baru ${cleanNama} berhasil dibuat dan langsung bisa digunakan login di semua perangkat.`,
      user: savedProfile,
      users: nextUsers,
    });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal menyimpan data akun.' });
  }
}

export async function handleAuthUsersDelete(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireRole(req, res, ['Admin']);
  if (!session) return;
  try {
    const body = await parseRequestBody(req);
    const targetId = String(body?.id || '').trim();
    if (!targetId) {
      return sendJson(res, 400, { success: false, message: 'ID akun wajib diisi.' });
    }

    const supabase = getServerSupabase();
    const adminSupabase = getAdminSupabase();
    if (!supabase) {
      return sendJson(res, 503, { success: false, message: 'Koneksi Supabase belum tersedia di server.' });
    }

    const merged = await loadMergedCloudAccounts(supabase);
    const target = merged.users.find((u) => u.id === targetId);
    if (!target) {
      return sendJson(res, 404, { success: false, message: 'Akun tidak ditemukan di Supabase.' });
    }

    const activeAdmins = merged.users.filter(
      (u) => u.role === 'Admin' && normalizeUserStatus(u.status_aktif) === 'Aktif'
    );
    if (target.role === 'Admin' && activeAdmins.length <= 1) {
      return sendJson(res, 400, {
        success: false,
        message: 'Tidak dapat menghapus akun Admin aktif terakhir dalam sistem.',
      });
    }

    let tableDeleted = false;
    let delErr: any = null;
    try {
      const { error } = await supabase.from('app_users').delete().eq('id', targetId);
      tableDeleted = !error;
      delErr = error;
    } catch (e) {
      delErr = e;
    }

    if (adminSupabase && target.email) {
      try {
        const { data: listData } = await adminSupabase.auth.admin.listUsers({ perPage: 200 });
        const existingAuth = listData?.users?.find(
          (au: any) => String(au.email || '').toLowerCase() === String(target.email).toLowerCase()
        );
        if (existingAuth) {
          await adminSupabase.auth.admin.deleteUser(existingAuth.id);
        }
      } catch {}
    }

    const nowIso = new Date().toISOString();
    const nextUsers = merged.users.filter((u) => u.id !== targetId).map((u) => stripUserSecrets(u));
    const nextCreds = Array.from(merged.credMap.values()).filter((c) => c.id !== targetId);
    const nextDeleted = [
      ...Array.from(merged.deletedMap.entries())
        .filter(([id]) => id !== targetId)
        .map(([id, deleted_at]) => ({ id, deleted_at })),
      { id: targetId, deleted_at: nowIso },
    ];

    const storeOk = await writeAppStoreKey(supabase, 'app_users', nextUsers);
    await writeAppStoreKey(supabase, 'sync_app_users', nextUsers);
    await writeAppStoreKey(supabase, 'app_users_credentials', nextCreds);
    await writeAppStoreKey(supabase, 'app_users_deleted_ids', nextDeleted);

    if (!tableDeleted && !storeOk) {
      return sendJson(res, 500, {
        success: false,
        message: `Gagal menghapus akun di Supabase: ${delErr?.message || 'Koneksi penyimpanan gagal'}`,
      });
    }

    const store = readServerStore();
    store.app_users = nextUsers;
    writeServerStore(store);

    return sendJson(res, 200, {
      success: true,
      rlsFallbackUsed: !tableDeleted && isRlsError(delErr),
      message: `Akun ${target.nama} berhasil dihapus dan disinkronkan ke semua perangkat.`,
      users: nextUsers,
    });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal menghapus akun.' });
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

export async function handleDbVersion(_req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const { url: cfgUrl } = getServerSupabaseConfig();
  return sendJson(res, 200, {
    success: true,
    revision: serverStoreRevision,
    tableRevisions: serverTableRevisions,
    supabaseConfigured: Boolean(cfgUrl),
    timestamp: new Date().toISOString(),
  });
}

export async function handleDbInit(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader?.('Pragma', 'no-cache');
  res.setHeader?.('Expires', '0');

  try {
    const parsedUrl = new URL(String(req?.url || '/api/db/init'), 'http://localhost');
    const forceRefresh = parsedUrl.searchParams.get('refresh') === '1';
    const requestedTablesParam = (parsedUrl.searchParams.get('tables') || '').trim();
    const requestedTables = requestedTablesParam
      ? requestedTablesParam.split(',').map((t) => t.trim()).filter(Boolean)
      : null;

    if (!hasBootstrappedServer) {
      await seedSupabaseMasterDataIfEmpty().catch(() => {});
    }
    const store = readServerStore();
    const supabase = getServerSupabase();
    const { url: cfgUrl, publicAnonKey } = getServerSupabaseConfig();
    const cacheAgeMs = Date.now() - lastCloudInitAt;
    const shouldFetchCloud = Boolean(supabase) && (forceRefresh || !hasLoadedCloudInit || cacheAgeMs > 5 * 60 * 1000);
    let supabaseReadOk = Boolean(supabase && hasLoadedCloudInit);

    if (supabase && shouldFetchCloud) {
      const freshestMap = new Map<string, { value: any; updatedAt: number; isCanonical: boolean }>();
      try {
        const { data: appData, error: appErr } = await supabase.from('app_store').select('*');
        if (!appErr && Array.isArray(appData)) {
          supabaseReadOk = true;
          for (const row of appData) {
            if (!row?.key || row.value === undefined || row.value === null) continue;
            const rawKey = String(row.key);
            const isCanonical = !rawKey.startsWith('sync_');
            const cleanKey = rawKey.replace(/^sync_/, '');
            if (INTERNAL_AUTH_STORE_KEYS.has(cleanKey)) continue;
            if (!Array.isArray(row.value) && typeof row.value !== 'object') continue;
            const normalizedVal = Array.isArray(row.value) ? row.value : [row.value];
            const ts = row.updated_at ? new Date(row.updated_at).getTime() : 0;
            const prev = freshestMap.get(cleanKey);

            if (
              !prev ||
              ts > prev.updatedAt ||
              (ts === prev.updatedAt && isCanonical && !prev.isCanonical)
            ) {
              freshestMap.set(cleanKey, { value: normalizedVal, updatedAt: ts, isCanonical });
            }
          }

          for (const [cleanKey, entry] of freshestMap.entries()) {
            if (cleanKey === 'app_users') continue;
            store[cleanKey] = entry.value;
          }
        }
      } catch {}

      try {
        const mergedAccounts = await loadMergedCloudAccounts(supabase);
        if (mergedAccounts.users.length > 0) {
          supabaseReadOk = true;
          store.app_users = mergedAccounts.users.map((u) => stripUserSecrets(u));
        }
      } catch {}

      // Selalu rekonsiliasi tabel SQL terstruktur (gabungkan berdasarkan ID agar tidak ada baris SQL yang hilang akibat snapshot app_store lama)
      for (const table of ALL_MANAGED_TABLES) {
        if (table === 'settings' || table === 'app_users' || !STRUCTURED_SQL_TABLES.has(table)) continue;
        try {
          const { data, error } = await supabase.from(table).select('*').limit(1000);
          if (!error && Array.isArray(data) && data.length > 0) {
            supabaseReadOk = true;
            const sqlRows = data.map((r: any) =>
              r?.raw_data && typeof r.raw_data === 'object' ? { ...r.raw_data, ...r } : r
            );
            const existingSnapshot = Array.isArray(store[table]) ? store[table] : [];
            if (existingSnapshot.length === 0) {
              store[table] = sqlRows;
            } else {
              const mergedMap = new Map<string, any>();
              existingSnapshot.forEach((item: any) => {
                if (item?.id) mergedMap.set(String(item.id), item);
              });
              sqlRows.forEach((sqlItem: any) => {
                if (!sqlItem?.id) return;
                const idKey = String(sqlItem.id);
                const prev = mergedMap.get(idKey);
                if (!prev) {
                  mergedMap.set(idKey, sqlItem);
                } else {
                  mergedMap.set(idKey, { ...sqlItem, ...prev });
                }
              });
              store[table] = Array.from(mergedMap.values()).sort((a, b) =>
                String(b.created_at || b.tanggal || '').localeCompare(String(a.created_at || a.tanggal || ''))
              );
            }
          }
        } catch {}
      }

      if (supabaseReadOk) {
        hasLoadedCloudInit = true;
        lastCloudInitAt = Date.now();
      }
    }

    delete store.app_users_credentials;
    delete store.app_users_deleted_ids;

    if (Array.isArray(store.app_users)) {
      store.app_users = store.app_users.map((u: any) => stripUserSecrets(u));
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

    if (shouldFetchCloud) {
      writeServerStore(store);
    }

    const sheetsWebhook =
      process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
      store._google_sheet_webhook ||
      store.settings?.[0]?.google_sheets_webhook_url ||
      DEFAULT_GOOGLE_SHEETS_WEBHOOK;

    const session = getSessionFromRequest(req);
    const isStaffAuthenticated = Boolean(session && STAFF_ROLES.has(session.role));

    let responseData: Record<string, any> = {};
    if (isStaffAuthenticated) {
      if (requestedTables && requestedTables.length > 0) {
        for (const tbl of requestedTables) {
          if (store[tbl] !== undefined) {
            responseData[tbl] = store[tbl];
          }
        }
      } else {
        responseData = store;
      }
    } else {
      // Unauthenticated public mode (e.g. #ujian public crew exam):
      // strictly restrict payload to minimal exam master data (no user directory, no audit/evaluation records)
      const allowedPublicTables = requestedTables
        ? requestedTables.filter((t) => PUBLIC_EXAM_READ_TABLES.has(t))
        : Array.from(PUBLIC_EXAM_READ_TABLES);

      for (const tbl of allowedPublicTables) {
        if (tbl === 'kru' && Array.isArray(store.kru)) {
          responseData.kru = store.kru
            .filter((k: any) => k && k.status_aktif !== 'Nonaktif')
            .map((k: any) => ({
              id: k.id,
              nama_kru: k.nama_kru,
              divisi: k.divisi,
              kode_outlet: k.kode_outlet,
              status_aktif: k.status_aktif || 'Aktif',
            }));
        } else if (tbl === 'settings' && Array.isArray(store.settings)) {
          responseData.settings = store.settings.map((s: any) => {
            const { google_sheets_webhook_url: _wh, ...safeSetting } = s || {};
            return safeSetting;
          });
        } else if (store[tbl] !== undefined) {
          responseData[tbl] = store[tbl];
        }
      }
    }

    return sendJson(res, 200, {
      success: true,
      authenticated: isStaffAuthenticated,
      revision: serverStoreRevision,
      tableRevisions: serverTableRevisions,
      data: responseData,
      supabaseConfig:
        isStaffAuthenticated && cfgUrl && publicAnonKey
          ? { url: cfgUrl, anonKey: publicAnonKey }
          : null,
      supabaseConnected: Boolean(supabase && supabaseReadOk),
      googleSheetsWebhookUrl: isStaffAuthenticated ? sheetsWebhook : '',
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
  const session = requireRole(req, res, ['Admin']);
  if (!session) return;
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
  const session = requireRole(req, res, ['Admin']);
  if (!session) return;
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
  const session = requireRole(req, res, ['Admin']);
  if (!session) return;
  try {
    const body = await parseRequestBody(req);
    const { url, anonKey, disconnect, googleSheetsWebhookUrl, webhookUrl } = body || {};
    const store = readServerStore();

    if (disconnect === true) {
      store._supabase_config = { disconnected: true };
      writeServerStore(store);
      resetServerSupabaseClients();
      bumpStoreRevision();
      return sendJson(res, 200, {
        success: true,
        message: 'Koneksi Supabase server berhasil diputus.',
        supabaseConfig: null,
      });
    }

    if (url && anonKey) {
      const checkedUrl = validateSupabaseProjectUrl(url);
      const cleanKey = String(anonKey).trim();
      if (!checkedUrl.valid) {
        return sendJson(res, 400, { success: false, message: checkedUrl.reason });
      }
      if (cleanKey.length < 20) {
        return sendJson(res, 400, { success: false, message: 'Anon Key Supabase tidak valid.' });
      }
      store._supabase_config = { url: checkedUrl.normalizedUrl, anonKey: cleanKey, disconnected: false };
      writeServerStore(store);
      resetServerSupabaseClients();
      bumpStoreRevision();
    }

    const targetWebhook = googleSheetsWebhookUrl || webhookUrl;
    if (targetWebhook) {
      const checkedHook = validateGoogleWebhookUrl(targetWebhook);
      if (!checkedHook.valid) {
        return sendJson(res, 400, { success: false, message: checkedHook.reason });
      }
      store._google_sheet_webhook = checkedHook.normalizedUrl;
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
      writeServerStore(store);
      bumpStoreRevision('settings');
    }

    const activeCfg = getServerSupabaseConfig();
    return sendJson(res, 200, {
      success: true,
      message: 'Konfigurasi Supabase & Webhook berhasil disimpan terpusat di server.',
      supabaseConfig: activeCfg.url ? { url: activeCfg.url, anonKey: activeCfg.publicAnonKey } : null,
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
    if (!table || typeof table !== 'string') {
      return sendJson(res, 400, { success: false, message: 'Nama tabel wajib diisi.' });
    }

    const session = getSessionFromRequest(req);
    if (!session) {
      const isPublicExamSubmit =
        PUBLIC_EXAM_WRITE_TABLES.has(table) && action !== 'DELETE' && action !== 'REPLACE';
      if (!isPublicExamSubmit) {
        return sendSecurityError(
          res,
          401,
          'Sesi login diperlukan untuk menyimpan atau mengubah data operasional.'
        );
      }
    } else {
      if (table === 'app_users' && session.role !== 'Admin') {
        return sendSecurityError(res, 403, 'Hanya Administrator HQ yang dapat mengubah daftar akun pengguna.');
      }
      if ((table === 'settings' || table === 'exam_config') && !SETTINGS_EDITOR_ROLES.has(session.role)) {
        return sendSecurityError(res, 403, 'Peran Anda tidak memiliki wewenang mengubah pengaturan sistem.');
      }
    }

    const result = await runSerializedStoreOp(async () => {
      const supabase = getServerSupabase();
      const currentStore = readServerStore();

      if (!Array.isArray(currentStore[table])) {
        currentStore[table] = [];
      }

      const incomingRecords: any[] = Array.isArray(records)
        ? records
        : record
        ? [record]
        : [];
      const webhookUrl =
        process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
        currentStore._google_sheet_webhook ||
        currentStore.settings?.[0]?.google_sheets_webhook_url ||
        DEFAULT_GOOGLE_SHEETS_WEBHOOK;

      let idsToDelete = new Set<string>();

      if (action === 'DELETE') {
        idsToDelete = new Set(incomingRecords.map((r: any) => r?.id).filter(Boolean));
        currentStore[table] = currentStore[table].filter((r: any) => !idsToDelete.has(r?.id));
      } else if (action === 'REPLACE' && table !== 'penilaian_praktik_onboarding_produk') {
        const replacementList = Array.isArray(records) ? records : incomingRecords;
        currentStore[table] =
          table === 'app_users'
            ? replacementList.map((u: any) => stripUserSecrets(u))
            : replacementList;
      } else {
        for (const inc of incomingRecords) {
          if (!inc) continue;
          const keyId =
            inc.id ||
            (table === 'settings'
              ? 'settings-1'
              : table === 'exam_config'
              ? 'exam-config-1'
              : null);
          if (!keyId) continue;
          const idx = currentStore[table].findIndex(
            (r: any) =>
              (r?.id ||
                (table === 'settings'
                  ? 'settings-1'
                  : table === 'exam_config'
                  ? 'exam-config-1'
                  : null)) === keyId
          );
          if (idx >= 0) {
            currentStore[table][idx] = { ...currentStore[table][idx], ...inc, id: keyId };
          } else {
            currentStore[table].unshift({ ...inc, id: keyId });
          }
        }
      }

      if (table === 'settings' && currentStore.settings?.[0]?.google_sheets_webhook_url) {
        currentStore._google_sheet_webhook = String(
          currentStore.settings[0].google_sheets_webhook_url
        ).trim();
      }

      // Persist atomically to local store BEFORE async cloud network calls so concurrent reads see it immediately
      bumpStoreRevision(table);
      writeServerStore(currentStore);

      const snapshotToPersist =
        table === 'app_users'
          ? currentStore[table].map((u: any) => stripUserSecrets(u))
          : [...currentStore[table]];

      if (supabase) {
        const nowIso = new Date().toISOString();
        const upsertBothKeys = async () => {
          try {
            await supabase.from('app_store').upsert(
              [
                { key: table, value: snapshotToPersist, updated_at: nowIso },
                { key: `sync_${table}`, value: snapshotToPersist, updated_at: nowIso },
              ],
              { onConflict: 'key' }
            );
          } catch {}
        };

        if (action === 'DELETE') {
          if (STRUCTURED_SQL_TABLES.has(table)) {
            for (const id of idsToDelete) {
              try {
                await supabase.from(table).delete().eq('id', id);
              } catch {}
            }
          }
          await upsertBothKeys();
        } else if (action === 'REPLACE' && table !== 'penilaian_praktik_onboarding_produk') {
          await upsertBothKeys();
          if (table !== 'app_users' && STRUCTURED_SQL_TABLES.has(table) && snapshotToPersist.length > 0) {
            await upsertStructuredRows(supabase, table, snapshotToPersist).catch(() => {});
          }
        } else {
          await upsertBothKeys();
          if (table !== 'app_users' && STRUCTURED_SQL_TABLES.has(table)) {
            await upsertStructuredRows(supabase, table, incomingRecords).catch(() => {});
          }
        }
      }

      if (WEBHOOK_RELAY_TABLES.has(table) && incomingRecords.length > 0) {
        relayToGoogleSheetsWebhook(
          table,
          incomingRecords,
          webhookUrl,
          action === 'DELETE' ? 'DELETE_RECORD' : 'UPSERT_RECORD'
        ).catch(() => {});
      }

      return {
        count: currentStore[table].length,
        structuredSqlTable: STRUCTURED_SQL_TABLES.has(table),
      };
    });

    return sendJson(res, 200, {
      success: true,
      count: result.count,
      structuredSqlTable: result.structuredSqlTable,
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
  const session = requireRole(req, res, STAFF_ROLES);
  if (!session) return;
  try {
    const body = await parseRequestBody(req);
    const { payload, webhookUrl } = body || {};
    const store = readServerStore();
    const rawTargetUrl =
      process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
      store._google_sheet_webhook ||
      store.settings?.[0]?.google_sheets_webhook_url ||
      (session.role === 'Admin' ? webhookUrl : '') ||
      DEFAULT_GOOGLE_SHEETS_WEBHOOK;

    const checked = validateGoogleWebhookUrl(rawTargetUrl);
    if (!checked.valid) {
      return sendJson(res, 400, {
        success: false,
        message: checked.reason || 'URL Webhook Google Sheets belum diatur atau tidak valid.',
      });
    }

    const response = await fetch(checked.normalizedUrl, {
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
  const session = requireRole(req, res, STAFF_ROLES);
  if (!session) return;
  try {
    const body = await parseRequestBody(req);
    const store = readServerStore();
    const rawTargetUrl =
      (session.role === 'Admin' ? body?.webhookUrl : '') ||
      process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
      store._google_sheet_webhook ||
      store.settings?.[0]?.google_sheets_webhook_url ||
      DEFAULT_GOOGLE_SHEETS_WEBHOOK;

    const checked = validateGoogleWebhookUrl(rawTargetUrl);
    if (!checked.valid) {
      return sendJson(res, 400, {
        success: false,
        message: checked.reason || 'URL Web App Google Apps Script belum diatur atau tidak valid.',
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

    const response = await fetch(checked.normalizedUrl, {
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

export async function handleWebhookScript(req: any, res: any) {
  const session = requireRole(req, res, STAFF_ROLES);
  if (!session) return;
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

// ============================================================================
// FASE 1 — AUDIT TRAIL PERMANEN, RE-AUTENTIKASI ADMIN, & SESI UJIAN BER-PIN
// ============================================================================

const ALLOWED_AUDIT_ACTIONS = new Set([
  'IMPERSONATE',
  'UPDATE_STANDARDS',
  'BACKUP_EXPORT',
  'ROLE_CHANGE',
  'USER_UPSERT',
  'USER_DELETE',
  'PIN_ISSUE',
  'PIN_REVOKE',
  'DATA_REPAIR',
  'REAUTH_SUCCESS',
]);

async function recordAuditLogInternal(entry: {
  actor_id: string;
  actor_nama: string;
  actor_role: string;
  target_user_id?: string | null;
  target_label?: string | null;
  action: string;
  metadata?: Record<string, any>;
}) {
  const safeAction = ALLOWED_AUDIT_ACTIONS.has(entry.action) ? entry.action : 'UPDATE_STANDARDS';
  const record = {
    id: `aud-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    actor_id: String(entry.actor_id || 'system'),
    actor_nama: String(entry.actor_nama || 'System'),
    actor_role: String(entry.actor_role || 'Admin'),
    target_user_id: entry.target_user_id ? String(entry.target_user_id) : null,
    target_label: entry.target_label ? String(entry.target_label) : null,
    action: safeAction,
    metadata: entry.metadata && typeof entry.metadata === 'object' ? entry.metadata : {},
    created_at: new Date().toISOString(),
  };

  const store = readServerStore();
  const prevLogs = Array.isArray(store.admin_audit_logs) ? store.admin_audit_logs : [];
  store.admin_audit_logs = [record, ...prevLogs].slice(0, 500);
  writeServerStore(store);

  const supabase = getServerSupabase();
  if (supabase) {
    try {
      const { error } = await supabase.from('admin_audit_logs').insert(record);
      if (error) {
        await writeAppStoreKey(supabase, 'admin_audit_logs', store.admin_audit_logs);
      }
    } catch {}
  }

  return record;
}

export async function handleAuditEventPost(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireRole(req, res, STAFF_ROLES);
  if (!session) return;
  try {
    const body = await parseRequestBody(req);
    const action = String(body?.action || '').trim().toUpperCase();
    if (!ALLOWED_AUDIT_ACTIONS.has(action)) {
      return sendJson(res, 400, { success: false, message: 'Jenis aksi audit tidak dikenali.' });
    }
    if (
      (action === 'IMPERSONATE' || action === 'BACKUP_EXPORT' || action === 'ROLE_CHANGE') &&
      session.role !== 'Admin'
    ) {
      return sendSecurityError(res, 403, 'Hanya Admin yang dapat mencatat atau menjalankan aksi kritis ini.');
    }

    const record = await recordAuditLogInternal({
      actor_id: session.id,
      actor_nama: session.nama,
      actor_role: session.role,
      target_user_id: body?.target_user_id ? String(body.target_user_id) : null,
      target_label: body?.target_label ? String(body.target_label) : null,
      action,
      metadata: body?.metadata && typeof body.metadata === 'object' ? body.metadata : {},
    });

    return sendJson(res, 201, { success: true, log: record });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal mencatat audit log.' });
  }
}

export async function handleAuditLogsGet(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireRole(req, res, ['Admin']);
  if (!session) return;
  try {
    const supabase = getServerSupabase();
    if (supabase) {
      const { data, error } = await supabase
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (!error && Array.isArray(data)) {
        return sendJson(res, 200, { success: true, logs: data, source: 'supabase_table' });
      }
      const { data: fallbackRow } = await supabase
        .from('app_store')
        .select('value')
        .eq('key', 'admin_audit_logs')
        .maybeSingle();
      if (Array.isArray(fallbackRow?.value)) {
        return sendJson(res, 200, { success: true, logs: fallbackRow.value.slice(0, 200), source: 'app_store' });
      }
    }
    const store = readServerStore();
    return sendJson(res, 200, {
      success: true,
      logs: Array.isArray(store.admin_audit_logs) ? store.admin_audit_logs.slice(0, 200) : [],
      source: 'server_cache',
    });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal membaca audit log.' });
  }
}

export async function handleAuthReauth(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireRole(req, res, ['Admin']);
  if (!session) return;
  try {
    const body = await parseRequestBody(req);
    const inputPass = String(body?.password || '').trim();
    const purpose = String(body?.purpose || 'SENSITIVE_ACTION').trim().toUpperCase();
    if (!inputPass) {
      return sendJson(res, 400, { success: false, message: 'Kata sandi Admin wajib diisi untuk konfirmasi.' });
    }

    let verified = false;
    const supabase = getServerSupabase();
    if (supabase) {
      const merged = await loadMergedCloudAccounts(supabase);
      const userFound = merged.users.find(
        (u) => u.id === session.id || String(u.email || '').toLowerCase() === session.email.toLowerCase()
      );
      if (userFound) {
        const resolved = resolveActivePasswordForUser(
          userFound.id,
          merged.tableMap,
          merged.credMap,
          userFound.email,
          merged.tableByEmail
        );
        if (resolved.mode === 'cred_hash' || resolved.mode === 'table_pass') {
          verified = verifyPasswordAgainstStored(inputPass, resolved.secret);
        }
        if (!verified && resolved.liveTablePass && resolved.liveTablePass !== resolved.secret) {
          verified = verifyPasswordAgainstStored(inputPass, resolved.liveTablePass);
        }
        if (!verified && userFound.email && String(userFound.email).includes('@')) {
          const check = await verifyPasswordWithSupabaseAuth(String(userFound.email).toLowerCase(), inputPass);
          verified = check.ok;
        }
      }
    }

    if (!verified) {
      return sendJson(res, 401, { success: false, message: 'Kata sandi konfirmasi Admin tidak sesuai.' });
    }

    await recordAuditLogInternal({
      actor_id: session.id,
      actor_nama: session.nama,
      actor_role: session.role,
      action: 'REAUTH_SUCCESS',
      target_label: purpose,
      metadata: { purpose },
    });

    return sendJson(res, 200, { success: true, verified: true, purpose });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal memverifikasi ulang Admin.' });
  }
}

async function readExamSessionsStore(): Promise<any[]> {
  const supabase = getServerSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('exam_sessions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (!error && Array.isArray(data)) return data;
    } catch {}
    try {
      const { data: row } = await supabase
        .from('app_store')
        .select('value')
        .eq('key', 'exam_sessions')
        .maybeSingle();
      if (Array.isArray(row?.value)) return row.value;
    } catch {}
  }
  const store = readServerStore();
  return Array.isArray(store.exam_sessions) ? store.exam_sessions : [];
}

async function writeExamSessionsStore(sessions: any[]): Promise<void> {
  const store = readServerStore();
  store.exam_sessions = sessions;
  writeServerStore(store);
  const supabase = getServerSupabase();
  if (supabase) {
    try {
      await writeAppStoreKey(supabase, 'exam_sessions', sessions);
    } catch {}
  }
}

export async function handleExamSessionCreate(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireRole(req, res, EXAM_SESSION_CREATOR_ROLES);
  if (!session) return;
  try {
    const body = await parseRequestBody(req);
    const title = String(body?.title || 'Sesi Ujian SOP Kru').trim().slice(0, 120);
    const batchId = body?.batch_id ? String(body.batch_id).trim() : null;
    const outletId = body?.outlet_id ? String(body.outlet_id).trim() : null;
    const mingguPaket = ['MINGGU_1', 'MINGGU_2', 'MINGGU_3', 'MINGGU_4'].includes(String(body?.minggu_paket))
      ? String(body.minggu_paket)
      : 'MINGGU_1';
    const ttlHours = Math.max(1, Math.min(168, Number(body?.ttl_hours || 24)));
    const maxAttempts = Math.max(1, Math.min(10, Number(body?.max_attempts_per_kru || 2)));
    const customPin = String(body?.custom_pin || '').trim().toUpperCase();
    if (customPin && (customPin.length < 4 || customPin.length > 12 || /\s/.test(customPin))) {
      return sendJson(res, 400, { success: false, message: 'PIN sesi harus 4–12 karakter tanpa spasi.' });
    }

    const plainPin = customPin || generateExamPin(6);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlHours * 60 * 60 * 1000).toISOString();
    const record = {
      id: `exs-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      title,
      batch_id: batchId,
      outlet_id: outletId,
      minggu_paket: mingguPaket,
      pin_hash: hashExamPin(plainPin),
      pin_hint: `${plainPin.slice(0, 2)}${'*'.repeat(Math.max(2, plainPin.length - 2))}`,
      created_by_id: session.id,
      created_by_nama: session.nama,
      max_attempts_per_kru: maxAttempts,
      is_active: true,
      expires_at: expiresAt,
      created_at: now.toISOString(),
    };

    const supabase = getServerSupabase();
    if (supabase) {
      try {
        const sqlRow = {
          id: record.id,
          title: record.title,
          batch_id: record.batch_id,
          outlet_id: record.outlet_id,
          minggu_paket: record.minggu_paket,
          pin_hash: record.pin_hash,
          created_by_id: record.created_by_id,
          created_by_nama: record.created_by_nama,
          max_attempts_per_kru: record.max_attempts_per_kru,
          is_active: record.is_active,
          expires_at: record.expires_at,
          created_at: record.created_at,
        };
        await supabase.from('exam_sessions').insert(sqlRow);
      } catch {}
    }

    const existing = await readExamSessionsStore();
    await writeExamSessionsStore([record, ...existing].slice(0, 100));

    await recordAuditLogInternal({
      actor_id: session.id,
      actor_nama: session.nama,
      actor_role: session.role,
      action: 'PIN_ISSUE',
      target_label: `${record.title} (${record.id})`,
      metadata: { session_id: record.id, batch_id: batchId, outlet_id: outletId, minggu_paket: mingguPaket, expires_at: expiresAt },
    });

    const { pin_hash: _ph, ...safeSession } = record;
    return sendJson(res, 201, {
      success: true,
      session: safeSession,
      pin: plainPin,
      message: `PIN sesi ujian "${title}" berhasil diterbitkan.`,
    });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal menerbitkan PIN sesi ujian.' });
  }
}

export async function handleExamSessionList(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireRole(req, res, STAFF_ROLES);
  if (!session) return;
  try {
    const all = await readExamSessionsStore();
    const safeList = all.map(({ pin_hash: _ph, ...rest }) => rest);
    return sendJson(res, 200, { success: true, sessions: safeList });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal memuat sesi ujian.' });
  }
}

export async function handleExamSessionRevoke(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  const session = requireRole(req, res, EXAM_SESSION_CREATOR_ROLES);
  if (!session) return;
  try {
    const body = await parseRequestBody(req);
    const sessionId = String(body?.session_id || body?.id || '').trim();
    if (!sessionId) {
      return sendJson(res, 400, { success: false, message: 'ID sesi ujian wajib diisi.' });
    }
    const all = await readExamSessionsStore();
    const next = all.map((s) => (s.id === sessionId ? { ...s, is_active: false } : s));
    await writeExamSessionsStore(next);

    const supabase = getServerSupabase();
    if (supabase) {
      try {
        await supabase.from('exam_sessions').update({ is_active: false }).eq('id', sessionId);
      } catch {}
    }

    await recordAuditLogInternal({
      actor_id: session.id,
      actor_nama: session.nama,
      actor_role: session.role,
      action: 'PIN_REVOKE',
      target_label: sessionId,
    });

    return sendJson(res, 200, { success: true, message: 'PIN sesi ujian berhasil dinonaktifkan.' });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal menonaktifkan sesi ujian.' });
  }
}

export async function handleExamVerifyPin(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  try {
    const body = await parseRequestBody(req);
    const inputPin = String(body?.pin || '').trim().toUpperCase();
    const employeeId = String(body?.employee_id || '').trim();
    const namaKru = String(body?.nama_kru || '').trim();
    if (!inputPin || inputPin.length < 4) {
      return sendJson(res, 400, { success: false, message: 'Masukkan PIN Sesi Ujian yang diberikan Trainer.' });
    }
    if (!employeeId || !namaKru) {
      return sendJson(res, 400, { success: false, message: 'Pilih nama kru dari daftar roster terlebih dahulu.' });
    }

    const nowMs = Date.now();
    const sessions = await readExamSessionsStore();
    const matched = sessions.find((s) => {
      if (!s?.is_active) return false;
      const expMs = s.expires_at ? new Date(s.expires_at).getTime() : 0;
      if (expMs && expMs < nowMs) return false;
      return verifyExamPin(inputPin, String(s.pin_hash || ''));
    });

    if (!matched) {
      return sendJson(res, 401, {
        success: false,
        message: 'PIN Sesi Ujian tidak valid, tidak aktif, atau sudah kedaluwarsa. Minta PIN terbaru ke Trainer.',
      });
    }

    const { pin_hash: _ph, ...safeSession } = matched;
    return sendJson(res, 200, {
      success: true,
      session: safeSession,
      verified_at: new Date().toISOString(),
    });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal memverifikasi PIN ujian.' });
  }
}

export async function handleExamSubmit(req: any, res: any) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate');
  try {
    const body = await parseRequestBody(req);
    const sessionId = String(body?.session_id || '').trim();
    const inputPin = String(body?.pin || '').trim().toUpperCase();
    const employeeId = String(body?.employee_id || '').trim();
    const examRecord = body?.exam_record && typeof body.exam_record === 'object' ? body.exam_record : null;

    if (!sessionId || !inputPin || !employeeId || !examRecord) {
      return sendJson(res, 400, {
        success: false,
        message: 'Data penyerahan ujian tidak lengkap (wajib menyertakan sesi PIN & ID kru).',
      });
    }

    const sessions = await readExamSessionsStore();
    const targetSession = sessions.find((s) => s.id === sessionId);
    if (!targetSession || !targetSession.is_active) {
      return sendJson(res, 403, { success: false, message: 'Sesi ujian sudah ditutup atau tidak ditemukan.' });
    }
    if (!verifyExamPin(inputPin, String(targetSession.pin_hash || ''))) {
      return sendJson(res, 403, { success: false, message: 'PIN sesi ujian tidak cocok.' });
    }

    const nowIso = new Date().toISOString();
    const startedAt = body?.started_at ? String(body.started_at) : nowIso;
    const finishedAt = body?.finished_at ? String(body.finished_at) : nowIso;
    const tabSwitchCount = Math.max(0, Math.floor(Number(body?.tab_switch_count || 0)));

    const attempt = {
      id: `att-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      session_id: sessionId,
      employee_id: employeeId,
      nama_kru: String(examRecord.nama_kru || '').trim(),
      outlet_id: examRecord.outlet_id || examRecord.kode_outlet || null,
      kode_outlet: String(examRecord.kode_outlet || '').trim(),
      divisi: String(examRecord.divisi || 'Kitchen').trim(),
      minggu_paket: String(examRecord.minggu || targetSession.minggu_paket || 'MINGGU_1'),
      started_at: startedAt,
      finished_at: finishedAt,
      tab_switch_count: tabSwitchCount,
      skor_pilihan_ganda: Number(examRecord.skor_pilihan_ganda || 0),
      skor_essay: Number(examRecord.skor_essay || 0),
      skor_akhir: Number(examRecord.skor_akhir_komposit || 0),
      status_kelulusan: String(examRecord.status_kelulusan || 'Remedial Terbimbing'),
      hasil_ujian_id: String(examRecord.id || `exam-${Date.now()}`),
      created_at: nowIso,
    };

    const enrichedRecord = {
      ...examRecord,
      employee_id: employeeId,
      kru_id: employeeId,
      exam_session_id: sessionId,
      started_at: startedAt,
      finished_at: finishedAt,
      jumlah_pindah_tab: tabSwitchCount,
      tab_switch_count: tabSwitchCount,
    };

    const store = readServerStore();
    store.exam_attempts = [attempt, ...(Array.isArray(store.exam_attempts) ? store.exam_attempts : [])].slice(0, 1000);
    store.hasil_ujian_mingguan = [
      enrichedRecord,
      ...(Array.isArray(store.hasil_ujian_mingguan) ? store.hasil_ujian_mingguan : []).filter(
        (r: any) => r?.id !== enrichedRecord.id
      ),
    ];
    writeServerStore(store);

    const supabase = getServerSupabase();
    if (supabase) {
      try {
        await supabase.from('exam_attempts').insert(attempt);
      } catch {}
      try {
        await supabase.from('hasil_ujian_mingguan').upsert(
          sanitizeRecordServerSide('hasil_ujian_mingguan', enrichedRecord),
          { onConflict: 'id' }
        );
      } catch {}
      try {
        await writeAppStoreKey(supabase, 'exam_attempts', store.exam_attempts);
        await writeAppStoreKey(supabase, 'hasil_ujian_mingguan', store.hasil_ujian_mingguan);
      } catch {}
    }

    return sendJson(res, 201, {
      success: true,
      attempt,
      record: enrichedRecord,
      message: 'Hasil ujian berhasil dicatat dan diverifikasi dengan sesi PIN.',
    });
  } catch (err: any) {
    return sendJson(res, 500, { success: false, message: err?.message || 'Gagal menyerahkan hasil ujian.' });
  }
}
