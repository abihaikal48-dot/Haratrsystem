import React, { useState, useEffect, Suspense, lazy } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import { Sidebar, NavTab, ROLE_PERMISSIONS } from './components/Sidebar';
import { Header } from './components/Header';
import { OfflineStatusBanner } from './components/OfflineStatusBanner';
import { BottomNav } from './components/BottomNav';
import type { FieldDef, ColumnDef } from './components/CrudSection';
import type { OperasionalSubTab } from './components/OperasionalLapanganView';
import type { PelatihanSubTab } from './components/PelatihanEvaluasiView';
import { LoginPage } from './components/LoginPage';
import { WelcomeLandingPage } from './components/WelcomeLandingPage';
import { PageHeaderBanner } from './components/PageHeaderBanner';
import { db } from './lib/storage';
import {
  getSupabaseConfig,
  initSupabaseRealtimeSync,
  testSupabaseConnection,
  pullAllFromSupabase,
  signOutSupabaseAuth,
} from './lib/supabase';
import { startAutoSyncPolling, initClientDataFromServer } from './lib/serverSync';
import { getAuthToken, clearAuthToken, authFetch } from './lib/authSession';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { runDataIntegrityRepair, resolveCanonicalOutletCode } from './lib/dataIntegrityRepair';
import { getReadableOutletName } from './lib/outletAutoCode';
import { getRolePermission, canAccessTab } from './lib/rbac';
import { AppUser, Outlet, BankSOP, Division } from './types';
import { Store, Users } from 'lucide-react';

const isChunkFetchError = (err: unknown): boolean => {
  const msg = String((err as Error)?.message || err || '');
  return /dynamically imported module|loading chunk|loading css chunk|failed to fetch/i.test(msg);
};

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  moduleKey: string
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    const reloadFlag = `hara_chunk_reload_${moduleKey}`;
    let lastError: unknown;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const mod = await factory();
        try {
          sessionStorage.removeItem(reloadFlag);
        } catch {}
        return mod;
      } catch (err) {
        lastError = err;
        if (!isChunkFetchError(err) || attempt === 2) break;
        await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
      }
    }

    if (isChunkFetchError(lastError)) {
      try {
        if (!sessionStorage.getItem(reloadFlag)) {
          sessionStorage.setItem(reloadFlag, '1');
          window.location.reload();
          // Keep Suspense pending while browser reloads to avoid flashing ErrorBoundary
          return new Promise<{ default: T }>(() => {});
        }
      } catch {}
    }

    throw lastError;
  });
}

// Route-level & modal code splitting with retry recovery for fast, resilient mobile loads
const DashboardView = lazyWithRetry(() => import('./components/DashboardView').then((m) => ({ default: m.DashboardView })), 'DashboardView');
const CrudSection = lazyWithRetry(() => import('./components/CrudSection').then((m) => ({ default: m.CrudSection })), 'CrudSection');
const UserManagementView = lazyWithRetry(() => import('./components/UserManagementView').then((m) => ({ default: m.UserManagementView })), 'UserManagementView');
const BantuanView = lazyWithRetry(() => import('./components/BantuanView').then((m) => ({ default: m.BantuanView })), 'BantuanView');
const OperasionalLapanganView = lazyWithRetry(() => import('./components/OperasionalLapanganView').then((m) => ({ default: m.OperasionalLapanganView })), 'OperasionalLapanganView');
const PelatihanEvaluasiView = lazyWithRetry(() => import('./components/PelatihanEvaluasiView').then((m) => ({ default: m.PelatihanEvaluasiView })), 'PelatihanEvaluasiView');
const SistemDanEksporView = lazyWithRetry(() => import('./components/SistemDanEksporView').then((m) => ({ default: m.SistemDanEksporView })), 'SistemDanEksporView');
const KurikulumRoadmapView = lazyWithRetry(() => import('./components/KurikulumRoadmapView').then((m) => ({ default: m.KurikulumRoadmapView })), 'KurikulumRoadmapView');
const UjianKruPublicView = lazyWithRetry(() => import('./components/UjianKruPublicView').then((m) => ({ default: m.UjianKruPublicView })), 'UjianKruPublicView');
const HaraCultureView = lazyWithRetry(() => import('./components/culture/HaraCultureView').then((m) => ({ default: m.HaraCultureView })), 'HaraCultureView');
const StationWorkspaceView = lazyWithRetry(() => import('./components/stations/StationWorkspaceView').then((m) => ({ default: m.StationWorkspaceView })), 'StationWorkspaceView');
const UnifiedLaporanEksekutifView = lazyWithRetry(() => import('./components/reports/UnifiedLaporanEksekutifView').then((m) => ({ default: m.UnifiedLaporanEksekutifView })), 'UnifiedLaporanEksekutifView');
const UnifiedTrainingOJTView = lazyWithRetry(() => import('./components/trainer/UnifiedTrainingOJTView').then((m) => ({ default: m.UnifiedTrainingOJTView })), 'UnifiedTrainingOJTView');
const EfektivitasTrainingPage = lazyWithRetry(() => import('./components/trainer/EfektivitasTrainingPage').then((m) => ({ default: m.EfektivitasTrainingPage })), 'EfektivitasTrainingPage');

