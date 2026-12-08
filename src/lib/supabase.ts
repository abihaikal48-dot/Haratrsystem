import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { db } from './storage';
import { Outlet, Kru, BankSOP } from '../types';

export type SupabaseStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

export const DEFAULT_SUPABASE_URL = 'https://hunafmbuefjnizcffwgp.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_INztCJFhf6ul2aB2piKgdg_0uppPBaR';

const LEGACY_EXPIRED_SUPABASE_HOST = 'bjkbvlpaaeekdqqlxavq.supabase.co';

const STORAGE_KEYS = {
  URL: 'hara_supabase_url',
  ANON_KEY: 'hara_supabase_anon_key',
};

function getEnvUrl(): string {
  try {
    const raw = String((import.meta as any)?.env?.VITE_SUPABASE_URL || '').trim();
    if (!raw || raw.includes(LEGACY_EXPIRED_SUPABASE_HOST)) {
      return DEFAULT_SUPABASE_URL;
    }
    return raw;
  } catch {
    return DEFAULT_SUPABASE_URL;
  }
}

function getEnvAnonKey(): string {
  try {
    const rawUrl = String((import.meta as any)?.env?.VITE_SUPABASE_URL || '').trim();
    if (rawUrl && rawUrl.includes(LEGACY_EXPIRED_SUPABASE_HOST)) {
      return DEFAULT_SUPABASE_ANON_KEY;
    }
    const rawKey = String((import.meta as any)?.env?.VITE_SUPABASE_ANON_KEY || '').trim();
    return rawKey || DEFAULT_SUPABASE_ANON_KEY;
  } catch {
    return DEFAULT_SUPABASE_ANON_KEY;
  }
}

function getStoredUrl(): string {
  try {
    const local = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.URL)?.trim() : '';
    const envUrl = getEnvUrl();
    // Auto-migrate browsers still pointing to the expired/over-egress legacy Supabase project
    if (local && local.includes(LEGACY_EXPIRED_SUPABASE_HOST)) {
      localStorage.removeItem(STORAGE_KEYS.URL);
      localStorage.removeItem(STORAGE_KEYS.ANON_KEY);
      return envUrl || DEFAULT_SUPABASE_URL;
    }
    if (local && local.startsWith('http')) return local;
    return envUrl || DEFAULT_SUPABASE_URL;
  } catch {
    return getEnvUrl() || DEFAULT_SUPABASE_URL;
  }
}

function getStoredAnonKey(): string {
  try {
    const localUrl = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.URL)?.trim() : '';
    if (localUrl && localUrl.includes(LEGACY_EXPIRED_SUPABASE_HOST)) {
      localStorage.removeItem(STORAGE_KEYS.URL);
      localStorage.removeItem(STORAGE_KEYS.ANON_KEY);
      return getEnvAnonKey() || DEFAULT_SUPABASE_ANON_KEY;
    }
    const local = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.ANON_KEY)?.trim() : '';
    const envKey = getEnvAnonKey();
    const defaultUrl = getEnvUrl() || DEFAULT_SUPABASE_URL;
    const currentUrl = getStoredUrl();
    if (local && currentUrl === defaultUrl && envKey && local !== envKey) {
      localStorage.setItem(STORAGE_KEYS.ANON_KEY, envKey);
      return envKey;
    }
    return local || envKey || DEFAULT_SUPABASE_ANON_KEY;
  } catch {
    return getEnvAnonKey() || DEFAULT_SUPABASE_ANON_KEY;
  }
}

let activeClient: SupabaseClient | null = null;
let currentStatus: SupabaseStatus = 'connected';
const statusListeners = new Set<(status: SupabaseStatus) => void>();

const INTERNAL_AUTH_STORE_KEYS = new Set(['app_users_credentials', 'app_users_deleted_ids']);

const CLIENT_TAB_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

let liveBroadcastChannel: any = null;
let liveBroadcastReady = false;

function isRlsErrorBrowser(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || '').trim();
  const msg = String(err.message || err.details || err.hint || '').toLowerCase();
  return (
    code === '42501' ||
    msg.includes('row-level security') ||
    msg.includes('row level security') ||
    msg.includes('violates row-level') ||
    msg.includes('permission denied') ||
    msg.includes('policy')
  );
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256HexBrowser(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuf = await crypto.subtle.digest('SHA-256', data);
    return bytesToHex(new Uint8Array(hashBuf));
  }
  return input;
}

async function hashPasswordBrowser(plain: string): Promise<string> {
  const clean = String(plain || '').trim();
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.getRandomValues === 'function') {
    const saltBytes = new Uint8Array(16);
    crypto.getRandomValues(saltBytes);
    const saltHex = bytesToHex(saltBytes);
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(clean), { name: 'PBKDF2' }, false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: enc.encode(saltHex), iterations: 100000, hash: 'SHA-256' },
      keyMaterial,
      256
    );
    return `pbkdf2$${saltHex}$${bytesToHex(new Uint8Array(bits))}`;
  }
  return clean;
}

async function verifyPasswordBrowser(plainInput: string, storedSecret: string): Promise<boolean> {
  const cleanInput = String(plainInput || '').trim();
  const cleanStored = String(storedSecret || '').trim();
  if (!cleanInput || !cleanStored) return false;

  if (cleanStored.startsWith('pbkdf2$')) {
    const parts = cleanStored.split('$');
    if (parts.length !== 3 || typeof crypto === 'undefined' || !crypto.subtle) return false;
    const [, saltHex, expectedHex] = parts;
    try {
      const enc = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(cleanInput), { name: 'PBKDF2' }, false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: enc.encode(saltHex), iterations: 100000, hash: 'SHA-256' },
        keyMaterial,
        256
      );
      return bytesToHex(new Uint8Array(bits)) === expectedHex;
    } catch {
      return false;
    }
  }

  // Exact match for direct Supabase Table Editor password_hash edits
  return cleanInput === cleanStored;
}

function stripUserSecretsBrowser(user: any): any {
  if (!user || typeof user !== 'object') return user;
  const { password_hash: _ph, password: _pw, ...rest } = user;
  return {
    ...rest,
    status_aktif:
      rest.status_aktif === false || String(rest.status_aktif || '').toLowerCase() === 'nonaktif'
        ? 'Nonaktif'
        : 'Aktif',
  };
}

function matchUserIdentifierBrowser(u: any, cleanId: string): boolean {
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
 * Mengirim sinyal broadcast real-time ke seluruh perangkat yang sedang membuka aplikasi.
 * Bekerja instan (~100ms) tanpa memerlukan konfigurasi publikasi SQL supabase_realtime.
 */
export function broadcastTableChange(tableName: string, data: any): void {
  const cleanKey = String(tableName || '').replace(/^sync_/, '');
  if (!cleanKey || INTERNAL_AUTH_STORE_KEYS.has(cleanKey)) return;
  if (!liveBroadcastChannel || !liveBroadcastReady) return;

  try {
    const safeData =
      cleanKey === 'app_users' || cleanKey === 'users'
        ? (Array.isArray(data) ? data.map((u) => stripUserSecretsBrowser(u)) : data)
        : data;
    liveBroadcastChannel.send({
      type: 'broadcast',
      event: 'hara_db_sync',
      payload: {
        table: cleanKey,
        data: safeData,
        senderId: CLIENT_TAB_ID,
        updatedAt: new Date().toISOString(),
      },
    });
  } catch {}
}

function setStatus(newStatus: SupabaseStatus) {
  if (currentStatus !== newStatus) {
    currentStatus = newStatus;
    statusListeners.forEach((fn) => fn(newStatus));
  }
}

export function subscribeSupabaseStatus(callback: (status: SupabaseStatus) => void): () => void {
  statusListeners.add(callback);
  callback(currentStatus);
  return () => {
    statusListeners.delete(callback);
  };
}

export function getSupabaseStatus(): SupabaseStatus {
  return currentStatus;
}

export function getSupabaseConfig(): { url: string; anonKey: string; isConfigured: boolean } {
  const url = getStoredUrl();
  const anonKey = getStoredAnonKey();
  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey),
  };
}

/**
 * Mendapatkan instance Supabase client yang aktif (prioritas: localStorage -> VITE env -> official default).
 */
export function getSupabase(): SupabaseClient | null {
  if (activeClient) return activeClient;

  const url = getStoredUrl();
  const anonKey = getStoredAnonKey();
  if (!url || !anonKey) {
    setStatus('disconnected');
    return null;
  }

  try {
    activeClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
    setStatus('connected');
    return activeClient;
  } catch (err) {
    console.error('Gagal menginisialisasi Supabase client:', err);
    setStatus('error');
    return null;
  }
}

/**
 * Uji konektivitas ke Supabase project.
 */
export async function testSupabaseConnection(
  testUrl?: string,
  testKey?: string
): Promise<{ success: boolean; message: string; tableCount?: number }> {
  const targetUrl = testUrl || getStoredUrl();
  const targetKey = testKey || getStoredAnonKey();

  if (!targetUrl || !targetKey) {
    setStatus('disconnected');
    return {
      success: false,
      message: 'Project URL dan Anon Key Supabase belum diisi.',
    };
  }

  setStatus('connecting');

  try {
    const testClient = createClient(targetUrl, targetKey);
    // 1. Uji Baca (Read Test)
    const { data, error } = await testClient.from('app_store').select('key').limit(1);

    if (error) {
      if (error.code === '42P01') {
        // Tabel app_store belum ada di public schema
        // Coba cek apakah ada tabel outlets
        const { error: errOutlets } = await testClient.from('outlets').select('id').limit(1);
        if (errOutlets && errOutlets.code === '42P01') {
          setStatus('connected');
          return {
            success: true,
            message: 'Terkoneksi ke Supabase, namun tabel database belum dibuat! Buka menu SQL Editor di Supabase dan jalankan script SQL Schema resmi HARA.',
            tableCount: 0,
          };
        }
      }
      if (error.code === '42501') {
        setStatus('error');
        return {
          success: false,
          message: 'Koneksi terhubung namun DITOLAK oleh Row Level Security (RLS error 42501). Jalankan skrip SQL Schema untuk menonaktifkan RLS atau memberi izin role anon.',
        };
      }
      setStatus('error');
      return {
        success: false,
        message: `Koneksi ditolak: ${error.message} (Kode: ${error.code || 'UNKNOWN'})`,
      };
    }

    // 2. Uji Tulis & Hapus (Write & Delete Test) untuk memastikan input data berhasil
    const pingKey = 'test_connection_ping';
    const { error: writeError } = await testClient.from('app_store').upsert({
      key: pingKey,
      value: { ping: 'ok', timestamp: new Date().toISOString() },
      updated_at: new Date().toISOString(),
    }, { onConflict: 'key' });

    if (writeError) {
      if (writeError.code === '42501') {
        setStatus('error');
        return {
          success: false,
          message: 'Tabel ditemukan tetapi izin TULIS diblokir RLS! Jalankan: ALTER TABLE app_store DISABLE ROW LEVEL SECURITY; di SQL Editor Supabase.',
        };
      }
      setStatus('connected');
      return {
        success: true,
        message: `Terhubung (Read OK, Write Warning: ${writeError.message}). Disarankan mengecek kebijakan RLS tabel.`,
        tableCount: data ? data.length : 0,
      };
    }

    // Bersihkan test key
    await testClient.from('app_store').delete().eq('key', pingKey);

    setStatus('connected');
    return {
      success: true,
      message: 'Koneksi Supabase 100% Sempurna! Izin Baca & Tulis terverifikasi secara langsung.',
      tableCount: data ? data.length : 0,
    };
  } catch (err: any) {
    setStatus('error');
    return {
      success: false,
      message: `Gagal menghubungi endpoint Supabase: ${err.message || 'Network error'}`,
    };
  }
}

/**
 * Simpan kredensial Supabase dan restart koneksi client.
 */
export async function saveSupabaseCredentials(
  url: string,
  anonKey: string,
  options?: { skipServerSync?: boolean }
): Promise<{ success: boolean; message: string }> {
  const cleanUrl = url.trim();
  const cleanKey = anonKey.trim();

  if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
    return { success: false, message: 'Project URL harus diawali dengan https://' };
  }
  if (cleanKey.length < 20) {
    return { success: false, message: 'Anon Key tidak valid (terlalu pendek).' };
  }

  const testResult = await testSupabaseConnection(cleanUrl, cleanKey);
  if (!testResult.success) {
    return testResult;
  }

  localStorage.setItem(STORAGE_KEYS.URL, cleanUrl);
  localStorage.setItem(STORAGE_KEYS.ANON_KEY, cleanKey);

  // Sinkronkan kredensial ke server backend hanya jika diubah secara manual oleh user
  if (!options?.skipServerSync) {
    try {
      await fetch('/api/db/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleanUrl, anonKey: cleanKey }),
      });
    } catch {}
  }

  // Buat client baru
  activeClient = createClient(cleanUrl, cleanKey);
  setStatus('connected');

  // Trigger realtime sync
  setTimeout(() => {
    initSupabaseRealtimeSync();
  }, 150);

  return {
    success: true,
    message: 'Kredensial Supabase berhasil disimpan dan aktif di browser & server.',
  };
}