const CommandPaletteModal = lazyWithRetry(() => import('./components/CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal })), 'CommandPaletteModal');

const ViewLoadingFallback: React.FC = () => (
  <div className="w-full py-16 flex flex-col items-center justify-center gap-3 text-[#5c534c]">
    <span className="w-7 h-7 rounded-full border-2 border-black/10 border-t-[#7a2426] animate-spin" />
    <span className="text-xs font-medium">Memuat modul Hara TROS...</span>
  </div>
);

export function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return db.isLoggedIn();
  });
  const [publicMode, setPublicMode] = useState<'login' | 'public_ujian'>(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#ujian')) {
      return 'public_ujian';
    }
    return 'login';
  });
  const [showWelcomeLanding, setShowWelcomeLanding] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.location.hash.startsWith('#ujian')) return false;
    if (db.isLoggedIn()) return false;
    try {
      return sessionStorage.getItem('hara_tros_welcome_seen_v1') !== '1';
    } catch {
      return true;
    }
  });
  const [directExamParams, setDirectExamParams] = useState<{
    outletCode: string;
    namaKru: string;
    divisi: 'Semua' | Division;
  } | null>(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#ujian?')) {
      const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
      const outletCode = params.get('outlet') || '';
      if (outletCode) {
        return { outletCode, namaKru: params.get('nama') || '', divisi: 'Semua' };
      }
    }
    return null;
  });

  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AppUser>(db.getCurrentUser());
  const [selectedOutletCode, setSelectedOutletCode] = useState<string>('ALL');
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [sopList, setSopList] = useState<BankSOP[]>([]);

  // Modals
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [globalToast, setGlobalToast] = useState<string | null>(null);

  // Master tab sub-view ('outlets' | 'kru')
  const [masterSubTab, setMasterSubTab] = useState<'outlets' | 'kru'>('outlets');

  const showToast = (msg: string) => {
    setGlobalToast(msg);
    setTimeout(() => setGlobalToast(null), 3500);
  };

  const refreshAppData = () => {
    const latestUser = db.getCurrentUser();
    const allUsers = db.getTable<AppUser>('app_users');
    const syncedProfile = latestUser
      ? allUsers.find((u) => u.id === latestUser.id || u.email?.toLowerCase() === latestUser.email?.toLowerCase())
      : null;
    const resolvedUser: AppUser = syncedProfile
      ? {
          ...latestUser,
          nama: syncedProfile.nama || latestUser.nama,
          email: syncedProfile.email || latestUser.email,
          role: syncedProfile.role || latestUser.role,
          kode_outlet: syncedProfile.kode_outlet || latestUser.kode_outlet,
          status_aktif: syncedProfile.status_aktif || latestUser.status_aktif,
        }
      : latestUser;

    setCurrentUser((prev) => {
      if (
        prev &&
        resolvedUser &&
        prev.id === resolvedUser.id &&
        prev.role === resolvedUser.role &&
        prev.nama === resolvedUser.nama &&
        prev.email === resolvedUser.email &&
        prev.kode_outlet === resolvedUser.kode_outlet
      ) {
        return prev;
      }
      if (syncedProfile && resolvedUser && db.isLoggedIn()) {
        db.setCurrentUser(resolvedUser);
      }
      return resolvedUser;
    });
    setOutlets(db.getTable<Outlet>('outlets'));
    setSopList(db.getTable<BankSOP>('bank_sop'));
  };

  useEffect(() => {
    // Jalankan perbaikan data lokal idempoten (50/30/20, bersihkan batch kosong, rapikan outlet)
    runDataIntegrityRepair({ pushToCloud: false })
      .then(() => refreshAppData())
      .catch(() => refreshAppData());

    const unsub = db.subscribe('*', refreshAppData);

    // Inisialisasi Supabase sebagai Database Cloud Utama
    let unsubSupabase = () => {};
    const { isConfigured } = getSupabaseConfig();
    if (isConfigured) {
      testSupabaseConnection().then((res) => {
        if (res.success) {
          pullAllFromSupabase().then(async () => {
            await runDataIntegrityRepair({ pushToCloud: false }).catch(() => {});
            refreshAppData();
          });
        }
      });
      unsubSupabase = initSupabaseRealtimeSync();
    }

    // Verifikasi sesi via cookie HttpOnly (atau token in-memory) saat startup
    if (db.isLoggedIn() || getAuthToken()) {
      authFetch('/api/auth/me', { cache: 'no-store' })
        .then(async (res) => {
          if (res.status === 401) {
            clearAuthToken();
            db.setLoggedIn(false);
            setIsAuthenticated(false);
            setShowWelcomeLanding(false);
            showToast('Sesi login telah kedaluwarsa. Silakan masuk kembali.');
            return;
          }
          if (res.ok) {
            const payload = await res.json().catch(() => null);
            if (payload?.user) {
              db.setCurrentUser(payload.user);
              setCurrentUser(payload.user);
              setIsAuthenticated(true);
            }
          }
        })
        .catch(() => {});
    }

    // Auto-sync hemat egress: cek delta versi tiap 60 detik + instant Supabase Broadcast
    const stopAutoSync = startAutoSyncPolling(60000);

    const handleHashChange = () => {
      if (window.location.hash.startsWith('#ujian')) {
        if (window.location.hash.includes('?')) {
          const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
          const outletCode = params.get('outlet') || '';
          if (outletCode) {
            setDirectExamParams({ outletCode, namaKru: params.get('nama') || '', divisi: 'Semua' });
          }
        }
        setPublicMode('public_ujian');
      } else if (window.location.hash === '#login') {
        setPublicMode('login');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => {
      unsub();
      unsubSupabase();
      stopAutoSync();
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  // Role-Based Access Control: Route Guard & Outlet Lock for Kepala Outlet
  useEffect(() => {
    if (!isAuthenticated) return;
    const roleConfig = getRolePermission(currentUser?.role);
    if (!canAccessTab(currentUser?.role, currentTab)) {
      setCurrentTab(roleConfig.defaultTab);
    }
    if (!roleConfig.canSwitchGlobalOutlet && currentUser?.kode_outlet) {
      const lockedCode =
        outlets.length > 0
          ? resolveCanonicalOutletCode(currentUser.kode_outlet, outlets)
          : currentUser.kode_outlet;
      if (selectedOutletCode !== lockedCode) {
        setSelectedOutletCode(lockedCode);
      }
    }
  }, [currentUser?.role, currentUser?.kode_outlet, currentTab, isAuthenticated, outlets, selectedOutletCode]);

  const navigateToUjian = () => {
    setPublicMode('public_ujian');
    window.location.hash = '#ujian';
  };

  const navigateToLoginOrDashboard = () => {
    setPublicMode('login');
    window.location.hash = isAuthenticated ? '' : '#login';
  };

  const outletCodeOnly: string[] = Array.from(new Set(outlets.map((o) => o.kode_outlet).filter((c): c is string => Boolean(c))));
  const outletOptions: string[] = ['ALL', ...outletCodeOnly];

  // Field & Column Definitions for all CRUD modules
  // 1. OUTLETS
  const outletCols: ColumnDef[] = [
    { key: 'nama_outlet', label: 'Nama Outlet' },
    { key: 'kode_outlet', label: 'Kode Otomatis' },
    { key: 'alamat', label: 'Alamat', render: (val) => val || <span className="text-[#837971]">-</span> },
    { key: 'kepala_outlet', label: 'Kepala Outlet', render: (val) => val ? <span className="text-[#1f1a17]">{val}</span> : <span className="text-[#837971]">-</span> },
    { key: 'area_supervisor', label: 'Area SPV', render: (val) => val ? <span className="text-[#1f1a17]">{val}</span> : <span className="text-[#837971]">-</span> },
    { key: 'status_aktif', label: 'Status' },
  ];
  const outletFields: FieldDef[] = [
    { name: 'nama_outlet', label: 'Nama Outlet', type: 'text', required: true, placeholder: 'Contoh: Hara Chicken Condongcatur' },
    { name: 'kode_outlet', label: 'Kode Outlet (Otomatis)', type: 'text', required: false, placeholder: 'Terisi otomatis dari Nama Outlet' },
    { name: 'alamat', label: 'Alamat Lengkap', type: 'textarea', required: false, placeholder: 'Alamat outlet (opsional)...' },
    { name: 'kepala_outlet', label: 'Nama Kepala Outlet', type: 'text', required: false, placeholder: 'Kosongkan jika belum ada' },
    { name: 'area_supervisor', label: 'Area Supervisor', type: 'text', required: false, placeholder: 'Kosongkan jika belum ada' },
    { name: 'status_aktif', label: 'Status Aktif', type: 'select', options: ['Aktif', 'Nonaktif'] },
  ];

  // 2. KRU
  const kruCols: ColumnDef[] = [
    { key: 'nama_kru', label: 'Nama Kru' },
    {
      key: 'jenis_kelamin',
      label: 'L/P',
      render: (val) => (
        <span className="text-xs font-medium text-[#5c534c]">
          {val === 'L' ? 'Laki-laki' : val === 'P' ? 'Perempuan' : '-'}
        </span>
      ),
    },
    { key: 'jabatan', label: 'Jabatan / Posisi' },
    { key: 'divisi', label: 'Divisi' },
    {
      key: 'kode_outlet',
      label: 'Outlet',
      render: (val) => {
        const readable = getReadableOutletName(val, outlets);
        return (
          <div className="leading-tight">
            <div className="font-semibold text-[#1f1a17]">{readable}</div>
            {val && val !== readable && (
              <div className="text-[11px] font-mono text-[#837971]">{val}</div>
            )}
          </div>
        );
      },
    },
    { key: 'tanggal_masuk', label: 'Tanggal Masuk' },
    { key: 'catatan', label: 'Catatan Spesialisasi' },
    { key: 'status_aktif', label: 'Status' },
  ];
  const kruFields: FieldDef[] = [
    { name: 'nama_kru', label: 'Nama Lengkap Kru', type: 'text', required: true },
    { name: 'jenis_kelamin', label: 'Jenis Kelamin (L/P)', type: 'select', options: ['', 'L', 'P'] },
    { name: 'jabatan', label: 'Jabatan / Posisi Kerja', type: 'text', placeholder: 'Contoh: Crew Kitchen / Senior Cook / Kasir Utama / Shift Leader / Trainee OJT', defaultValue: 'Crew' },
    { name: 'divisi', label: 'Divisi Operasional', type: 'select', options: ['Kitchen', 'Helper', 'Geprek', 'Kasir'] },
    { name: 'kode_outlet', label: 'Nama Outlet Penempatan', type: 'outletName', required: true, placeholder: 'Pilih atau ketik nama outlet (kode otomatis)...' },
    { name: 'tanggal_masuk', label: 'Tanggal Masuk Kerja', type: 'date', required: true },
    { name: 'catatan', label: 'Catatan / Potensi', type: 'textarea', placeholder: 'Keahlian atau area fokus...' },
    { name: 'status_aktif', label: 'Status Aktif', type: 'select', options: ['Aktif', 'Nonaktif'] },
  ];

  // 3. TNA
  const tnaCols: ColumnDef[] = [
    { key: 'tanggal', label: 'Tanggal' },
    { key: 'kode_outlet', label: 'Outlet' },
    { key: 'divisi', label: 'Divisi' },
    { key: 'deskripsi_gap', label: 'Temuan Gap Kompetensi' },
    { key: 'jenis_gap', label: 'Jenis Gap' },
    { key: 'prioritas', label: 'Prioritas' },
    { key: 'rencana_tindak_lanjut', label: 'Rencana Tindak Lanjut' },
    { key: 'status', label: 'Status' },
  ];
  const tnaFields: FieldDef[] = [
    { name: 'tanggal', label: 'Tanggal Temuan', type: 'date', required: true },
    { name: 'kode_outlet', label: 'Outlet', type: 'select', options: outletCodeOnly },
    { name: 'divisi', label: 'Divisi Terkait', type: 'select', options: ['Kitchen', 'Helper', 'Geprek', 'Kasir'] },
    { name: 'sumber_temuan', label: 'Sumber Temuan', type: 'text', placeholder: 'Contoh: Audit Trainer / Mystery Shopper' },
    { name: 'deskripsi_gap', label: 'Deskripsi Gap / Masalah', type: 'textarea', required: true },
    { name: 'jenis_gap', label: 'Jenis Gap', type: 'select', options: ['Pengetahuan', 'Keterampilan', 'Sikap/Konsistensi'] },
    { name: 'prioritas', label: 'Prioritas Masalah', type: 'select', options: ['Tinggi', 'Sedang', 'Rendah'] },
    { name: 'rencana_tindak_lanjut', label: 'Rencana Tindak Lanjut Training', type: 'textarea', required: true },
    { name: 'status', label: 'Status Penanganan', type: 'select', options: ['Belum', 'Proses', 'Selesai'] },
  ];

  // 4. RENCANA TRAINING
  const rencanaCols: ColumnDef[] = [
    { key: 'tanggal_pelaksanaan', label: 'Jadwal' },
    { key: 'kode_outlet', label: 'Outlet' },
    { key: 'topik', label: 'Topik Pelatihan' },
    { key: 'peserta', label: 'Sasaran Peserta' },
    { key: 'metode', label: 'Metode' },
    { key: 'durasi', label: 'Durasi' },
    { key: 'fasilitator', label: 'Trainer / PIC' },
    { key: 'status', label: 'Status' },
  ];
  const rencanaFields: FieldDef[] = [
    { name: 'tanggal_pelaksanaan', label: 'Tanggal Pelaksanaan', type: 'date', required: true },
    { name: 'kode_outlet', label: 'Outlet Target', type: 'select', options: outletCodeOnly },
    { name: 'topik', label: 'Topik Pelatihan', type: 'text', required: true },
    { name: 'tujuan_pembelajaran', label: 'Tujuan Pembelajaran', type: 'textarea', required: true },
    { name: 'peserta', label: 'Peserta Pelatihan', type: 'text', placeholder: 'Nama kru atau divisi...' },
    { name: 'metode', label: 'Metode Training', type: 'text', placeholder: 'Contoh: Demonstrasi Praktik Langsung' },
    { name: 'durasi', label: 'Durasi Pelatihan', type: 'text', placeholder: '90 Menit' },
    { name: 'alat_bantu', label: 'Alat Bantu / Bahan', type: 'text', placeholder: 'Termometer, Timer, SOP Sheet' },
    { name: 'fasilitator', label: 'Trainer Fasilitator', type: 'text', placeholder: 'Nama Trainer' },
    { name: 'status', label: 'Status', type: 'select', options: ['Direncanakan', 'Berjalan', 'Selesai', 'Dibatalkan'] },
  ];

  // 5. OBSERVASI LAPANGAN
  const obsCols: ColumnDef[] = [
    { key: 'tanggal_shift', label: 'Shift & Waktu' },
    { key: 'kode_outlet', label: 'Outlet' },
    { key: 'nama_kru', label: 'Kru Diamati' },
    { key: 'divisi', label: 'Divisi' },
    { key: 'standar_sop_diamati', label: 'Standar SOP' },
    { key: 'hasil', label: 'Hasil Observasi' },
    { key: 'catatan_detail', label: 'Catatan Lapangan' },
  ];
  const obsFields: FieldDef[] = [
    { name: 'tanggal_shift', label: 'Tanggal & Shift', type: 'text', required: true, placeholder: '15/08/2026 - Siang (Peak Hour)' },
    { name: 'kode_outlet', label: 'Outlet', type: 'select', options: outletCodeOnly },
    { name: 'nama_kru', label: 'Nama Kru', type: 'text', required: true },
    { name: 'divisi', label: 'Divisi', type: 'select', options: ['Kitchen', 'Helper', 'Geprek', 'Kasir'] },
    { name: 'standar_sop_diamati', label: 'Standar SOP Diamati', type: 'text', required: true },
    { name: 'hasil', label: 'Hasil Evaluasi', type: 'select', options: ['Sesuai Standar', 'Perlu Perbaikan', 'Kritis'] },
    { name: 'catatan_detail', label: 'Catatan Detail Temuan', type: 'textarea' },
    { name: 'rencana_follow_up', label: 'Rencana Tindak Lanjut', type: 'textarea' },
  ];

  // 6. COACHING LOG (GROW)
  const coachingCols: ColumnDef[] = [
    { key: 'tanggal', label: 'Tanggal' },
    { key: 'kode_outlet', label: 'Outlet' },
    { key: 'nama_kru', label: 'Kru Dicoach' },
    { key: 'goal', label: 'Goal (Tujuan)' },
    { key: 'options', label: 'Options (Pilihan)' },
    { key: 'will', label: 'Will (Komitmen)' },
    { key: 'hasil_follow_up', label: 'Follow Up' },
  ];
  const coachingFields: FieldDef[] = [
    { name: 'tanggal', label: 'Tanggal Sesi', type: 'date', required: true },
    { name: 'kode_outlet', label: 'Outlet', type: 'select', options: outletCodeOnly },
    { name: 'nama_kru', label: 'Nama Kru', type: 'text', required: true },
    { name: 'goal', label: 'Goal (Hasil yang ingin dicapai)', type: 'textarea', required: true },
    { name: 'reality', label: 'Reality (Kondisi saat ini / kendala)', type: 'textarea', required: true },
    { name: 'options', label: 'Options (Pilihan tindakan yang disepakati)', type: 'textarea', required: true },
    { name: 'will', label: 'Will (Komitmen spesifik kru)', type: 'textarea', required: true },
    { name: 'hasil_follow_up', label: 'Hasil Follow-Up / Evaluasi', type: 'textarea' },
  ];

  // 7. GAP ANALYSIS
  const gapCols: ColumnDef[] = [
    { key: 'nama_kru', label: 'Nama Kru' },
    { key: 'divisi', label: 'Divisi' },
    { key: 'kode_outlet', label: 'Outlet' },
    { key: 'kompetensi_dinilai', label: 'Kompetensi Dinilai' },
    { key: 'skor_standar', label: 'Standar' },
    { key: 'skor_aktual', label: 'Aktual' },
    { key: 'gap_score', label: 'Gap' },
    { key: 'rekomendasi', label: 'Rekomendasi' },
  ];
  const gapFields: FieldDef[] = [
    { name: 'nama_kru', label: 'Nama Kru', type: 'text', required: true },
    { name: 'divisi', label: 'Divisi', type: 'select', options: ['Kitchen', 'Helper', 'Geprek', 'Kasir'] },
    { name: 'kode_outlet', label: 'Outlet', type: 'select', options: outletCodeOnly },
    { name: 'kompetensi_dinilai', label: 'Kompetensi / SOP', type: 'text', required: true },
    { name: 'skor_standar', label: 'Skor Standar (Target)', type: 'number', defaultValue: 3, required: true },
    { name: 'skor_aktual', label: 'Skor Aktual Kru', type: 'number', defaultValue: 2, required: true },
    { name: 'rekomendasi', label: 'Rekomendasi Solusi', type: 'textarea', required: true },
  ];

  // 8. KARTU KELUHAN
  const keluhanCols: ColumnDef[] = [
    { key: 'tanggal_shift', label: 'Tanggal & Shift' },
    { key: 'kode_outlet', label: 'Outlet' },
    { key: 'tipe', label: 'Tipe Keluhan' },
    { key: 'deskripsi_keluhan', label: 'Isi Keluhan Pelanggan' },
    { key: 'nama_kru_terkait', label: 'Kru Terkait' },
    { key: 'tindakan_diambil', label: 'Tindakan Selesai' },
    { key: 'status', label: 'Status' },
  ];
  const keluhanFields: FieldDef[] = [
    { name: 'tanggal_shift', label: 'Tanggal & Shift Kejadian', type: 'text', required: true },
    { name: 'kode_outlet', label: 'Outlet', type: 'select', options: outletCodeOnly },
    { name: 'tipe', label: 'Kategori Keluhan', type: 'select', options: ['Produk/Rasa', 'Pelayanan/Kasir', 'Kebersihan', 'Kecepatan', 'Lainnya'] },
    { name: 'deskripsi_keluhan', label: 'Deskripsi Keluhan', type: 'textarea', required: true },
    { name: 'nama_kru_terkait', label: 'Kru Terkait (Jika ada)', type: 'text' },
    { name: 'tindakan_diambil', label: 'Tindakan Cepat Dilakukan', type: 'textarea', required: true },
    { name: 'status', label: 'Status Kasus', type: 'select', options: ['Dalam kajian', 'Selesai', 'Eskalasi'] },
    { name: 'tindak_lanjut_training', label: 'Tindak Lanjut Pelatihan', type: 'textarea' },
  ];

  // 9. TALENT TRACKER
  const talentCols: ColumnDef[] = [
    { key: 'nama_kandidat', label: 'Nama Kru' },
    { key: 'divisi', label: 'Divisi Asal' },
    { key: 'kode_outlet', label: 'Outlet' },
    { key: 'target_posisi', label: 'Target Posisi Promosi' },
    { key: 'tanggung_jawab_uji_coba', label: 'Proyek Uji Coba' },
    { key: 'progres_terkini', label: 'Progres Kesiapan' },
    { key: 'target_waktu_siap', label: 'Target Siap' },
  ];
  const talentFields: FieldDef[] = [
    { name: 'nama_kandidat', label: 'Nama Kandidat Kru', type: 'text', required: true },
    { name: 'divisi', label: 'Divisi Asal', type: 'select', options: ['Kitchen', 'Helper', 'Geprek', 'Kasir'] },
    { name: 'kode_outlet', label: 'Outlet', type: 'select', options: outletCodeOnly },
    { name: 'target_posisi', label: 'Target Posisi Promosi', type: 'text', required: true, placeholder: 'Contoh: Head Cook / Head Cashier' },
    { name: 'tanggung_jawab_uji_coba', label: 'Tanggung Jawab Penugasan', type: 'textarea', required: true },
    { name: 'progres_terkini', label: 'Progres / Evaluasi Terkini', type: 'text', required: true, placeholder: '80% - Sangat cakap...' },
    { name: 'target_waktu_siap', label: 'Target Waktu Siap Promosi', type: 'text', required: true, placeholder: 'Oktober 2026' },
  ];

  // 10. BANK SOP
  const sopCols: ColumnDef[] = [
    { key: 'kategori', label: 'Kategori' },
    { key: 'judul_sop', label: 'Judul Standar SOP' },
    { key: 'langkah', label: 'Langkah Operasional' },
    { key: 'sumber', label: 'Sumber Dokumen' },
    { key: 'status_aktif', label: 'Status' },
  ];
  const sopFields: FieldDef[] = [
    { name: 'kategori', label: 'Kategori SOP', type: 'text', required: true, placeholder: 'Kitchen & Frying' },
    { name: 'judul_sop', label: 'Judul SOP', type: 'text', required: true, placeholder: 'SOP Penggorengan...' },
    { name: 'langkah', label: 'Langkah-Langkah Kerja (Satu per baris)', type: 'arrayLines', required: true },
    { name: 'sumber', label: 'Sumber / Versi Dokumen', type: 'text', defaultValue: 'Buku Standar Hara Chicken 2026' },
    { name: 'status_aktif', label: 'Status', type: 'select', options: ['Aktif', 'Nonaktif'] },
  ];

  // 11. BANK SOAL
  const soalCols: ColumnDef[] = [
    { key: 'topik', label: 'Topik' },
    { key: 'divisi', label: 'Divisi' },
    { key: 'pertanyaan', label: 'Pertanyaan' },
    { key: 'jawaban_benar', label: 'Kunci' },
    { key: 'bobot', label: 'Bobot Poin' },
    { key: 'status_aktif', label: 'Status' },
  ];
  const soalFields: FieldDef[] = [
    { name: 'topik', label: 'Topik Soal', type: 'text', required: true, placeholder: 'Kitchen & Frying' },
    { name: 'divisi', label: 'Divisi', type: 'select', options: ['Kitchen', 'Helper', 'Geprek', 'Kasir'] },
    { name: 'pertanyaan', label: 'Pertanyaan Soal Ujian', type: 'textarea', required: true },
    { name: 'opsi_a', label: 'Pilihan Jawaban A', type: 'text', required: true },
    { name: 'opsi_b', label: 'Pilihan Jawaban B', type: 'text', required: true },
    { name: 'opsi_c', label: 'Pilihan Jawaban C', type: 'text', required: true },
    { name: 'opsi_d', label: 'Pilihan Jawaban D', type: 'text', required: true },
    { name: 'jawaban_benar', label: 'Kunci Jawaban Benar', type: 'select', options: ['A', 'B', 'C', 'D'] },
    { name: 'bobot', label: 'Bobot Poin Soal', type: 'number', defaultValue: 20, required: true },
    { name: 'status_aktif', label: 'Status', type: 'select', options: ['Aktif', 'Nonaktif'] },
  ];

  // Global Cmd+K / Ctrl+K shortcut for Quick Search Command Palette
  useEffect(() => {
    if (!isAuthenticated) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticated]);

  const handleProceedFromWelcome = () => {
    try {
      sessionStorage.setItem('hara_tros_welcome_seen_v1', '1');
    } catch {
      // Ignore storage restrictions
    }
    setShowWelcomeLanding(false);
  };

  const handleLogout = () => {
    signOutSupabaseAuth().catch(() => {});
    db.logout();
    try {
      sessionStorage.setItem('hara_tros_welcome_seen_v1', '1');
    } catch {
      // Ignore
    }
    setShowWelcomeLanding(false);
    setIsAuthenticated(false);
    navigateToLoginOrDashboard();
    showToast('Berhasil logout dari sistem.');
  };

  // If not logged in, render Public Portal (Welcome Landing -> Login Page, or Crew Exam Page)
  if (!isAuthenticated) {
    return (
      <MotionConfig reducedMotion="user">
        <AnimatePresence mode="wait">
          {publicMode === 'public_ujian' ? (
            <motion.div
              key="public-ujian"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <Suspense fallback={<ViewLoadingFallback />}>
                <UjianKruPublicView
                  onBackToHome={() => {
                    setDirectExamParams(null);
                    navigateToLoginOrDashboard();
                  }}
                  onGoToAdminLogin={() => {
                    setDirectExamParams(null);
                    handleProceedFromWelcome();
                    navigateToLoginOrDashboard();
                  }}
                  initialOutlet={directExamParams?.outletCode}
                  initialNamaKru={directExamParams?.namaKru}
                  initialDivisi={directExamParams?.divisi}
                />
              </Suspense>
            </motion.div>
          ) : showWelcomeLanding ? (
            <motion.div
              key="welcome-landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <WelcomeLandingPage
                onProceedToLogin={handleProceedFromWelcome}
                onOpenPublicExam={navigateToUjian}
              />
            </motion.div>
          ) : (
            <motion.div
              key="login-page"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <LoginPage
                onLoginSuccess={(user) => {
                  try {
                    sessionStorage.setItem('hara_tros_welcome_seen_v1', '1');
                  } catch {
                    // Ignore
                  }
                  setShowWelcomeLanding(false);
                  setIsAuthenticated(true);
                  setCurrentUser(user);
                  window.location.hash = '';
                  showToast(`Selamat datang kembali, ${user.nama}!`);
                  // Tarik data lengkap terautentikasi segera setelah token sesi aktif
                  initClientDataFromServer({ refresh: true })
                    .then(() => refreshAppData())
                    .catch(() => {});
                }}
                onOpenPublicExam={navigateToUjian}
                onStartDirectKruExam={(params) => {
                  setDirectExamParams(params);
                  setPublicMode('public_ujian');
                  window.location.hash = '#ujian';
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    );
  }

  // If logged in, but user deliberately opened public exam preview
  if (publicMode === 'public_ujian') {
    return (
      <MotionConfig reducedMotion="user">
        <motion.div
          key="auth-public-ujian"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <Suspense fallback={<ViewLoadingFallback />}>
            <UjianKruPublicView
              onBackToHome={() => {
                setDirectExamParams(null);
                navigateToLoginOrDashboard();
              }}
              onGoToAdminLogin={() => {
                setDirectExamParams(null);
                navigateToLoginOrDashboard();
              }}
              initialOutlet={directExamParams?.outletCode}
              initialNamaKru={directExamParams?.namaKru}
              initialDivisi={directExamParams?.divisi}
            />
          </Suspense>
        </motion.div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="h-[2px] w-full hara-accent-top fixed top-0 inset-x-0 z-50 pointer-events-none" aria-hidden="true" />
    <div className="relative flex min-h-screen pt-[2px] bg-[#faf6f1] text-[#1f1a17] selection:bg-[#7a2426]/15 selection:text-[#1f1a17]">
      {/* Toast Notification */}
      <AnimatePresence>
        {globalToast && (
          <motion.div
            key="global-toast"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-20 sm:bottom-6 right-5 z-50 bg-[#1f1a17] text-white px-4 py-2.5 rounded-2xl shadow-lg flex items-center gap-2.5 text-xs font-medium"
          >
            <span className="w-2 h-2 rounded-full bg-[#c29238] shrink-0" />
            <span>{globalToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        currentUser={currentUser}
        onOpenPublicExam={navigateToUjian}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onLogout={handleLogout}
      />

      {/* Main Content Viewport */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Flush Sticky Top Header */}
        <Header
          currentTab={currentTab}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          currentUser={currentUser}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          selectedOutletCode={selectedOutletCode}
          onSelectOutletCode={setSelectedOutletCode}
          outlets={outlets}
          onLogout={handleLogout}
        />
        <OfflineStatusBanner />

        {/* Workspace Viewport */}
        <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6 max-w-7xl w-full mx-auto pb-24 md:pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              <ErrorBoundary resetKey={currentTab} fallbackTitle="Modul gagal dimuat">
                <Suspense fallback={<ViewLoadingFallback />}>
          {currentTab === 'dashboard' && (
            <DashboardView
              onNavigate={setCurrentTab}
              selectedOutletCode={selectedOutletCode}
              onSelectOutletCode={setSelectedOutletCode}
              currentUser={currentUser}
            />
          )}

          {currentTab === 'budaya-hara' && (
            <HaraCultureView />
          )}

          {currentTab === 'stasiun-kerja' && (
            <StationWorkspaceView
              onOpenStationExam={(station) => {
                setDirectExamParams({
                  outletCode: selectedOutletCode !== 'ALL' ? selectedOutletCode : (outlets[0]?.kode_outlet || 'Kantor Lempongsari'),
                  namaKru: 'Kru Lapangan',
                  divisi: station,
                });
                setPublicMode('public_ujian');
                window.location.hash = '#ujian';
              }}
            />
          )}

          {currentTab === 'kurikulum-onboarding' && (
            <KurikulumRoadmapView
              selectedOutletCode={selectedOutletCode}
            />
          )}

          {(currentTab === 'monitoring-training' || currentTab === 'ojt-30hari') && (
            <UnifiedTrainingOJTView
              selectedOutletCode={selectedOutletCode}
              initialSubTab={currentTab === 'ojt-30hari' ? 'panduan' : 'monitoring'}
              onOpenRaporKru={() => {
                setCurrentTab('laporan-resmi');
              }}
              onOpenEfektivitas={() => {
                setCurrentTab('efektivitas-training');
              }}
            />
          )}

          {currentTab === 'efektivitas-training' && (
            <EfektivitasTrainingPage
              selectedOutletCode={selectedOutletCode}
              currentUser={currentUser}
              onOpenRaporKru={() => setCurrentTab('laporan-resmi')}
            />
          )}

          {currentTab === 'master' && (
            <div className="space-y-6">
              {/* Unified Page Header Banner */}
              <PageHeaderBanner
                category="Data Master"
                title="Data Outlet & Kru Restoran"
                description="Kelola daftar cabang restoran serta data kru aktif, penempatan outlet, dan divisi kerja."
                icon={<Store size={20} />}
                tabs={[
                  {
                    id: 'outlets',
                    label: 'Daftar Outlet',
                    icon: Store,
                    count: outlets.length,
                  },
                  {
                    id: 'kru',
                    label: 'Daftar Kru',
                    icon: Users,
                  },
                ]}
                activeTab={masterSubTab}
                onSelectTab={(id) => setMasterSubTab(id as 'outlets' | 'kru')}
              />

              {masterSubTab === 'outlets' ? (
                <CrudSection
                  table="outlets"
                  title="Daftar Outlet"
                  icon={<Store size={18} className="text-[#96171B]" />}
                  description="Daftar cabang restoran Hara Chicken yang terdaftar di sistem."
                  columns={outletCols}
                  fields={outletFields}
                />
              ) : (
                <CrudSection
                  table="kru"
                  title="Daftar Kru Restoran"
                  icon={<Users size={18} className="text-[#7a2426]" />}
                  description="Data kru operasional, gender (L/P), divisi kerja (Kitchen, Helper, Geprek, Kasir), dan penempatan cabang."
                  columns={kruCols}
                  fields={kruFields}
                  filterOutletCode={selectedOutletCode}
                />
              )}
            </div>
          )}

          {/* Legacy sub-tabs fallback for observasi, coaching, keluhan, talent */}
          {(currentTab === 'observasi' ||
            currentTab === 'coaching' ||
            currentTab === 'keluhan' ||
            currentTab === 'talent') && (
            <OperasionalLapanganView
              allowedSubTabs={['observasi', 'coaching', 'keluhan', 'talent']}
              initialSubTab={currentTab as OperasionalSubTab}
              customCategory="SUPERVISI LAPANGAN"
              customTitle="Supervisi & Pendampingan Kru"
              customDescription="Catatan observasi lapangan, sesi pendampingan kru, tindak lanjut keluhan, dan kandidat promosi."
              selectedOutletCode={selectedOutletCode}
              onSelectOutletCode={setSelectedOutletCode}
            />
          )}

          {/* 2. TNA & RENCANA PELATIHAN (Consolidating tna, gap, rencana) */}
          {(currentTab === 'tna-rencana' ||
            currentTab === 'tna' ||
            currentTab === 'gap' ||
            currentTab === 'rencana') && (
            <OperasionalLapanganView
              allowedSubTabs={['tna', 'gap', 'rencana']}
              initialSubTab={
                currentTab === 'tna-rencana'
                  ? 'tna'
                  : (currentTab as OperasionalSubTab)
              }
              customCategory="PENGEMBANGAN KRU"
              customTitle="Kebutuhan & Jadwal Training Cabang"
              customDescription="Pemetaan kebutuhan materi training per kru, evaluasi kesenjangan kemampuan, dan jadwal pelatihan berkala."
              selectedOutletCode={selectedOutletCode}
              onSelectOutletCode={setSelectedOutletCode}
            />
          )}

          {/* 3. PUSAT EVALUASI & SERTIFIKASI KRU (Consolidating penilaian-teori, penilaian-praktik, penilaian-lisan, kompetensi) */}
          {(currentTab === 'evaluasi-kompetensi' ||
            currentTab === 'evaluasi-kru' ||
            currentTab === 'penilaian-teori' ||
            currentTab === 'penilaian-praktik' ||
            currentTab === 'penilaian-lisan' ||
            (currentTab as string) === 'penilaian-sikap' ||
            currentTab === 'kompetensi') && (
            <PelatihanEvaluasiView
              allowedSubTabs={['hasil-ujian', 'penilaian-praktik', 'penilaian-lisan', 'penilaian-sikap', 'kompetensi']}
              initialSubTab={
                currentTab === 'evaluasi-kompetensi' || currentTab === 'evaluasi-kru'
                  ? 'hasil-ujian'
                  : (currentTab as PelatihanSubTab)
              }
              customCategory="EVALUASI KRU"
              customTitle="Evaluasi & Ujian Kompetensi Kru"
              customDescription="Rekap nilai ujian teori, praktik stasiun, uji lisan SOP, penilaian sikap kerja, dan status kelulusan kru."
              selectedOutletCode={selectedOutletCode}
              onSelectOutletCode={setSelectedOutletCode}
            />
          )}

          {/* 4. BANK SOP & BANK SOAL (Consolidating bank-sop, bank-soal, operasional-sop) */}
          {(currentTab === 'bank-sop-soal' ||
            currentTab === 'operasional-sop' ||
            currentTab === 'bank-sop' ||
            currentTab === 'bank-soal') && (
            <PelatihanEvaluasiView
              allowedSubTabs={['bank-sop', 'bank-soal']}
              initialSubTab={
                currentTab === 'bank-sop-soal'
                  ? 'bank-sop'
                  : (currentTab as PelatihanSubTab)
              }
              customCategory="STANDAR OPERASIONAL"
              customTitle="Standar SOP & Bank Soal"
              customDescription="Kumpulan panduan langkah kerja SOP untuk setiap stasiun serta daftar soal ujian teori kru."
              selectedOutletCode={selectedOutletCode}
              onSelectOutletCode={setSelectedOutletCode}
            />
          )}

          {/* 5. LAPORAN & PUSAT UNDUH RESMI */}
          {(currentTab === 'laporan-resmi' ||
            currentTab === 'laporan-eksekutif' ||
            currentTab === 'laporan' ||
            currentTab === 'laporan-diagnostik') && (
            <UnifiedLaporanEksekutifView
              selectedOutletCode={selectedOutletCode}
              currentUser={currentUser}
              initialMode={currentTab === 'laporan-diagnostik' ? 'rekap_outlet' : 'rapor_kru'}
            />
          )}

          {currentTab === 'users' && (
            <UserManagementView
              currentUser={currentUser}
              onUserChanged={refreshAppData}
            />
          )}

          {currentTab === 'settings' && (
            <SistemDanEksporView
              initialSubTab="settings"
              onNavigateToTab={setCurrentTab}
              currentUser={currentUser}
              onUserChanged={refreshAppData}
            />
          )}

          {currentTab === 'bantuan' && <BantuanView />}
                </Suspense>
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Navigation (Role-Aware, md:hidden) */}
        <BottomNav
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onOpenMenu={() => setMobileSidebarOpen(true)}
          currentUser={currentUser}
        />
      </div>

      {/* Lazy-Loaded Modals (Only mounted when open to minimize bundle overhead) */}
      <Suspense fallback={null}>
        {commandPaletteOpen && (
          <CommandPaletteModal
            isOpen={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
            onSelectTab={setCurrentTab}
            currentUser={currentUser}
          />
        )}
      </Suspense>
    </div>
    </MotionConfig>
  );
}

export default App;