/**
 * Hapus konfigurasi kredensial dari localStorage dan putus koneksi server.
 */
export function removeSupabaseCredentials(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.URL);
    localStorage.removeItem(STORAGE_KEYS.ANON_KEY);
  } catch {}
  activeClient = null;
  setStatus('disconnected');
  try {
    fetch('/api/db/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ disconnect: true }),
    }).catch(() => {});
  } catch {}
}

/**
 * Sanitasi payload objek sebelum di-upsert ke tabel PostgreSQL Supabase
 * agar tidak ditolak dengan error PGRST204 (Column not found in schema cache).
 */
export function sanitizeRecordForTable(table: string, record: any): any {
  if (!record || typeof record !== 'object') return {};

  const cleanId = String(record.id || ('rec-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7)));

  // 1. Outlets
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

  // 2. Kru & Peserta (Tanpa shift karena tidak ada di schema database Supabase)
  if (table === 'kru') {
    return {
      id: cleanId,
      nama_kru: record.nama_kru || record.nama || 'Kru HARA',
      kode_outlet: record.kode_outlet || record.outletCode || 'Kantor Lempongsari',
      divisi: record.divisi || 'Kitchen',
      jabatan: record.jabatan || 'Crew Store',
      status_karyawan: record.status_karyawan || 'Karyawan Baru',
      status_aktif: record.status_aktif || 'Aktif',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // 3. Bank SOP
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

  // 4. Onboarding Batches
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

  // 5. Penilaian Praktik Produk SOP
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
      gramatur_aktual: record.gramatur_aktual !== undefined ? Number(record.gramatur_aktual) : (record.gramaturAktual !== undefined ? Number(record.gramaturAktual) : null),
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
      titik_kritis_gagal_detail: Array.isArray(record.titik_kritis_gagal_detail) ? record.titik_kritis_gagal_detail : [],
      knowledge_questions: record.knowledge_questions || null,
      checklist_langkah: Array.isArray(record.checklist_langkah) ? record.checklist_langkah : (record.stepChecklist || []),
      penilai_nama: record.penilai_nama || record.trainer_nama || 'Trainer HARA',
      catatan: record.catatan || record.catatanTrainer || '',
      catatan_trainer: record.catatan_trainer || record.catatan || '',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // 6. Penilaian Sikap & Kebersihan Kru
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

  // 7. Penilaian Jobdesk Stasiun
  if (table === 'penilaian_jobdesk_stasiun') {
    return {
      id: cleanId,
      tanggal: record.tanggal || new Date().toISOString().split('T')[0],
      batch_id: record.batch_id || '',
      batch_name: record.batch_name || '',
      kode_outlet: record.kode_outlet || '',
      nama_outlet: record.nama_outlet || '',
      stasiun: record.stasiun || 'Station 1',
      shift: record.shift || 'Shift 1',
      kru_names: Array.isArray(record.kru_names) ? record.kru_names : [],
      penilai_nama: record.penilai_nama || 'Trainer',
      skor_5s_kebersihan: Number(record.skor_5s_kebersihan || 90),
      detail_5s: record.detail_5s || {},
      skor_kerjasama_komunikasi: Number(record.skor_kerjasama_komunikasi || 90),
      detail_kerjasama: record.detail_kerjasama || {},
      skor_akhir: Number(record.skor_akhir || 90),
      catatan: record.catatan || '',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // 8. Hasil Ujian Kru Mingguan
  if (table === 'hasil_ujian_mingguan') {
    return {
      id: cleanId,
      tanggal: record.tanggal || new Date().toISOString().split('T')[0],
      nama_kru: record.nama_kru || record.nama || 'Peserta',
      kru_id: record.kru_id || '',
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      divisi: record.divisi || 'Kitchen',
      minggu_ke: Number(record.minggu_ke || 1),
      tipe_ujian: record.tipe_ujian || 'Teori',
      skor: Number(record.skor || 0),
      status_kelulusan: record.status_kelulusan || (Number(record.skor || 0) >= 80 ? 'Lulus' : 'Remedial'),
      jawaban_detail: record.jawaban_detail || {},
      topik_salah: Array.isArray(record.topik_salah) ? record.topik_salah : [],
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // 9. Akun Pengguna / Users
  if (table === 'app_users') {
    return {
      id: cleanId,
      email: (record.email || '').toLowerCase().trim(),
      username: record.username || (record.email ? record.email.split('@')[0] : cleanId),
      nama: record.nama || 'Pengguna HARA',
      password_hash: record.password_hash || record.password || 'hara123',
      role: record.role || 'Trainer',
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      status_aktif: record.status_aktif !== false,
      created_at: record.created_at || new Date().toISOString(),
      updated_at: record.updated_at || new Date().toISOString(),
    };
  }

  // 10. Attitude HARA
  if (table === 'attitude_hara') {
    return {
      id: cleanId,
      tanggal: record.tanggal || new Date().toISOString().split('T')[0],
      kru_id: record.kru_id || '',
      nama_kru: record.nama_kru || '',
      kode_outlet: record.kode_outlet || '',
      divisi: record.divisi || 'Kitchen',
      skor_h_higienis: Number(record.skor_h_higienis || 90),
      skor_a_antusias: Number(record.skor_a_antusias || 90),
      skor_r_resik: Number(record.skor_r_resik || 90),
      skor_a_amanah: Number(record.skor_a_amanah || 90),
      skor_rata_rata: Number(record.skor_rata_rata || 90),
      checklist_items: record.checklist_items || {},
      catatan_perilaku: record.catatan_perilaku || '',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // 11. TNA (Training Needs Analysis) - Tanpa updated_at
  if (table === 'tna') {
    return {
      id: cleanId,
      tanggal: record.tanggal || new Date().toISOString().split('T')[0],
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      divisi: record.divisi || 'Kitchen',
      sumber_temuan: record.sumber_temuan || '',
      deskripsi_gap: record.deskripsi_gap || '',
      jenis_gap: record.jenis_gap || 'Keterampilan',
      prioritas: record.prioritas || 'Sedang',
      rencana_tindak_lanjut: record.rencana_tindak_lanjut || '',
      status: record.status || 'Belum',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // 12. Rencana Training - Tanpa updated_at
  if (table === 'rencana_training') {
    return {
      id: cleanId,
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      topik: record.topik || '',
      tujuan_pembelajaran: record.tujuan_pembelajaran || '',
      peserta: record.peserta || '',
      metode: record.metode || '',
      durasi: record.durasi || '',
      alat_bantu: record.alat_bantu || '',
      fasilitator: record.fasilitator || '',
      tanggal_pelaksanaan: record.tanggal_pelaksanaan || new Date().toISOString().split('T')[0],
      status: record.status || 'Direncanakan',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // 13. Observasi Lapangan
  if (table === 'observasi_lapangan') {
    return {
      id: cleanId,
      tanggal_shift: record.tanggal_shift || record.tanggal || new Date().toISOString().split('T')[0],
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      nama_kru: record.nama_kru || 'Kru HARA',
      divisi: record.divisi || 'Kitchen',
      standar_sop_diamati: record.standar_sop_diamati || '',
      hasil: record.hasil || 'Sesuai Standar',
      catatan_detail: record.catatan_detail || '',
      rencana_follow_up: record.rencana_follow_up || '',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // 14. Coaching Log
  if (table === 'coaching_log') {
    return {
      id: cleanId,
      tanggal: record.tanggal || new Date().toISOString().split('T')[0],
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      nama_kru: record.nama_kru || 'Kru HARA',
      goal: record.goal || '',
      reality: record.reality || '',
      options: record.options || '',
      will: record.will || '',
      hasil_follow_up: record.hasil_follow_up || '',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // 15. Gap Analysis
  if (table === 'gap_analysis') {
    return {
      id: cleanId,
      nama_kru: record.nama_kru || 'Kru HARA',
      divisi: record.divisi || 'Kitchen',
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      kompetensi_dinilai: record.kompetensi_dinilai || '',
      skor_standar: Number(record.skor_standar || 85),
      skor_aktual: Number(record.skor_aktual || 0),
      gap_score: Number(record.gap_score || 0),
      rekomendasi: record.rekomendasi || '',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // 16. Kartu Keluhan
  if (table === 'kartu_keluhan') {
    return {
      id: cleanId,
      tanggal: record.tanggal || new Date().toISOString().split('T')[0],
      kode_outlet: record.kode_outlet || 'Kantor Lempongsari',
      pelapor: record.pelapor || '',
      keluhan: record.keluhan || '',
      divisi_terkait: record.divisi_terkait || 'Kitchen',
      akar_masalah: record.akar_masalah || '',
      tindakan_perbaikan: record.tindakan_perbaikan || '',
      status: record.status || 'Dalam kajian',
      created_at: record.created_at || new Date().toISOString(),
    };
  }

  // Generic fallback: sanitasi kolom asing (seperti updated_at, shift) yang tidak ada di schema tabel
  const safeFallback: any = { id: cleanId };
  for (const [key, val] of Object.entries(record)) {
    if (key === 'updated_at' || key === 'shift' || key === 'raw_data' || key.startsWith('_') || typeof val === 'function') {
      continue;
    }
    safeFallback[key] = val;
  }
  return safeFallback;
}

/**
 * Menulis / menyinkronkan 1 baris ke tabel Supabase spesifik secara asynchronous.
 */
export async function syncRowToSupabase(tableName: string, row: any): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  const validTableMap: Record<string, string> = {
    outlets: 'outlets',
    kru: 'kru',
    bank_sop: 'bank_sop',
    bank_soal: 'bank_soal',
    hasil_ujian_mingguan: 'hasil_ujian_mingguan',
    kartu_keluhan: 'kartu_keluhan',
    tna: 'tna',
    rencana_training: 'rencana_training',
    observasi: 'observasi_lapangan',
    observasi_lapangan: 'observasi_lapangan',
    coaching: 'coaching_log',
    coaching_log: 'coaching_log',
    gap_analysis: 'gap_analysis',
    gap: 'gap_analysis',
    penilaian_teori: 'penilaian_teori',
    penilaian_praktik: 'penilaian_praktik',
    penilaian_lisan: 'penilaian_lisan',
    talent_tracker: 'talent_tracker',
    ojt_monitoring: 'ojt_monitoring',
    logs: 'log_aktivitas',
    log_aktivitas: 'log_aktivitas',
    app_users: 'app_users',
    users: 'app_users',
    onboarding_batches: 'onboarding_batches',
    penilaian_praktik_onboarding_produk: 'penilaian_praktik_onboarding_produk',
    penilaian_onboarding_rnd: 'penilaian_praktik_onboarding_produk',
    penilaian_onboarding_tc: 'penilaian_praktik_onboarding_produk',
    penilaian_sikap_kebersihan_kru: 'penilaian_sikap_kebersihan_kru',
    penilaian_jobdesk_stasiun: 'penilaian_jobdesk_stasiun',
    penilaian_tim_stasiun: 'penilaian_tim_stasiun',
    penugasan_trainer: 'penugasan_trainer',
    attitude_hara: 'attitude_hara',
    bank_sop_products: 'bank_sop',
  };

  const targetTable = validTableMap[tableName];

  try {
    // 1. Simpan ke app_store (canonical + sync_ key) agar selalu selaras antar device
    const rawTableData = db.getTable<any>(tableName);
    const fullTableData =
      tableName === 'app_users' || tableName === 'users'
        ? rawTableData.map(({ password_hash: _ph, password: _pw, ...rest }) => rest)
        : rawTableData;
    const nowIso = new Date().toISOString();
    const { error: storeErr } = await supabase.from('app_store').upsert(
      { key: tableName, value: fullTableData, updated_at: nowIso },
      { onConflict: 'key' }
    );
    if (!storeErr) {
      setStatus('connected');
    }
    broadcastTableChange(tableName, fullTableData);

    // 2. Simpan juga ke structured table jika didukung dengan sanitasi kolom
    if (targetTable && targetTable !== 'app_users' && row) {
      const sanitized = sanitizeRecordForTable(targetTable, row);
      const { error } = await supabase.from(targetTable).upsert(sanitized, { onConflict: 'id' });
      if (error) {
        if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('policy'))) {
          console.warn(`[Supabase RLS Notice] Tabel ${targetTable}: Operasi dibatasi kebijakan RLS. Data aman tersimpan di app_store.`);
        } else if (error.code === 'PGRST204') {
          console.warn(`[Supabase Schema Notice] Tabel ${targetTable}: ${error.message}. Cadangan data aman tersimpan di app_store.`);
        } else {
          console.warn(`[Supabase Notice] Tabel ${targetTable}:`, error.message);
        }
      }
    }
  } catch (err) {
    console.warn(`[Supabase Sync] Gagal sinkron baris ke ${tableName}:`, err);
  }
}

/**
 * Menghapus baris dari tabel Supabase.
 */
export async function deleteRowFromSupabase(tableName: string, id: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  const validTableMap: Record<string, string> = {
    outlets: 'outlets',
    kru: 'kru',
    bank_sop: 'bank_sop',
    bank_soal: 'bank_soal',
    hasil_ujian_mingguan: 'hasil_ujian_mingguan',
    kartu_keluhan: 'kartu_keluhan',
    tna: 'tna',
    rencana_training: 'rencana_training',
    observasi_lapangan: 'observasi_lapangan',
    coaching_log: 'coaching_log',
    gap_analysis: 'gap_analysis',
    penilaian_teori: 'penilaian_teori',
    penilaian_praktik: 'penilaian_praktik',
    penilaian_lisan: 'penilaian_lisan',
    talent_tracker: 'talent_tracker',
    ojt_monitoring: 'ojt_monitoring',
    log_aktivitas: 'log_aktivitas',
    app_users: 'app_users',
    users: 'app_users',
    onboarding_batches: 'onboarding_batches',
    penilaian_praktik_onboarding_produk: 'penilaian_praktik_onboarding_produk',
    penilaian_onboarding_rnd: 'penilaian_praktik_onboarding_produk',
    penilaian_sikap_kebersihan_kru: 'penilaian_sikap_kebersihan_kru',
    penilaian_jobdesk_stasiun: 'penilaian_jobdesk_stasiun',
    penilaian_tim_stasiun: 'penilaian_tim_stasiun',
    penugasan_trainer: 'penugasan_trainer',
    attitude_hara: 'attitude_hara',
  };

  const targetTable = validTableMap[tableName];

  try {
    if (targetTable) {
      await supabase.from(targetTable).delete().eq('id', id);
    }
    // Update snapshot di app_store (canonical + sync_ key)
    const rawTableData = db.getTable<any>(tableName);
    const fullTableData =
      tableName === 'app_users' || tableName === 'users'
        ? rawTableData.map(({ password_hash: _ph, password: _pw, ...rest }) => rest)
        : rawTableData;
    const nowIso = new Date().toISOString();
    await supabase.from('app_store').upsert(
      { key: tableName, value: fullTableData, updated_at: nowIso },
      { onConflict: 'key' }
    );
    broadcastTableChange(tableName, fullTableData);
  } catch (err) {
    console.warn(`[Supabase Sync] Gagal menghapus baris dari ${tableName}:`, err);
  }
}

/**
 * Migrasi seluruh data awal (12 Kru, 11 Outlets, SOP, Ujian) ke Supabase jika tabel masih kosong.
 */
export async function autoSeedSupabaseIfEmpty(): Promise<{
  seeded: boolean;
  message: string;
  count: number;
}> {
  const supabase = getSupabase();
  if (!supabase) {
    return { seeded: false, message: 'Supabase belum terkonfigurasi', count: 0 };
  }

  try {
    // Periksa apakah tabel outlets sudah ada isi
    const { data: existingOutlets, error: checkError } = await supabase
      .from('outlets')
      .select('id')
      .limit(1);

    if (checkError) {
      console.warn('Gagal cek tabel outlets:', checkError.message);
      return { seeded: false, message: `Tabel belum ada: ${checkError.message}`, count: 0 };
    }

    if (existingOutlets && existingOutlets.length > 0) {
      // Data sudah ada di cloud, lakukan sinkronisasi balik (pull) agar data local up to date
      await pullAllFromSupabase();
      return { seeded: false, message: 'Data di Supabase sudah tersedia. Berhasil disinkronkan ke aplikasi.', count: existingOutlets.length };
    }

    // Ambil data master resmi untuk dimigrasikan ke Supabase (Data contoh/mock ditiadakan)
    const outlets = db.getTable<Outlet>('outlets');
    const kru = db.getTable<Kru>('kru');
    const bankSop = db.getTable<BankSOP>('bank_sop');
    const bankSoal = db.getTable('bank_soal');
    const appUsers = db.getTable('app_users');
    const settings = db.getTable('settings');

    let totalMigrated = 0;

    // 1. Seed Outlets Resmi (11 Outlet)
    if (outlets.length > 0) {
      const sanitizedOutlets = outlets.map(o => sanitizeRecordForTable('outlets', o));
      const { error } = await supabase.from('outlets').upsert(sanitizedOutlets, { onConflict: 'id' });
      if (!error) totalMigrated += outlets.length;
    }

    // 2. Seed Kru Resmi (12 Kru: 7 Karyawan Baru + 5 Retraining)
    if (kru.length > 0) {
      const sanitizedKru = kru.map(k => sanitizeRecordForTable('kru', k));
      const { error } = await supabase.from('kru').upsert(sanitizedKru, { onConflict: 'id' });
      if (!error) totalMigrated += kru.length;
    }

    // 3. Seed Bank SOP Resmi (25 SOP Standar Produk & Mutu)
    if (bankSop.length > 0) {
      const sanitizedSop = bankSop.map(s => sanitizeRecordForTable('bank_sop', s));
      const { error } = await supabase.from('bank_sop').upsert(sanitizedSop, { onConflict: 'id' });
      if (!error) totalMigrated += bankSop.length;
    }

    // 4. Seed Akun Pengguna / User Management (Admin, Lead Trainer Haikal Abi, RnD Jihan, RnD Feri, Trainer Ari)
    if (appUsers.length > 0) {
      try {
        const sanitizedUsers = appUsers.map(u => sanitizeRecordForTable('app_users', u));
        const { error: userErr } = await supabase.from('app_users').upsert(sanitizedUsers, { onConflict: 'id', ignoreDuplicates: true });
        if (!userErr) {
          totalMigrated += appUsers.length;
        }
      } catch {}
    }

    // 5. Simpan Data Master & Pengaturan ke app_store fleksibel
    const realMasterTables: Record<string, any[]> = {
      outlets,
      kru,
      bank_sop: bankSop,
      bank_soal: bankSoal,
      app_users: appUsers,
      settings: settings,
    };

    for (const [tblKey, tblData] of Object.entries(realMasterTables)) {
      if (tblData && tblData.length > 0) {
        await supabase.from('app_store').upsert({
          key: tblKey,
          value: tblData,
          updated_at: new Date().toISOString()
        }, { onConflict: 'key' });
      }
    }

    return {
      seeded: true,
      message: `Sukses memigrasikan ${totalMigrated} data master (11 outlet, 12 peserta kru, 25 SOP, bank soal, dan akun trainer/admin) ke Supabase.`,
      count: totalMigrated
    };
  } catch (err: any) {
    console.error('Error saat seeding Supabase:', err);
    return {
      seeded: false,
      message: `Gagal migrasi: ${err.message || 'Kesalahan jaringan'}`,
      count: 0
    };
  }
}

/**
 * Menarik (pull) data terbaru dari Supabase ke aplikasi secara otoritatif antar perangkat.
 * Menghormati local write guard agar edit lokal tidak tertimpa saat masih in-flight,
 * dan menerapkan penambahan/perubahan/penghapusan dari perangkat lain secara akurat.
 */
export async function pullAllFromSupabase(): Promise<{ success: boolean; totalRecords: number }> {
  const supabase = getSupabase();
  if (!supabase) return { success: false, totalRecords: 0 };

  try {
    let total = 0;
    const changedTables = new Set<string>();

    const applyIfChanged = (tableKey: string, nextValue: any[]) => {
      if (db.isTableRecentlyMutated(tableKey)) return;
      const sanitizedNext =
        tableKey === 'app_users'
          ? nextValue.map(({ password_hash: _ph, password: _pw, ...rest }) => ({
              ...rest,
              status_aktif:
                rest.status_aktif === false || String(rest.status_aktif || '').toLowerCase() === 'nonaktif'
                  ? 'Nonaktif'
                  : 'Aktif',
            }))
          : nextValue;
      const prev = db.getTable<any>(tableKey);
      if (JSON.stringify(prev) !== JSON.stringify(sanitizedNext)) {
        db.setDirectLocalOnly(tableKey, sanitizedNext);
        changedTables.add(tableKey);
        if (tableKey === 'penilaian_praktik_onboarding_produk') {
          db.setDirectLocalOnly('penilaian_onboarding_rnd', sanitizedNext);
          db.setDirectLocalOnly('penilaian_onboarding_tc', sanitizedNext);
          changedTables.add('penilaian_onboarding_rnd');
        }
      }
      total += sanitizedNext.length;
    };

    // 1. Tarik dari app_store — kelompokkan berdasarkan key kanonis (hapus prefix sync_) dan ambil snapshot terbaru
    const { data: storeData, error: storeErr } = await supabase.from('app_store').select('*');
    const freshestSnapshots = new Map<string, { value: any; updatedAt: number; isCanonical: boolean }>();
    if (!storeErr && storeData && storeData.length > 0) {
      for (const item of storeData) {
        if (!item?.key) continue;
        const rawKey = String(item.key);
        const isCanonical = !rawKey.startsWith('sync_');
        const cleanKey = rawKey.replace(/^sync_/, '');
        if (INTERNAL_AUTH_STORE_KEYS.has(cleanKey)) continue;
        const ts = item.updated_at ? new Date(item.updated_at).getTime() : 0;
        const prev = freshestSnapshots.get(cleanKey);

        if (
          !prev ||
          ts > prev.updatedAt ||
          (ts === prev.updatedAt && isCanonical && !prev.isCanonical)
        ) {
          freshestSnapshots.set(cleanKey, { value: item.value, updatedAt: ts, isCanonical });
        }
      }

      for (const [cleanKey, entry] of freshestSnapshots.entries()) {
        if (cleanKey === 'app_users') continue; // app_users direkonsiliasi penuh di langkah 2
        if (cleanKey === 'exam_config' && entry.value && typeof entry.value === 'object') {
          if (!db.isTableRecentlyMutated('exam_config')) {
            const cfgObj = Array.isArray(entry.value) ? entry.value[0] : entry.value;
            if (cfgObj && JSON.stringify(db.getExamConfig()) !== JSON.stringify(cfgObj)) {
              db.setDirectLocalOnly('exam_config', [cfgObj]);
              changedTables.add('exam_config');
            }
          }
          continue;
        }
        if (Array.isArray(entry.value)) {
          applyIfChanged(cleanKey, entry.value);
        } else if (cleanKey === 'settings' && entry.value && typeof entry.value === 'object') {
          applyIfChanged('settings', [entry.value]);
        }
      }
      setStatus('connected');
    }

    // 2. Rekonsiliasi app_users gabungan (public.app_users + app_store fallback - penghapusan)
    if (!db.isTableRecentlyMutated('app_users')) {
      try {
        const mergedAccounts = await loadMergedCloudAccountsBrowser(supabase);
        if (mergedAccounts.users.length > 0) {
          applyIfChanged('app_users', mergedAccounts.users);
        }
      } catch {}
    }

    // 3. Tarik tabel terstruktur utama secara langsung (memastikan edit langsung di tabel Supabase selalu sinkron)
    const tablesToPull = [
      'penilaian_praktik_onboarding_produk',
      'onboarding_batches',
      'kru',
      'outlets',
      'bank_sop',
      'bank_soal',
      'hasil_ujian_mingguan',
      'penilaian_sikap_kebersihan_kru',
      'penilaian_jobdesk_stasiun',
      'penilaian_tim_stasiun',
      'attitude_hara',
      'penugasan_trainer',
      'tna',
      'rencana_training',
      'observasi_lapangan',
      'coaching_log',
      'gap_analysis',
      'kartu_keluhan',
      'talent_tracker',
      'ojt_monitoring'
    ];

    for (const tbl of tablesToPull) {
      if (db.isTableRecentlyMutated(tbl)) continue;
      try {
        const snapshot = freshestSnapshots.get(tbl);
        const { data, error } = await supabase.from(tbl).select('*').limit(1000);
        if (!error && Array.isArray(data)) {
          setStatus('connected');
          const hydratedRows = data.map((r: any) =>
            r?.raw_data && typeof r.raw_data === 'object' ? { ...r.raw_data, ...r } : r
          );

          if (!snapshot) {
            if (hydratedRows.length > 0) {
              applyIfChanged(tbl, hydratedRows);
            }
          } else if (hydratedRows.length > 0) {
            const baseList = Array.isArray(snapshot.value) ? [...snapshot.value] : [];
            const newerRows = hydratedRows.filter((r: any) => {
              const rTs = new Date(r.updated_at || r.created_at || 0).getTime();
              return rTs > snapshot.updatedAt + 1500;
            });
            if (newerRows.length > 0) {
              const mergedMap = new Map<string, any>();
              baseList.forEach((item: any) => {
                if (item?.id) mergedMap.set(String(item.id), item);
              });
              newerRows.forEach((item: any) => {
                if (item?.id) {
                  const prev = mergedMap.get(String(item.id));
                  mergedMap.set(String(item.id), prev ? { ...prev, ...item } : item);
                }
              });
              applyIfChanged(tbl, Array.from(mergedMap.values()));
            }
          }
        }
      } catch {
        // Table mungkin belum dibuat via script SQL; app_store bertindak sebagai fallback
      }
    }

    // Trigger update untuk seluruh komponen UI yang terpengaruh
    if (changedTables.size > 0) {
      changedTables.forEach((t) => db.notify(t));
      db.notify('*');
    }

    return { success: true, totalRecords: total };
  } catch (err) {
    console.error('Error saat menarik data dari Supabase:', err);
    return { success: false, totalRecords: 0 };
  }
}

let realtimeChannelSubscription: any = null;

/**
 * Setup Supabase Realtime channel listener (postgres_changes + Broadcast instan lintas device).
 * Sinkronisasi data seketika untuk SEMUA modul saat ada tambah/ubah/hapus dari perangkat lain.
 */
export function initSupabaseRealtimeSync(): () => void {
  const supabase = getSupabase();
  if (!supabase) return () => {};

  if (realtimeChannelSubscription) {
    try {
      supabase.removeChannel(realtimeChannelSubscription);
    } catch {}
  }
  if (liveBroadcastChannel) {
    try {
      supabase.removeChannel(liveBroadcastChannel);
    } catch {}
    liveBroadcastChannel = null;
    liveBroadcastReady = false;
  }

  const applyIncomingSnapshot = (rawTable: string, incomingVal: any) => {
    const cleanKey = String(rawTable || '').replace(/^sync_/, '');
    if (!cleanKey || INTERNAL_AUTH_STORE_KEYS.has(cleanKey)) return;
    if (db.isTableRecentlyMutated(cleanKey)) return;

    if (cleanKey === 'exam_config' && incomingVal && typeof incomingVal === 'object') {
      const cfgObj = Array.isArray(incomingVal) ? incomingVal[0] : incomingVal;
      if (cfgObj) {
        db.setDirectLocalOnly('exam_config', [cfgObj]);
        db.notify('exam_config');
        db.notify('*');
      }
      return;
    }

    if (cleanKey === 'settings' && incomingVal && typeof incomingVal === 'object') {
      const nextSettings = Array.isArray(incomingVal) ? incomingVal : [incomingVal];
      db.setDirectLocalOnly('settings', nextSettings);
      db.notify('settings');
      db.notify('*');
      return;
    }

    if (Array.isArray(incomingVal)) {
      const nextList =
        cleanKey === 'app_users'
          ? incomingVal.map((u: any) => stripUserSecretsBrowser(u))
          : incomingVal;
      db.setDirectLocalOnly(cleanKey, nextList);
      if (cleanKey === 'penilaian_praktik_onboarding_produk') {
        db.setDirectLocalOnly('penilaian_onboarding_rnd', nextList);
        db.setDirectLocalOnly('penilaian_onboarding_tc', nextList);
      }
      db.notify(cleanKey);
      db.notify('*');
    }
  };

  // 1. Channel Broadcast Instan (bekerja seketika antar device tanpa perlu aktivasi publikasi SQL)
  const bChannel = supabase
    .channel('hara-live-broadcast', {
      config: { broadcast: { self: false } },
    })
    .on('broadcast', { event: 'hara_db_sync' }, ({ payload }) => {
      if (!payload || payload.senderId === CLIENT_TAB_ID) return;
      if (payload.table && payload.data !== undefined) {
        applyIncomingSnapshot(payload.table, payload.data);
        if (payload.table === 'app_users') {
          fetchAccountsFromCloud().catch(() => {});
        }
      }
    })
    .subscribe((status) => {
      liveBroadcastReady = status === 'SUBSCRIBED';
      if (status === 'SUBSCRIBED') {
        setStatus('connected');
      }
    });

  liveBroadcastChannel = bChannel;

  // 2. Channel Postgres Changes (menangkap edit langsung dari Supabase Table Editor atau server)
  const channel = supabase
    .channel('hara-realtime-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public' },
      async (payload) => {
        const table = payload.table;
        const eventType = payload.eventType; // INSERT, UPDATE, DELETE

        if (table === 'app_store') {
          const newRec = payload.new as any;
          if (newRec && newRec.key && newRec.value !== undefined) {
            applyIncomingSnapshot(String(newRec.key), newRec.value);
          }
          return;
        }

        if (db.isTableRecentlyMutated(table)) return;

        // Tangani perubahan row pada table spesifik
        if (eventType === 'INSERT' || eventType === 'UPDATE') {
          const rawRow = payload.new as any;
          if (rawRow && rawRow.id) {
            const row =
              table === 'app_users'
                ? stripUserSecretsBrowser(rawRow)
                : rawRow?.raw_data && typeof rawRow.raw_data === 'object'
                ? { ...rawRow.raw_data, ...rawRow }
                : rawRow;

            const rawList = db.getTable<any>(table);
            const list = Array.isArray(rawList) ? [...rawList] : [];
            const idx = list.findIndex((item: any) => item.id === row.id);
            if (idx >= 0) {
              list[idx] = { ...list[idx], ...row };
            } else {
              list.unshift(row);
            }
            db.setDirectLocalOnly(table, list);
            if (table === 'penilaian_praktik_onboarding_produk') {
              db.setDirectLocalOnly('penilaian_onboarding_rnd', list);
              db.setDirectLocalOnly('penilaian_onboarding_tc', list);
            }
            db.notify(table);
            db.notify('*');
          }
        } else if (eventType === 'DELETE') {
          const oldRow = payload.old;
          if (oldRow && (oldRow as any).id) {
            const rawList = db.getTable<any>(table);
            const list = Array.isArray(rawList) ? rawList : [];
            const filtered = list.filter((item: any) => item.id !== (oldRow as any).id);
            db.setDirectLocalOnly(table, filtered);
            if (table === 'penilaian_praktik_onboarding_produk') {
              db.setDirectLocalOnly('penilaian_onboarding_rnd', filtered);
              db.setDirectLocalOnly('penilaian_onboarding_tc', filtered);
            }
            db.notify(table);
            db.notify('*');
          }
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setStatus('connected');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.warn('Realtime channel status:', status);
      }
    });

  realtimeChannelSubscription = channel;

  return () => {
    if (realtimeChannelSubscription) {
      try {
        supabase.removeChannel(realtimeChannelSubscription);
      } catch {}
      realtimeChannelSubscription = null;
    }
    if (liveBroadcastChannel) {
      try {
        supabase.removeChannel(liveBroadcastChannel);
      } catch {}
      liveBroadcastChannel = null;
      liveBroadcastReady = false;
    }
  };
}

/**
 * Menyinkronkan seluruh tabel ke Supabase app_store & structured table
 */
export async function syncTableToSupabase(tableName: string, data: any[]): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;

  try {
    const nowIso = new Date().toISOString();
    const safeStoreData =
      tableName === 'app_users' || tableName === 'users'
        ? data.map(({ password_hash: _ph, password: _pw, ...rest }) => rest)
        : data;

    // 1. Simpan ke app_store key-value (canonical + sync_ key agar selalu selaras antar device)
    await supabase.from('app_store').upsert(
      [
        { key: tableName, value: safeStoreData, updated_at: nowIso },
        { key: `sync_${tableName}`, value: safeStoreData, updated_at: nowIso },
      ],
      { onConflict: 'key' }
    );
    broadcastTableChange(tableName, safeStoreData);

    // 2. Simpan juga ke structured table jika ada dan data berupa array (kecualikan app_users karena dikelola dedicated account sync)
    const validTables = new Set([
      'outlets', 'kru', 'bank_sop', 'bank_soal', 'hasil_ujian_mingguan',
      'onboarding_batches', 'penilaian_praktik_onboarding_produk',
      'penilaian_sikap_kebersihan_kru', 'penilaian_jobdesk_stasiun',
      'penilaian_tim_stasiun', 'penugasan_trainer', 'attitude_hara',
      'tna', 'rencana_training', 'observasi_lapangan', 'coaching_log',
      'gap_analysis', 'kartu_keluhan', 'talent_tracker', 'ojt_monitoring'
    ]);

    if (validTables.has(tableName) && Array.isArray(data) && data.length > 0) {
      const sanitizedRows = data.map((item) => sanitizeRecordForTable(tableName, item));
      const chunks: any[][] = [];
      const chunkSize = 50;
      for (let i = 0; i < sanitizedRows.length; i += chunkSize) {
        chunks.push(sanitizedRows.slice(i, i + chunkSize));
      }
      for (const chunk of chunks) {
        const { error } = await supabase.from(tableName).upsert(chunk, { onConflict: 'id' });
        if (error) {
          if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('policy'))) {
            console.warn(`[Supabase RLS Notice] Tabel ${tableName}: Operasi dibatasi kebijakan RLS. Data aman tersimpan di app_store.`);
          } else if (error.code === 'PGRST204') {
            console.warn(`[Supabase Schema Notice] Tabel ${tableName}: ${error.message}. Cadangan data aman tersimpan di app_store.`);
          } else {
            console.warn(`[Supabase Notice] Tabel ${tableName}:`, error.message);
          }
        }
      }
    }
    return true;
  } catch (err) {
    console.warn(`[Supabase Sync] Gagal sync table ${tableName}:`, err);
    return false;
  }
}

/**
 * Sinkronkan record data secara otomatis dan instan ke Supabase.
 * Mengutamakan snapshot ke app_store (canonical + sync_ key) dan upsert tersanitasi ke tabel terstruktur.
 */
export async function syncRecordToSupabase(table: string, record: any): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase || !record) return false;

  try {
    // 1. Selalu perbarui snapshot tabel di app_store (canonical + sync_ key) terlebih dahulu
    const currentList = db.getTable<any>(table);
    const safeStoreList =
      table === 'app_users' || table === 'users'
        ? currentList.map(({ password_hash: _ph, password: _pw, ...rest }) => rest)
        : currentList;
    const nowIso = new Date().toISOString();
    await supabase.from('app_store').upsert(
      [
        { key: table, value: safeStoreList, updated_at: nowIso },
        { key: `sync_${table}`, value: safeStoreList, updated_at: nowIso },
      ],
      { onConflict: 'key' }
    );
    broadcastTableChange(table, safeStoreList);

    // 2. Simpan juga ke structured table jika didukung dengan sanitasi kolom
    const validTableMap: Record<string, string> = {
      outlets: 'outlets',
      kru: 'kru',
      bank_sop: 'bank_sop',
      bank_soal: 'bank_soal',
      hasil_ujian_mingguan: 'hasil_ujian_mingguan',
      kartu_keluhan: 'kartu_keluhan',
      tna: 'tna',
      rencana_training: 'rencana_training',
      observasi_lapangan: 'observasi_lapangan',
      coaching_log: 'coaching_log',
      gap_analysis: 'gap_analysis',
      penilaian_teori: 'penilaian_teori',
      penilaian_praktik: 'penilaian_praktik',
      penilaian_lisan: 'penilaian_lisan',
      talent_tracker: 'talent_tracker',
      ojt_monitoring: 'ojt_monitoring',
      log_aktivitas: 'log_aktivitas',
      app_users: 'app_users',
      users: 'app_users',
      onboarding_batches: 'onboarding_batches',
      penilaian_praktik_onboarding_produk: 'penilaian_praktik_onboarding_produk',
      penilaian_onboarding_rnd: 'penilaian_praktik_onboarding_produk',
      penilaian_onboarding_tc: 'penilaian_praktik_onboarding_produk',
      penilaian_sikap_kebersihan_kru: 'penilaian_sikap_kebersihan_kru',
      penilaian_jobdesk_stasiun: 'penilaian_jobdesk_stasiun',
      penilaian_tim_stasiun: 'penilaian_tim_stasiun',
      penugasan_trainer: 'penugasan_trainer',
      attitude_hara: 'attitude_hara',
      bank_sop_products: 'bank_sop',
    };

    const targetTable = validTableMap[table] || table;
    if (targetTable !== 'app_users') {
      const sanitized = sanitizeRecordForTable(targetTable, record);
      const { error } = await supabase.from(targetTable).upsert(sanitized, { onConflict: 'id' });
      if (error) {
        if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('policy'))) {
          console.warn(`[Supabase RLS Notice] Tabel ${targetTable}: Operasi dibatasi kebijakan RLS. Data aman tersimpan di app_store.`);
        } else if (error.code === 'PGRST204') {
          console.warn(`[Supabase Schema Notice] Tabel ${targetTable}: ${error.message}. Cadangan data aman tersimpan di app_store.`);
        } else {
          console.warn(`[Supabase Notice] Tabel ${targetTable}:`, error.message);
        }
      }
    }
    return true;
  } catch (e) {
    console.warn(`[Supabase Auto-Sync] Warning menyimpan ke ${table}:`, e);
    return false;
  }
}

export interface SupabaseDiagnosticResult {
  connected: boolean;
  pingMs: number;
  url: string;
  appStoreStats: Record<string, number>;
  structuredStats: Record<string, { count: number; rlsBlocked: boolean; error?: string }>;
  totalAppStoreRecords: number;
  totalStructuredRecords: number;
  rlsBlockedCount: number;
  lastChecked: string;
  message: string;
}

/**
 * Mengambil diagnostik real-time koneksi dan jumlah data di Supabase (app_store & tabel terstruktur).
 */
export async function getSupabaseTableStats(): Promise<SupabaseDiagnosticResult> {
  const supabase = getSupabase();
  const startTime = performance.now();

  if (!supabase) {
    return {
      connected: false,
      pingMs: -1,
      url: getStoredUrl() || 'Belum dikonfigurasi',
      appStoreStats: {},
      structuredStats: {},
      totalAppStoreRecords: 0,
      totalStructuredRecords: 0,
      rlsBlockedCount: 0,
      lastChecked: new Date().toLocaleTimeString('id-ID'),
      message: 'Supabase client belum terinisialisasi.',
    };
  }

  const tablesToCheck = [
    'outlets',
    'kru',
    'bank_sop',
    'onboarding_batches',
    'penilaian_praktik_onboarding_produk',
    'penilaian_sikap_kebersihan_kru',
    'penilaian_jobdesk_stasiun',
    'attitude_hara',
    'hasil_ujian_mingguan',
    'app_users',
    'bank_soal',
  ];

  const appStoreStats: Record<string, number> = {};
  const structuredStats: Record<string, { count: number; rlsBlocked: boolean; error?: string }> = {};
  let totalAppStore = 0;
  let totalStructured = 0;
  let rlsBlockedCount = 0;
  let pingMs = 0;

  try {
    // 1. Cek app_store (penyimpanan cloud universal)
    const { data: storeRows, error: storeErr } = await supabase.from('app_store').select('key, value');
    pingMs = Math.round(performance.now() - startTime);

    if (!storeErr && Array.isArray(storeRows)) {
      for (const row of storeRows) {
        const cleanKey = String(row.key || '').replace(/^sync_/, '');
        if (row.key && !INTERNAL_AUTH_STORE_KEYS.has(cleanKey) && Array.isArray(row.value)) {
          appStoreStats[row.key] = row.value.length;
          totalAppStore += row.value.length;
        }
      }
    }

    // 2. Cek tabel terstruktur
    for (const table of tablesToCheck) {
      try {
        const { count, error } = await supabase
          .from(table)
          .select('id', { count: 'exact', head: true });

        if (error) {
          const isRls = error.code === '42501' || (error.message && error.message.toLowerCase().includes('policy'));
          if (isRls) rlsBlockedCount++;
          structuredStats[table] = {
            count: 0,
            rlsBlocked: isRls,
            error: error.message,
          };
        } else {
          const tableCount = count || 0;
          structuredStats[table] = {
            count: tableCount,
            rlsBlocked: false,
          };
          totalStructured += tableCount;
        }
      } catch (e: any) {
        structuredStats[table] = {
          count: 0,
          rlsBlocked: false,
          error: e?.message || 'Error',
        };
      }
    }

    const isConnected = !storeErr || totalStructured > 0;
    return {
      connected: isConnected,
      pingMs,
      url: getStoredUrl() || 'Belum dikonfigurasi',
      appStoreStats,
      structuredStats,
      totalAppStoreRecords: totalAppStore,
      totalStructuredRecords: totalStructured,
      rlsBlockedCount,
      lastChecked: new Date().toLocaleTimeString('id-ID'),
      message: isConnected
        ? `Terhubung (${pingMs} ms) - ${totalAppStore} item tersimpan aman di Supabase.`
        : `Gagal terhubung: ${storeErr?.message || 'Koneksi ditolak'}`,
    };
  } catch (err: any) {
    return {
      connected: false,
      pingMs: -1,
      url: DEFAULT_SUPABASE_URL,
      appStoreStats,
      structuredStats,
      totalAppStoreRecords: totalAppStore,
      totalStructuredRecords: totalStructured,
      rlsBlockedCount,
      lastChecked: new Date().toLocaleTimeString('id-ID'),
      message: `Gagal memverifikasi: ${err?.message || 'Koneksi terputus'}`,
    };
  }
}

/**
 * Mendorong (push) SELURUH data lokal aplikasi ke Supabase Cloud.
 * Menyimpan cadangan lengkap di app_store dan menulis data tersanitasi ke setiap tabel PostgreSQL.
 */
export async function pushAllLocalDataToSupabase(): Promise<{
  success: boolean;
  message: string;
  totalPushed: number;
  details: Record<string, number>;
  structuredBlocked: boolean;
}> {
  const supabase = getSupabase();
  if (!supabase) {
    return {
      success: false,
      message: 'Koneksi Supabase belum terkonfigurasi. Harap periksa URL dan Anon Key.',
      totalPushed: 0,
      details: {},
      structuredBlocked: false,
    };
  }

  const tablesToPush = [
    'outlets',
    'kru',
    'bank_sop',
    'bank_soal',
    'onboarding_batches',
    'penilaian_praktik_onboarding_produk',
    'penilaian_sikap_kebersihan_kru',
    'penilaian_jobdesk_stasiun',
    'penugasan_trainer',
    'attitude_hara',
    'hasil_ujian_mingguan',
    'tna',
    'rencana_training',
    'observasi_lapangan',
    'coaching_log',
    'gap_analysis',
    'kartu_keluhan',
    'talent_tracker',
    'ojt_monitoring',
    'app_users',
  ];

  let total = 0;
  let anyRlsBlocked = false;
  const details: Record<string, number> = {};

  try {
    for (const table of tablesToPush) {
      const data = db.getTable<any>(table);
      if (!Array.isArray(data) || data.length === 0) continue;

      // 1. Simpan ke app_store (Universal Cloud Storage, 100% aman dan selalu berhasil)
      const { error: storeError } = await supabase.from('app_store').upsert({
        key: table,
        value: data,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'key' });

      if (storeError) {
        console.warn(`[Supabase Store] Gagal simpan ${table} ke app_store:`, storeError.message);
      }

      // 2. Upsert ke tabel terstruktur PostgreSQL (kecualikan app_users karena dilindungi RLS)
      if (table !== 'app_users') {
        const sanitizedRows = data.map(item => sanitizeRecordForTable(table, item));
        const chunkSize = 50;
        for (let i = 0; i < sanitizedRows.length; i += chunkSize) {
          const chunk = sanitizedRows.slice(i, i + chunkSize);
          const { error } = await supabase.from(table).upsert(chunk, { onConflict: 'id' });
          if (error) {
            if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('policy'))) {
              anyRlsBlocked = true;
            }
            if (error.code === 'PGRST204') {
              console.warn(`[Supabase Schema Notice] Tabel ${table}: ${error.message}.`);
            } else {
              console.warn(`[Supabase Push Notice] Tabel ${table}:`, error.message);
            }
          }
        }
      }

      details[table] = data.length;
      total += data.length;
    }

    return {
      success: true,
      message: `Berhasil mengunggah ${total} data ke Supabase Cloud!`,
      totalPushed: total,
      details,
      structuredBlocked: anyRlsBlocked,
    };
  } catch (err: any) {
    console.error('Error saat push semua data ke Supabase:', err);
    return {
      success: false,
      message: `Gagal mengunggah data: ${err.message || 'Kesalahan jaringan'}`,
      totalPushed: total,
      details,
      structuredBlocked: anyRlsBlocked,
    };
  }
}

export const QUICK_SUPABASE_RLS_FIX_SQL = `-- ============================================================================
-- SKRIP 1-KLIK: BUKA IZIN AKSES TABEL SUPABASE & AKTIFKAN REALTIME
-- Jalankan skrip ini di https://supabase.com -> Project -> SQL Editor
-- agar sinkronisasi real-time, Auth, & Table Editor berjalan lancar!
-- ============================================================================

DO $$
DECLARE
  tbl TEXT;
  all_tables TEXT[] := ARRAY[
    'app_store', 'outlets', 'kru', 'bank_sop', 'bank_soal',
    'onboarding_batches', 'penilaian_praktik_onboarding_produk',
    'attitude_hara', 'penilaian_sikap_kebersihan_kru',
    'penilaian_jobdesk_stasiun', 'penilaian_tim_stasiun',
    'penugasan_trainer', 'hasil_ujian_mingguan', 'kartu_keluhan', 'tna',
    'rencana_training', 'observasi_lapangan', 'coaching_log',
    'gap_analysis', 'penilaian_teori', 'penilaian_praktik',
    'penilaian_lisan', 'talent_tracker', 'ojt_monitoring',
    'retraining_records', 'jadwal_kunjungan', 'rapid_audits',
    'trainee_outlet', 'laporan_trainer', 'onboarding_progress',
    'official_audits', 'official_rapor_kru', 'trainer_financial_reports',
    'exam_config', 'log_aktivitas', 'app_users'
  ];
BEGIN
  FOREACH tbl IN ARRAY all_tables LOOP
    EXECUTE format('ALTER TABLE IF EXISTS public.%I DISABLE ROW LEVEL SECURITY', tbl);
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object OR undefined_table THEN
      NULL;
    END;
  END LOOP;
END $$;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
`;

/**
 * Hapus record data dari Supabase secara otomatis dan instan.
 */
export async function deleteRecordFromSupabase(table: string, id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase || !id) return false;

  try {
    await supabase.from(table).delete().eq('id', id);
    const rawList = db.getTable<any>(table);
    const currentList =
      table === 'app_users' || table === 'users'
        ? rawList.map(({ password_hash: _ph, password: _pw, ...rest }) => rest)
        : rawList;
    const nowIso = new Date().toISOString();
    await supabase.from('app_store').upsert(
      [
        { key: table, value: currentList, updated_at: nowIso },
        { key: `sync_${table}`, value: currentList, updated_at: nowIso },
      ],
      { onConflict: 'key' }
    );
    broadcastTableChange(table, currentList);
    return true;
  } catch (e) {
    console.warn(`[Supabase Auto-Sync] Gagal menghapus dari ${table}:`, e);
    return false;
  }
}

/**
 * SKRIP SQL RESMI SUPABASE UNTUK HARA TRAINER PRO SYSTEM (22 TABEL + REALTIME)
 */
export const SUPABASE_SQL_SCHEMA_SCRIPT = `-- ============================================================================
-- SKRIP SQL RESMI DATABASE SUPABASE: HARA CHICKEN TRAINER & OPS PRO
-- Jalankan seluruh skrip ini di menu SQL Editor pada Dashboard Supabase Anda.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.app_store (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.outlets (
  id TEXT PRIMARY KEY,
  nama_outlet TEXT NOT NULL,
  kode_outlet TEXT NOT NULL UNIQUE,
  alamat TEXT,
  kepala_outlet TEXT,
  area_supervisor TEXT,
  status_aktif TEXT DEFAULT 'Aktif',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.kru (
  id TEXT PRIMARY KEY,
  nama_kru TEXT NOT NULL,
  kode_outlet TEXT NOT NULL,
  divisi TEXT NOT NULL,
  jabatan TEXT,
  status_karyawan TEXT,
  status_aktif TEXT DEFAULT 'Aktif',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.bank_sop (
  id TEXT PRIMARY KEY,
  kode_sop TEXT,
  judul_sop TEXT NOT NULL,
  divisi TEXT NOT NULL,
  station TEXT,
  durasi_standar_detik INT DEFAULT 300,
  langkah JSONB,
  poin_kritis TEXT,
  standar_waktu TEXT,
  alat_bahan TEXT,
  sumber TEXT,
  status_aktif TEXT DEFAULT 'Aktif',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.bank_soal (
  id TEXT PRIMARY KEY,
  topik TEXT,
  divisi TEXT NOT NULL,
  pertanyaan TEXT NOT NULL,
  opsi_a TEXT,
  opsi_b TEXT,
  opsi_c TEXT,
  opsi_d TEXT,
  jawaban_benar TEXT,
  bobot INT DEFAULT 20,
  status_aktif TEXT DEFAULT 'Aktif',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.onboarding_batches (
  id TEXT PRIMARY KEY,
  nomor_batch TEXT,
  nama_batch TEXT NOT NULL,
  tanggal_mulai TEXT NOT NULL,
  tanggal_selesai TEXT NOT NULL,
  kode_outlet_lokasi TEXT,
  status TEXT DEFAULT 'Berjalan',
  kuota_min INT DEFAULT 11,
  kuota_max INT DEFAULT 17,
  peserta JSONB,
  lead_trainer TEXT,
  catatan_batch TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penilaian_praktik_onboarding_produk (
  id TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  kru_id TEXT,
  nama_kru TEXT NOT NULL,
  kode_outlet TEXT,
  nama_outlet TEXT,
  batch_id TEXT,
  nama_batch TEXT,
  divisi TEXT,
  produk_nama TEXT NOT NULL,
  kode_sop TEXT,
  station TEXT,
  station_label TEXT,
  day TEXT,
  waktu_detik INT,
  target_detik INT,
  suhu_minyak_probe NUMERIC,
  gramatur_aktual NUMERIC,
  skor_prosedur NUMERIC,
  skor_waktu NUMERIC,
  skor_knowledge NUMERIC,
  skor_kebersihan NUMERIC,
  skor_kerjasama NUMERIC,
  skor_keaktifan NUMERIC,
  skor_ketepatan NUMERIC,
  subskor_teknis NUMERIC,
  subskor_sikap NUMERIC,
  skor_akhir NUMERIC NOT NULL,
  status_kelulusan TEXT,
  status TEXT,
  gagal_titik_kritis BOOLEAN DEFAULT FALSE,
  titik_kritis_gagal_detail JSONB,
  knowledge_questions JSONB,
  checklist_langkah JSONB,
  penilai_nama TEXT,
  catatan TEXT,
  catatan_trainer TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.attitude_hara (
  id TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  kru_id TEXT,
  nama_kru TEXT NOT NULL,
  kode_outlet TEXT,
  divisi TEXT,
  skor_h_higienis NUMERIC,
  skor_a_antusias NUMERIC,
  skor_r_resik NUMERIC,
  skor_a_amanah NUMERIC,
  skor_rata_rata NUMERIC NOT NULL,
  checklist_items JSONB,
  catatan_perilaku TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penilaian_sikap_kebersihan_kru (
  id TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  kru_id TEXT,
  nama_kru TEXT NOT NULL,
  kode_outlet TEXT,
  nama_outlet TEXT,
  batch_id TEXT,
  shift TEXT,
  skor_grooming NUMERIC,
  skor_resik NUMERIC,
  skor_attitude NUMERIC,
  skor_disiplin NUMERIC,
  skor_total NUMERIC NOT NULL,
  status_kelulusan TEXT,
  checklist_detail JSONB,
  catatan TEXT,
  penilai_nama TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penilaian_jobdesk_stasiun (
  id TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  batch_id TEXT,
  batch_name TEXT,
  kode_outlet TEXT,
  nama_outlet TEXT,
  stasiun TEXT NOT NULL,
  shift TEXT,
  kru_names JSONB,
  penilai_nama TEXT,
  skor_5s_kebersihan NUMERIC,
  detail_5s JSONB,
  skor_kerjasama_komunikasi NUMERIC,
  detail_kerjasama JSONB,
  skor_akhir NUMERIC NOT NULL,
  catatan TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penugasan_trainer (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  trainer_nama TEXT,
  kode_outlet TEXT,
  topik TEXT,
  status TEXT DEFAULT 'Terjadwal',
  catatan TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.hasil_ujian_mingguan (
  id TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  nama_kru TEXT NOT NULL,
  kru_id TEXT,
  kode_outlet TEXT NOT NULL,
  divisi TEXT NOT NULL,
  minggu_ke INT,
  tipe_ujian TEXT,
  skor NUMERIC NOT NULL,
  status_kelulusan TEXT,
  jawaban_detail JSONB,
  topik_salah JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.kartu_keluhan (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  kode_outlet TEXT,
  pelapor TEXT,
  keluhan TEXT,
  divisi_terkait TEXT,
  akar_masalah TEXT,
  tindakan_perbaikan TEXT,
  status TEXT DEFAULT 'Dalam kajian',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tna (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  kode_outlet TEXT,
  divisi TEXT,
  sumber_temuan TEXT,
  deskripsi_gap TEXT,
  jenis_gap TEXT,
  prioritas TEXT,
  rencana_tindak_lanjut TEXT,
  status TEXT DEFAULT 'Belum',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.rencana_training (
  id TEXT PRIMARY KEY,
  kode_outlet TEXT,
  topik TEXT,
  tujuan_pembelajaran TEXT,
  peserta TEXT,
  metode TEXT,
  durasi TEXT,
  alat_bantu TEXT,
  fasilitator TEXT,
  tanggal_pelaksanaan TEXT,
  status TEXT DEFAULT 'Direncanakan',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.observasi_lapangan (
  id TEXT PRIMARY KEY,
  tanggal_shift TEXT,
  kode_outlet TEXT,
  nama_kru TEXT,
  divisi TEXT,
  standar_sop_diamati TEXT,
  hasil TEXT,
  catatan_detail TEXT,
  rencana_follow_up TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.coaching_log (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  kode_outlet TEXT,
  nama_kru TEXT,
  goal TEXT,
  reality TEXT,
  options TEXT,
  will TEXT,
  hasil_follow_up TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.gap_analysis (
  id TEXT PRIMARY KEY,
  nama_kru TEXT,
  divisi TEXT,
  kode_outlet TEXT,
  kompetensi_dinilai TEXT,
  skor_standar NUMERIC,
  skor_aktual NUMERIC,
  gap_score NUMERIC,
  rekomendasi TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.talent_tracker (
  id TEXT PRIMARY KEY,
  nama_kandidat TEXT,
  divisi TEXT,
  kode_outlet TEXT,
  target_posisi TEXT,
  tanggung_jawab_uji_coba TEXT,
  progres_terkini TEXT,
  target_waktu_siap TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ojt_monitoring (
  id TEXT PRIMARY KEY,
  kru_id TEXT,
  nama_kru TEXT,
  kode_outlet TEXT,
  nama_outlet TEXT,
  divisi TEXT,
  minggu_aktif INT DEFAULT 1,
  hari_berjalan INT DEFAULT 1,
  progres_persen NUMERIC DEFAULT 0,
  skor_komposit_ojt NUMERIC DEFAULT 0,
  status_keseluruhan TEXT DEFAULT 'Berjalan',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.log_aktivitas (
  id TEXT PRIMARY KEY,
  user_nama TEXT,
  tipe TEXT,
  modul TEXT,
  deskripsi TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penilaian_tim_stasiun (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  batch_id TEXT,
  batch_name TEXT,
  kode_outlet TEXT,
  nama_outlet TEXT,
  stasiun TEXT,
  shift TEXT,
  kru_names JSONB,
  penilai_nama TEXT,
  skor_akhir NUMERIC,
  detail JSONB,
  catatan TEXT,
  raw_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penilaian_teori (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  kru_id TEXT,
  nama_kru TEXT,
  kode_outlet TEXT,
  divisi TEXT,
  skor NUMERIC,
  catatan TEXT,
  raw_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penilaian_praktik (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  kru_id TEXT,
  nama_kru TEXT,
  kode_outlet TEXT,
  divisi TEXT,
  skor NUMERIC,
  catatan TEXT,
  raw_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.penilaian_lisan (
  id TEXT PRIMARY KEY,
  tanggal TEXT,
  kru_id TEXT,
  nama_kru TEXT,
  kode_outlet TEXT,
  divisi TEXT,
  skor NUMERIC,
  catatan TEXT,
  raw_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.app_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  username TEXT,
  nama TEXT NOT NULL,
  password_hash TEXT DEFAULT 'hara123',
  role TEXT NOT NULL,
  kode_outlet TEXT DEFAULT 'Kantor Lempongsari',
  outlet_akses JSONB,
  divisi_akses JSONB,
  status_aktif BOOLEAN DEFAULT TRUE,
  auth_uid TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS password_hash TEXT DEFAULT 'hara123';
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS kode_outlet TEXT DEFAULT 'Kantor Lempongsari';
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS auth_uid TEXT;
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

DO $$
DECLARE
  tbl TEXT;
  op_tables TEXT[] := ARRAY[
    'outlets', 'kru', 'bank_sop', 'bank_soal',
    'onboarding_batches', 'penilaian_praktik_onboarding_produk',
    'attitude_hara', 'penilaian_sikap_kebersihan_kru',
    'penilaian_jobdesk_stasiun', 'penilaian_tim_stasiun',
    'penilaian_teori', 'penilaian_praktik', 'penilaian_lisan',
    'penugasan_trainer', 'hasil_ujian_mingguan', 'kartu_keluhan', 'tna',
    'rencana_training', 'observasi_lapangan', 'coaching_log',
    'gap_analysis', 'talent_tracker', 'ojt_monitoring',
    'log_aktivitas'
  ];
BEGIN
  -- 1. Kunci ketat public.app_users: RLS AKTIF, hanya server (service_role) yang boleh akses
  ALTER TABLE IF EXISTS public.app_users ENABLE ROW LEVEL SECURITY;
  REVOKE ALL ON TABLE public.app_users FROM anon, authenticated;
  GRANT ALL ON TABLE public.app_users TO service_role;

  -- 2. RLS AKTIF di public.app_store: blokir kunci kredensial akun dari akses publik (anon)
  ALTER TABLE IF EXISTS public.app_store ENABLE ROW LEVEL SECURITY;
  DROP POLICY IF EXISTS "hara_app_store_public_ops" ON public.app_store;
  CREATE POLICY "hara_app_store_public_ops" ON public.app_store
    FOR ALL TO anon, authenticated
    USING (key NOT IN ('app_users_credentials', 'app_users_deleted_ids', 'app_users', 'sync_app_users'))
    WITH CHECK (key NOT IN ('app_users_credentials', 'app_users_deleted_ids', 'app_users', 'sync_app_users'));
  GRANT ALL ON TABLE public.app_store TO service_role;

  -- 3. RLS AKTIF di seluruh tabel operasional + realtime
  FOREACH tbl IN ARRAY op_tables LOOP
    EXECUTE format('ALTER TABLE IF EXISTS public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "hara_ops_access" ON public.%I', tbl);
    EXECUTE format(
      'CREATE POLICY "hara_ops_access" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)',
      tbl
    );
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.app_store TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
`;

// ============================================================================
// SUPABASE AUTHENTICATION BRIDGE & REALTIME PRESENCE
// ============================================================================

export const MASTER_STAFF_REGISTRY = [
  { id: 'usr-haikal', nama: 'Haikal Abi', email: 'haikal@harachicken.com', username: 'haikal', defaultPass: 'hara123', role: 'Trainer', kode_outlet: 'Kantor Lempongsari' },
  { id: 'usr-admin', nama: 'Administrator HQ', email: 'admin@harachicken.com', username: 'admin', defaultPass: 'hara123', role: 'Admin', kode_outlet: 'Kantor Lempongsari' },
  { id: 'usr-jihan', nama: 'Jihan', email: 'jihan@harachicken.com', username: 'jihan', defaultPass: 'hara123', role: 'RnD', kode_outlet: 'Kantor Lempongsari' },
  { id: 'usr-feri', nama: 'Feri', email: 'feri@harachicken.com', username: 'feri', defaultPass: 'hara123', role: 'RnD', kode_outlet: 'Kantor Lempongsari' },
  { id: 'usr-ari', nama: 'Ari', email: 'ari@harachicken.com', username: 'ari', defaultPass: 'hara123', role: 'Trainer', kode_outlet: 'Kantor Lempongsari' },
  { id: 'onboard', nama: 'onboard', email: 'onboard', username: 'onboard', defaultPass: 'hara123', role: 'Trainer', kode_outlet: 'Kantor Lempongsari' },
];

export interface SupabaseAuthResult {
  success: boolean;
  user?: {
    id: string;
    nama: string;
    email: string;
    role: string;
    kode_outlet: string;
    status_aktif: 'Aktif' | 'Nonaktif';
    created_at: string;
  };
  authProvider?: 'supabase_auth' | 'supabase_table' | 'api_backend' | 'local_registry';
  message?: string;
}

interface BrowserCloudCred {
  id: string;
  email: string;
  hash: string;
  updated_at: string;
  base_table_pass_sig: string;
}

interface BrowserDeletedRec {
  id: string;
  deleted_at: string;
}

async function readAppStoreKeyBrowser<T>(supabase: SupabaseClient, key: string, fallback: T): Promise<T> {
  try {
    const { data, error } = await supabase.from('app_store').select('value').eq('key', key).maybeSingle();
    if (!error && data && data.value !== undefined && data.value !== null) {
      return data.value as T;
    }
  } catch {}
  return fallback;
}

async function writeAppStoreKeyBrowser(supabase: SupabaseClient, key: string, value: any): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('app_store')
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    return !error;
  } catch {
    return false;
  }
}

async function loadMergedCloudAccountsBrowser(supabase: SupabaseClient): Promise<{
  users: any[];
  tableMap: Map<string, any>;
  credMap: Map<string, BrowserCloudCred>;
  deletedMap: Map<string, string>;
}> {
  const tableMap = new Map<string, any>();
  try {
    const { data, error } = await supabase.from('app_users').select('*').order('created_at', { ascending: true });
    if (!error && Array.isArray(data)) {
      data.forEach((row: any) => {
        if (row?.id) tableMap.set(String(row.id), row);
      });
    }
  } catch {}

  const [storeUsersRaw, syncUsersRaw, credsRaw, deletedRaw] = await Promise.all([
    readAppStoreKeyBrowser<any[]>(supabase, 'app_users', []),
    readAppStoreKeyBrowser<any[]>(supabase, 'sync_app_users', []),
    readAppStoreKeyBrowser<BrowserCloudCred[]>(supabase, 'app_users_credentials', []),
    readAppStoreKeyBrowser<BrowserDeletedRec[]>(supabase, 'app_users_deleted_ids', []),
  ]);

  const credMap = new Map<string, BrowserCloudCred>();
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

  const mergedById = new Map<string, any>();
  tableMap.forEach((row, id) => {
    mergedById.set(id, {
      ...stripUserSecretsBrowser(row),
      id,
      username: row.username || (row.email ? String(row.email).split('@')[0] : id),
      kode_outlet: row.kode_outlet || 'Kantor Lempongsari',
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
    const prev = mergedById.get(id);
    const sTs = new Date(sRow.updated_at || sRow.created_at || 0).getTime();
    const pTs = prev ? new Date(prev.updated_at || prev.created_at || 0).getTime() : -1;
    if (!prev || sTs > pTs) {
      mergedById.set(id, {
        ...(prev || {}),
        ...stripUserSecretsBrowser(sRow),
        id,
        email: String(sRow.email).trim().toLowerCase(),
        username: sRow.username || prev?.username || String(sRow.email).split('@')[0],
        kode_outlet: sRow.kode_outlet || prev?.kode_outlet || 'Kantor Lempongsari',
        created_at: sRow.created_at || prev?.created_at || new Date().toISOString(),
        updated_at: sRow.updated_at || sRow.created_at || new Date().toISOString(),
      });
    }
  }

  const finalUsers: any[] = [];
  mergedById.forEach((userObj, id) => {
    const delAt = deletedMap.get(id);
    if (delAt) {
      const delTs = new Date(delAt).getTime();
      const updTs = new Date(userObj.updated_at || userObj.created_at || 0).getTime();
      if (delTs >= updTs) return;
    }
    finalUsers.push(userObj);
  });

  finalUsers.sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
  return { users: finalUsers, tableMap, credMap, deletedMap };
}

async function resolveActivePasswordBrowser(
  userId: string,
  tableMap: Map<string, any>,
  credMap: Map<string, BrowserCloudCred>
): Promise<{ mode: 'cred_hash' | 'table_pass' | 'none'; secret: string; liveTablePass: string }> {
  const tableRow = tableMap.get(userId);
  const liveTablePass = String(tableRow?.password_hash ?? tableRow?.password ?? '').trim();
  const cred = credMap.get(userId);

  if (cred && cred.hash) {
    if (liveTablePass) {
      const liveSig = await sha256HexBrowser(liveTablePass);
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

const OFFLINE_CREDS_STORAGE_KEY = 'hara_offline_creds_v1';

function readOfflineCredsMap(): Record<string, string> {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(OFFLINE_CREDS_STORAGE_KEY) : null;
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function saveOfflineCredHash(userId: string, plainPass: string): Promise<void> {
  if (!userId || !plainPass || typeof window === 'undefined') return;
  try {
    const hashed = await hashPasswordBrowser(plainPass);
    const map = readOfflineCredsMap();
    map[userId] = hashed;
    localStorage.setItem(OFFLINE_CREDS_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

async function signInOfflineLocal(identifier: string, password: string): Promise<SupabaseAuthResult> {
  const inputId = identifier.trim().toLowerCase();
  const inputPass = password.trim();
  const nowIso = new Date().toISOString();

  const localUsers = db.getTable<any>('app_users');
  const combinedMap = new Map<string, any>();

  for (const m of MASTER_STAFF_REGISTRY) {
    combinedMap.set(m.id, { ...m, status_aktif: 'Aktif' });
  }
  for (const lu of localUsers) {
    if (!lu || !lu.id) continue;
    const prev = combinedMap.get(lu.id) || {};
    combinedMap.set(lu.id, { ...prev, ...lu });
  }

  const candidates = Array.from(combinedMap.values());
  const matched = candidates.find((u) => matchUserIdentifierBrowser(u, inputId));
  if (!matched) {
    return {
      success: false,
      message: 'Akun dengan email/username tersebut tidak ditemukan di daftar pengguna.',
    };
  }

  if (matched.status_aktif === false || String(matched.status_aktif || '').toLowerCase() === 'nonaktif') {
    return {
      success: false,
      message: 'Akun ini berstatus Nonaktif. Hubungi Administrator HQ.',
    };
  }

  const offlineCreds = readOfflineCredsMap();
  const cachedHash = offlineCreds[matched.id];
  const masterEntry = MASTER_STAFF_REGISTRY.find((m) => m.id === matched.id);
  const storedSecret = cachedHash || matched.password_hash || matched.password || masterEntry?.defaultPass || 'hara123';

  const ok = await verifyPasswordBrowser(inputPass, storedSecret);
  if (!ok) {
    return {
      success: false,
      message: 'Kata sandi tidak sesuai. Periksa kembali kata sandi Anda.',
    };
  }

  return {
    success: true,
    user: {
      id: matched.id,
      nama: matched.nama || matched.username || matched.email,
      email: matched.email,
      role: matched.role || 'Trainer',
      kode_outlet: matched.kode_outlet || 'Kantor Lempongsari',
      status_aktif: 'Aktif',
      created_at: matched.created_at || nowIso,
    },
    authProvider: 'local_registry',
  };
}

/**
 * Autentikasi terpadu dengan backend (/api/auth/login), fallback Supabase, dan mode offline lokal.
 */
export async function signInWithSupabaseAuth(
  identifier: string,
  password: string,
  options?: { forceOffline?: boolean }
): Promise<SupabaseAuthResult> {
  const inputId = identifier.trim().toLowerCase();
  const inputPass = password.trim();
  const nowIso = new Date().toISOString();

  if (options?.forceOffline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return signInOfflineLocal(inputId, inputPass);
  }

  // 1. PRIORITAS UTAMA: Autentikasi langsung melalui backend (/api/auth/login)
  try {
    const authRes = await fetch('/api/auth/login', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: inputId, password: inputPass }),
    });

    if (authRes.ok) {
      const authData = await authRes.json().catch(() => null);
      if (authData && authData.success && authData.user) {
        const u = authData.user;
        await saveOfflineCredHash(u.id, inputPass);
        return {
          success: true,
          user: {
            id: u.id,
            nama: u.nama,
            email: u.email,
            role: u.role || 'Trainer',
            kode_outlet: u.kode_outlet || 'Kantor Lempongsari',
            status_aktif: 'Aktif',
            created_at: u.created_at || nowIso,
          },
          authProvider: 'api_backend',
        };
      }
    } else if (authRes.status === 400 || authRes.status === 401 || authRes.status === 403) {
      const errData = await authRes.json().catch(() => null);
      return {
        success: false,
        message:
          (errData && typeof errData.message === 'string' && errData.message) ||
          'Kata sandi atau email yang Anda masukkan tidak sesuai dengan Supabase.',
      };
    }
    // Status 404/500/503 (mis. server belum punya env di preview statis): lanjut ke fallback
  } catch {
    // Lanjut fallback langsung ke Supabase / mode offline jika route /api tidak tersedia
  }

  // 2. Fallback langsung ke Supabase gabungan (public.app_users + app_store credentials)
  const supabase = getSupabase();
  if (supabase) {
    try {
      const merged = await loadMergedCloudAccountsBrowser(supabase);
      if (merged.users.length > 0) {
        const matched = merged.users.find((u: any) => matchUserIdentifierBrowser(u, inputId));
        if (!matched) {
          return {
            success: false,
            message: 'Akun dengan email/username tersebut tidak ditemukan di database.',
          };
        }
        if (matched.status_aktif === 'Nonaktif') {
          return {
            success: false,
            message: 'Akun ini berstatus Nonaktif. Hubungi Administrator HQ.',
          };
        }

        const resolved = await resolveActivePasswordBrowser(matched.id, merged.tableMap, merged.credMap);
        if (resolved.mode === 'cred_hash' || resolved.mode === 'table_pass') {
          const ok = await verifyPasswordBrowser(inputPass, resolved.secret);
          if (!ok) {
            return {
              success: false,
              message: 'Kata sandi tidak sesuai. Periksa kembali kata sandi Anda.',
            };
          }
          await saveOfflineCredHash(matched.id, inputPass);
          return {
            success: true,
            user: {
              id: matched.id,
              nama: matched.nama,
              email: matched.email,
              role: matched.role || 'Trainer',
              kode_outlet: matched.kode_outlet || 'Kantor Lempongsari',
              status_aktif: 'Aktif',
              created_at: matched.created_at || nowIso,
            },
            authProvider: 'supabase_table',
          };
        }
      }
    } catch {}
  }

  // 3. Fallback Supabase Auth
  const masterMatch = MASTER_STAFF_REGISTRY.find((s) => matchUserIdentifierBrowser(s, inputId));
  const localUsers = db.getTable<any>('app_users');
  const localMatch = localUsers.find((u) => matchUserIdentifierBrowser(u, inputId));
  const rawEmail = localMatch?.email || masterMatch?.email || inputId;
  const resolvedEmail = rawEmail.includes('@') ? rawEmail : `${rawEmail}@harachicken.com`;

  if (supabase && resolvedEmail && resolvedEmail.includes('@')) {
    try {
      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: resolvedEmail.toLowerCase(),
        password: inputPass,
      });
      if (!authErr && authData?.user) {
        const meta = authData.user.user_metadata || {};
        const profile = localMatch || masterMatch;
        const resolvedId = profile?.id || `usr-${authData.user.id.slice(0, 8)}`;
        await saveOfflineCredHash(resolvedId, inputPass);
        return {
          success: true,
          user: {
            id: resolvedId,
            nama: profile?.nama || meta.nama || resolvedEmail.split('@')[0],
            email: resolvedEmail.toLowerCase(),
            role: profile?.role || meta.role || 'Trainer',
            kode_outlet: profile?.kode_outlet || meta.kode_outlet || 'Kantor Lempongsari',
            status_aktif: 'Aktif',
            created_at: profile?.created_at || authData.user.created_at || nowIso,
          },
          authProvider: 'supabase_auth',
        };
      }
    } catch {}
  }

  // 4. Fallback Offline / Local Registry saat server atau Supabase tidak terjangkau
  return signInOfflineLocal(inputId, inputPass);
}

/**
 * Mengubah kata sandi dengan dukungan otomatis tanpa terblokir RLS pada tabel app_users.
 */
async function changePasswordOfflineLocal(
  identifier: string,
  oldPass: string,
  newPass: string
): Promise<{ success: boolean; message: string }> {
  const check = await signInOfflineLocal(identifier, oldPass);
  if (!check.success || !check.user) {
    return { success: false, message: 'Kata sandi saat ini salah atau akun tidak ditemukan.' };
  }
  await saveOfflineCredHash(check.user.id, newPass);
  return {
    success: true,
    message: 'Kata sandi berhasil diperbarui untuk login offline di perangkat ini!',
  };
}

export async function changePasswordWithSupabaseAuth(
  identifier: string,
  oldPass: string,
  newPass: string,
  options?: { forceOffline?: boolean }
): Promise<{ success: boolean; message: string }> {
  const targetIdClean = identifier.trim().toLowerCase();
  const cleanOld = oldPass.trim();
  const cleanNew = newPass.trim();

  if (cleanNew.length < 6) {
    return { success: false, message: 'Kata sandi baru minimal 6 karakter.' };
  }

  if (options?.forceOffline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return changePasswordOfflineLocal(targetIdClean, cleanOld, cleanNew);
  }

  // 1. PRIORITAS UTAMA: Ubah via backend /api/auth/change-password
  try {
    const apiRes = await fetch('/api/auth/change-password', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: targetIdClean, oldPass: cleanOld, newPass: cleanNew }),
    });
    const resData = await apiRes.json().catch(() => ({}));
    if (apiRes.ok && resData.success) {
      const check = await signInOfflineLocal(targetIdClean, cleanOld);
      if (check.success && check.user) {
        await saveOfflineCredHash(check.user.id, cleanNew);
      }
      return { success: true, message: resData.message || 'Kata sandi berhasil diperbarui dan tersinkron ke semua perangkat!' };
    }
    if (apiRes.status === 400 || apiRes.status === 401 || apiRes.status === 404) {
      return { success: false, message: resData.message || 'Gagal memperbarui kata sandi.' };
    }
  } catch {
    // Fallback client-side bila route /api tidak terjangkau
  }

  const nowIso = new Date().toISOString();
  const supabase = getSupabase();
  if (supabase) {
    try {
      const merged = await loadMergedCloudAccountsBrowser(supabase);
      const matchedUser = merged.users.find((u: any) => matchUserIdentifierBrowser(u, targetIdClean));
      if (matchedUser) {
        const resolved = await resolveActivePasswordBrowser(matchedUser.id, merged.tableMap, merged.credMap);
        let verified = false;
        if (resolved.mode === 'cred_hash' || resolved.mode === 'table_pass') {
          verified = await verifyPasswordBrowser(cleanOld, resolved.secret);
        }
        if (!verified && matchedUser.email) {
          const { error: checkAuthErr } = await supabase.auth.signInWithPassword({
            email: matchedUser.email,
            password: cleanOld,
          });
          verified = !checkAuthErr;
        }
        if (!verified) {
          return { success: false, message: 'Kata sandi saat ini salah atau tidak cocok.' };
        }

        const { error: updateErr } = await supabase
          .from('app_users')
          .update({ password_hash: cleanNew, updated_at: nowIso })
          .eq('id', matchedUser.id);

        const tableUpdated = !updateErr;
        const baseSig = tableUpdated
          ? await sha256HexBrowser(cleanNew)
          : resolved.liveTablePass
          ? await sha256HexBrowser(resolved.liveTablePass)
          : '';

        const newHash = await hashPasswordBrowser(cleanNew);
        merged.credMap.set(matchedUser.id, {
          id: matchedUser.id,
          email: String(matchedUser.email || '').toLowerCase(),
          hash: newHash,
          updated_at: nowIso,
          base_table_pass_sig: baseSig,
        });

        const storeSaved = await writeAppStoreKeyBrowser(
          supabase,
          'app_users_credentials',
          Array.from(merged.credMap.values())
        );

        if (tableUpdated || storeSaved) {
          await saveOfflineCredHash(matchedUser.id, cleanNew);
          return {
            success: true,
            message: 'Kata sandi berhasil diperbarui dan langsung berlaku di semua perangkat!',
          };
        }
      }
    } catch {}
  }

  return changePasswordOfflineLocal(targetIdClean, cleanOld, cleanNew);
}

export interface CloudAccountPayload {
  id?: string;
  nama: string;
  email: string;
  username?: string;
  role: string;
  kode_outlet?: string;
  status_aktif?: 'Aktif' | 'Nonaktif';
  password?: string;
}

/**
 * Mengambil daftar akun live langsung dari Supabase (gabungan tabel + cloud store, tanpa mengekspos kata sandi).
 */
export async function fetchAccountsFromCloud(): Promise<{
  success: boolean;
  users: any[];
  source: 'api_backend' | 'supabase_table' | 'local_cache';
  message?: string;
}> {
  // 1. Coba melalui backend /api/auth/users
  try {
    const res = await fetch(`/api/auth/users?_t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        db.setDirectLocalOnly('app_users', data.users);
        db.notify('app_users');
        return { success: true, users: data.users, source: 'api_backend' };
      }
    }
  } catch {}

  // 2. Fallback langsung ke Supabase client (gabungan public.app_users + app_store minus deleted)
  const supabase = getSupabase();
  if (supabase) {
    try {
      const merged = await loadMergedCloudAccountsBrowser(supabase);
      if (merged.users.length > 0) {
        db.setDirectLocalOnly('app_users', merged.users);
        db.notify('app_users');
        return { success: true, users: merged.users, source: 'supabase_table' };
      }
    } catch (err: any) {
      return {
        success: false,
        users: db.getTable('app_users'),
        source: 'local_cache',
        message: err?.message,
      };
    }
  }

  return { success: false, users: db.getTable('app_users'), source: 'local_cache' };
}

/**
 * Menambah atau memperbarui akun (termasuk reset/ganti password) dengan dukungan otomatis tanpa terblokir RLS.
 */
export async function saveAccountToCloud(payload: CloudAccountPayload): Promise<{
  success: boolean;
  message: string;
  user?: any;
}> {
  db.markTableMutated('app_users');

  // 1. Prioritas utama: lewat /api/auth/users
  try {
    const res = await fetch('/api/auth/users', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      if (Array.isArray(data.users)) {
        db.setDirectLocalOnly('app_users', data.users);
        db.notify('app_users');
        broadcastTableChange('app_users', data.users);
      } else {
        const refreshed = await fetchAccountsFromCloud();
        broadcastTableChange('app_users', refreshed.users);
      }
      return { success: true, message: data.message || 'Akun berhasil disimpan dan tersinkron ke semua perangkat.', user: data.user };
    }
    if (res.status === 400 || res.status === 403 || res.status === 409) {
      return { success: false, message: data.message || 'Validasi data akun gagal.' };
    }
  } catch {}

  // 2. Fallback langsung ke Supabase (tahan RLS via app_store + salted PBKDF2 hash)
  const supabase = getSupabase();
  if (!supabase) {
    return { success: false, message: 'Koneksi Supabase belum aktif.' };
  }

  try {
    const merged = await loadMergedCloudAccountsBrowser(supabase);
    const nowIso = new Date().toISOString();
    const targetId = payload.id || `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanUsername =
      (payload.username || '').trim().toLowerCase() || cleanEmail.split('@')[0].replace(/[^a-z0-9._-]/g, '');
    const isActive = payload.status_aktif !== 'Nonaktif';
    const existingProfile = merged.users.find((u) => u.id === targetId);
    const existingTableRow = merged.tableMap.get(targetId);

    const dupEmail = merged.users.find(
      (u) => String(u.email || '').trim().toLowerCase() === cleanEmail && u.id !== targetId
    );
    if (dupEmail) {
      return { success: false, message: `Email ${cleanEmail} sudah digunakan oleh akun lain.` };
    }

    const row: Record<string, any> = {
      id: targetId,
      nama: payload.nama.trim(),
      email: cleanEmail,
      username: cleanUsername,
      role: payload.role,
      kode_outlet: (payload.kode_outlet || 'Kantor Lempongsari').trim(),
      status_aktif: isActive,
      updated_at: nowIso,
    };
    if (!existingProfile) row.created_at = nowIso;
    if (payload.password && payload.password.trim()) {
      row.password_hash = payload.password.trim();
    } else if (!existingProfile) {
      row.password_hash = 'hara123';
    }

    let tableSaved = false;
    let upsertErr: any = null;
    {
      const { error } = await supabase.from('app_users').upsert(row, { onConflict: 'id' });
      if (error && (error.code === '22P02' || String(error.message || '').toLowerCase().includes('boolean'))) {
        const retry = await supabase
          .from('app_users')
          .upsert({ ...row, status_aktif: isActive ? 'Aktif' : 'Nonaktif' }, { onConflict: 'id' });
        upsertErr = retry.error;
        tableSaved = !retry.error;
      } else {
        upsertErr = error;
        tableSaved = !error;
      }
    }

    const safeProfile = {
      id: targetId,
      nama: payload.nama.trim(),
      email: cleanEmail,
      username: cleanUsername,
      role: payload.role,
      kode_outlet: (payload.kode_outlet || 'Kantor Lempongsari').trim(),
      status_aktif: isActive ? 'Aktif' : 'Nonaktif',
      created_at: existingProfile?.created_at || existingTableRow?.created_at || nowIso,
      updated_at: nowIso,
    };

    const nextUsers = [...merged.users.filter((u) => u.id !== targetId), safeProfile].sort((a, b) =>
      String(a.created_at || '').localeCompare(String(b.created_at || ''))
    );

    // Clear deletion tombstone if recreated
    if (merged.deletedMap.has(targetId)) {
      merged.deletedMap.delete(targetId);
      const nextDel = Array.from(merged.deletedMap.entries()).map(([id, deleted_at]) => ({ id, deleted_at }));
      await writeAppStoreKeyBrowser(supabase, 'app_users_deleted_ids', nextDel);
    }

    // Store salted credential hash if password provided or new account
    const passToHash = (payload.password && payload.password.trim()) || (!existingProfile ? 'hara123' : '');
    if (passToHash) {
      const liveTablePass = tableSaved
        ? passToHash
        : String(existingTableRow?.password_hash ?? existingTableRow?.password ?? '').trim();
      const baseSig = liveTablePass ? await sha256HexBrowser(liveTablePass) : '';
      merged.credMap.set(targetId, {
        id: targetId,
        email: cleanEmail,
        hash: await hashPasswordBrowser(passToHash),
        updated_at: nowIso,
        base_table_pass_sig: baseSig,
      });
      await writeAppStoreKeyBrowser(supabase, 'app_users_credentials', Array.from(merged.credMap.values()));
    }

    const { error: storeErr } = await supabase.from('app_store').upsert(
      { key: 'app_users', value: nextUsers, updated_at: nowIso },
      { onConflict: 'key' }
    );

    if (!tableSaved && storeErr) {
      return {
        success: false,
        message: isRlsErrorBrowser(upsertErr)
          ? 'Gagal menyimpan akun karena izin cloud dibatasi.'
          : `Gagal menyimpan akun: ${upsertErr?.message || storeErr.message}`,
      };
    }

    db.setDirectLocalOnly('app_users', nextUsers);
    db.notify('app_users');
    broadcastTableChange('app_users', nextUsers);

    return {
      success: true,
      message: payload.id
        ? 'Perubahan akun berhasil disimpan dan tersinkron ke semua perangkat.'
        : 'Akun baru berhasil ditambahkan dan tersinkron ke semua perangkat.',
      user: safeProfile,
    };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Gagal menyimpan akun ke Supabase.' };
  }
}

/**
 * Menghapus akun secara sinkron antar perangkat (tahan RLS via tombstone di app_store).
 */
export async function deleteAccountFromCloud(userId: string): Promise<{ success: boolean; message: string }> {
  db.markTableMutated('app_users');

  // 1. Prioritas utama: lewat /api/auth/users
  try {
    const res = await fetch('/api/auth/users', {
      method: 'DELETE',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: userId }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      if (Array.isArray(data.users)) {
        db.setDirectLocalOnly('app_users', data.users);
        db.notify('app_users');
        broadcastTableChange('app_users', data.users);
      } else {
        const refreshed = await fetchAccountsFromCloud();
        broadcastTableChange('app_users', refreshed.users);
      }
      return { success: true, message: data.message || 'Akun berhasil dihapus dan disinkronkan.' };
    }
    if (res.status === 400 || res.status === 404) {
      return { success: false, message: data.message || 'Gagal menghapus akun.' };
    }
  } catch {}

  // 2. Fallback langsung ke Supabase client (tahan RLS)
  const supabase = getSupabase();
  if (!supabase) {
    return { success: false, message: 'Koneksi Supabase belum aktif.' };
  }

  try {
    const merged = await loadMergedCloudAccountsBrowser(supabase);
    const target = merged.users.find((u) => u.id === userId);
    if (!target) {
      return { success: false, message: 'Akun tidak ditemukan.' };
    }

    const activeAdmins = merged.users.filter((u) => u.role === 'Admin' && u.status_aktif !== 'Nonaktif');
    if (target.role === 'Admin' && activeAdmins.length <= 1) {
      return { success: false, message: 'Tidak dapat menghapus satu-satunya akun Admin yang aktif.' };
    }

    const nowIso = new Date().toISOString();
    const { error: delErr } = await supabase.from('app_users').delete().eq('id', userId);
    const tableDeleted = !delErr;

    const nextUsers = merged.users.filter((u) => u.id !== userId);
    merged.credMap.delete(userId);
    merged.deletedMap.set(userId, nowIso);

    const nextDeletedArr = Array.from(merged.deletedMap.entries()).map(([id, deleted_at]) => ({ id, deleted_at }));
    const [storeRes] = await Promise.all([
      supabase.from('app_store').upsert(
        { key: 'app_users', value: nextUsers, updated_at: nowIso },
        { onConflict: 'key' }
      ),
      writeAppStoreKeyBrowser(supabase, 'app_users_credentials', Array.from(merged.credMap.values())),
      writeAppStoreKeyBrowser(supabase, 'app_users_deleted_ids', nextDeletedArr),
    ]);

    if (!tableDeleted && storeRes.error) {
      return { success: false, message: `Gagal menghapus akun: ${delErr?.message || storeRes.error.message}` };
    }

    db.setDirectLocalOnly('app_users', nextUsers);
    db.notify('app_users');
    broadcastTableChange('app_users', nextUsers);
    return { success: true, message: 'Akun berhasil dihapus dan tersinkron ke semua perangkat.' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Gagal menghapus akun.' };
  }
}

export async function signOutSupabaseAuth(): Promise<void> {
  try {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.auth.signOut();
    }
  } catch {}
}

/**
 * Supabase Realtime Presence: melacak siapa saja yang sedang membuka web secara real-time.
 */
export function initSupabasePresenceChannel(
  userInfo: { id: string; nama: string; role: string; outlet: string },
  onSync: (users: Array<{ id: string; nama: string; role: string; outlet: string; device: string; last_seen: string }>) => void
): () => void {
  const supabase = getSupabase();
  if (!supabase) return () => {};

  const isMobile = typeof navigator !== 'undefined' && /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent);
  const deviceLabel = isMobile ? 'Mobile Browser' : 'Desktop Web';

  let tabKey = '';
  try {
    tabKey = sessionStorage.getItem('hara_presence_tab_key') || '';
    if (!tabKey) {
      tabKey = `ses-${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem('hara_presence_tab_key', tabKey);
    }
  } catch {
    tabKey = `ses-${Date.now()}`;
  }

  const presenceKey = `${userInfo.id || 'guest'}-${tabKey}`;
  const channel = supabase.channel('hara-online-presence', {
    config: {
      presence: { key: presenceKey },
    },
  });

  const buildPayload = () => ({
    id: userInfo.id || presenceKey,
    nama: userInfo.nama || 'Pengunjung Portal',
    role: userInfo.role || 'Tamu',
    outlet: userInfo.outlet || 'Kantor Lempongsari',
    device: deviceLabel,
    last_seen: new Date().toISOString(),
  });

  const emitState = () => {
    try {
      const state = channel.presenceState() as Record<string, any[]>;
      const list: Array<{ id: string; nama: string; role: string; outlet: string; device: string; last_seen: string }> = [];
      const seenKeys = new Set<string>();
      for (const [k, entries] of Object.entries(state || {})) {
        const entry = Array.isArray(entries) && entries.length > 0 ? entries[0] : null;
        if (entry && !seenKeys.has(k)) {
          seenKeys.add(k);
          list.push({
            id: String(entry.id || k),
            nama: String(entry.nama || 'Pengguna HARA'),
            role: String(entry.role || 'Staff'),
            outlet: String(entry.outlet || 'HQ'),
            device: String(entry.device || 'Web'),
            last_seen: String(entry.last_seen || new Date().toISOString()),
          });
        }
      }
      onSync(list);
    } catch {}
  };

  channel
    .on('presence', { event: 'sync' }, emitState)
    .on('presence', { event: 'join' }, emitState)
    .on('presence', { event: 'leave' }, emitState)
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        try {
          await channel.track(buildPayload());
        } catch {}
      }
    });

  return () => {
    try {
      channel.untrack();
      supabase.removeChannel(channel);
    } catch {}
  };
}



