import React, { useState, useEffect, Suspense, lazy } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import { Sidebar, NavTab, ROLE_PERMISSIONS, WorkspaceMode } from './components/Sidebar';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import type { FieldDef, ColumnDef } from './components/CrudSection';
import type { OperasionalSubTab } from './components/OperasionalLapanganView';
import type { PelatihanSubTab } from './components/PelatihanEvaluasiView';
import type { AIActionModalData, AIActionType } from './components/AIActionModal';
import { LoginPage } from './components/LoginPage';
import { WelcomeLandingPage } from './components/WelcomeLandingPage';
import { PageHeaderBanner } from './components/PageHeaderBanner';
import { GeometricBackdrop } from './components/ui/GeometricBackdrop';
import { OfflineIndicator } from './components/OfflineIndicator';
import { db } from './lib/storage';
import {
  getSupabaseConfig,
  initSupabaseRealtimeSync,
  testSupabaseConnection,
  pullAllFromSupabase,
  initSupabasePresenceChannel,
  signOutSupabaseAuth,
} from './lib/supabase';
import { startAutoSyncPolling } from './lib/serverSync';
import { runDataIntegrityRepair } from './lib/dataIntegrityRepair';
import { getReadableOutletName } from './lib/outletAutoCode';
import { AppUser, Outlet, BankSOP, Division, ActiveUserPresence } from './types';
import { Store, Users, CheckCircle2 } from 'lucide-react';

// Route-level & modal code splitting for fast initial mobile load
const DashboardView = lazy(() => import('./components/DashboardView').then((m) => ({ default: m.DashboardView })));
const CrudSection = lazy(() => import('./components/CrudSection').then((m) => ({ default: m.CrudSection })));
const TrainingVsOperasionalView = lazy(() => import('./components/analytics/TrainingVsOperasionalView').then((m) => ({ default: m.TrainingVsOperasionalView })));
const UserManagementView = lazy(() => import('./components/UserManagementView').then((m) => ({ default: m.UserManagementView })));
const BantuanView = lazy(() => import('./components/BantuanView').then((m) => ({ default: m.BantuanView })));
const OperasionalLapanganView = lazy(() => import('./components/OperasionalLapanganView').then((m) => ({ default: m.OperasionalLapanganView })));
const PelatihanEvaluasiView = lazy(() => import('./components/PelatihanEvaluasiView').then((m) => ({ default: m.PelatihanEvaluasiView })));
const SistemDanEksporView = lazy(() => import('./components/SistemDanEksporView').then((m) => ({ default: m.SistemDanEksporView })));
const PenugasanTrainerView = lazy(() => import('./components/PenugasanTrainerView').then((m) => ({ default: m.PenugasanTrainerView })));
const TrainerJobdeskView = lazy(() => import('./components/TrainerJobdeskView').then((m) => ({ default: m.TrainerJobdeskView })));
const KurikulumRoadmapView = lazy(() => import('./components/KurikulumRoadmapView').then((m) => ({ default: m.KurikulumRoadmapView })));
const JadwalKunjunganView = lazy(() => import('./components/JadwalKunjunganView').then((m) => ({ default: m.JadwalKunjunganView })));
const FieldToolkitVisitView = lazy(() => import('./components/FieldToolkitVisitView').then((m) => ({ default: m.FieldToolkitVisitView })));
const UjianKruPublicView = lazy(() => import('./components/UjianKruPublicView').then((m) => ({ default: m.UjianKruPublicView })));
const HaraCultureView = lazy(() => import('./components/culture/HaraCultureView').then((m) => ({ default: m.HaraCultureView })));
const StationWorkspaceView = lazy(() => import('./components/stations/StationWorkspaceView').then((m) => ({ default: m.StationWorkspaceView })));
const AnalitikRadarView = lazy(() => import('./components/analytics/AnalitikRadarView').then((m) => ({ default: m.AnalitikRadarView })));
const UnifiedLaporanEksekutifView = lazy(() => import('./components/reports/UnifiedLaporanEksekutifView').then((m) => ({ default: m.UnifiedLaporanEksekutifView })));
const UnifiedTrainingOJTView = lazy(() => import('./components/trainer/UnifiedTrainingOJTView').then((m) => ({ default: m.UnifiedTrainingOJTView })));

const AICoachModal = lazy(() => import('./components/AICoachModal').then((m) => ({ default: m.AICoachModal })));
const CommandPaletteModal = lazy(() => import('./components/CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal })));
const AIActionModal = lazy(() => import('./components/AIActionModal').then((m) => ({ default: m.AIActionModal })));
const GoogleWorkspaceModal = lazy(() => import('./components/GoogleWorkspaceModal').then((m) => ({ default: m.GoogleWorkspaceModal })));
const OnlinePresenceModal = lazy(() => import('./components/OnlinePresenceModal').then((m) => ({ default: m.OnlinePresenceModal })));

const ViewLoadingFallback: React.FC = () => (
  <div className="w-full py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
    <span className="w-7 h-7 rounded-full border-2 border-slate-200 border-t-[#96171B] animate-spin" />
    <span className="text-xs font-medium">Memuat modul Hara TROS...</span>
  </div>
);

export function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => db.isLoggedIn());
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
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('hara_workspace_mode');
      if (saved === 'onboarding' || saved === 'operasional' || saved === 'komparasi') {
        return saved;
      }
    }
    return 'onboarding';
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AppUser>(db.getCurrentUser());
  const [selectedOutletCode, setSelectedOutletCode] = useState<string>('ALL');
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [sopList, setSopList] = useState<BankSOP[]>([]);

  // Modals
  const [aiCoachOpen, setAiCoachOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [googleWorkspaceOpen, setGoogleWorkspaceOpen] = useState(false);
  const [presenceModalOpen, setPresenceModalOpen] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<ActiveUserPresence[]>([]);
  const [aiActionData, setAiActionData] = useState<AIActionModalData | null>(null);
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
      if (syncedProfile && resolvedUser) {
        db.set('hara_pd_current_user', resolvedUser);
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

    // Auto-sync berkala multi-perangkat setiap 2.5 detik + instant Supabase Broadcast
    const stopAutoSync = startAutoSyncPolling(2500);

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

  // Supabase Realtime Presence tracking (Login & Authenticated sessions)
  useEffect(() => {
    const { isConfigured } = getSupabaseConfig();
    if (!isConfigured) return;

    const userPayload = isAuthenticated
      ? {
          id: currentUser.id,
          nama: currentUser.nama,
          role: currentUser.role,
          outlet: selectedOutletCode === 'ALL' ? (currentUser.kode_outlet || 'HQ Nasional') : selectedOutletCode,
        }
      : {
          id: 'guest-portal',
          nama: 'Pengunjung Portal Login',
          role: 'Portal Publik',
          outlet: 'Gerbang Masuk',
        };

    const unsubPresence = initSupabasePresenceChannel(userPayload, (users) => {
      setOnlineUsers(users);
    });

    return () => {
      unsubPresence();
    };
  }, [isAuthenticated, currentUser.id, currentUser.nama, currentUser.role, currentUser.kode_outlet, selectedOutletCode]);

  // Role-Based Access Control: Route Guard
  useEffect(() => {
    if (!isAuthenticated) return;
    const userRole = currentUser?.role || 'Trainer';
    const roleConfig = ROLE_PERMISSIONS[userRole] || ROLE_PERMISSIONS['Trainer'];
    if (!roleConfig.allowedTabs.includes(currentTab)) {
      setCurrentTab(roleConfig.defaultTab);
    }
  }, [currentUser?.role, currentTab, isAuthenticated]);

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

  const handleOpenAIAction = (type: AIActionType, row: any, title: string) => {
    setAiActionData({
      type,
      row,
      title,
    });
  };

  // Field & Column Definitions for all CRUD modules
  // 1. OUTLETS
  const outletCols: ColumnDef[] = [
    { key: 'nama_outlet', label: 'Nama Outlet' },
    { key: 'kode_outlet', label: 'Kode Otomatis' },
    { key: 'alamat', label: 'Alamat', render: (val) => val || <span className="text-slate-400">-</span> },
    { key: 'kepala_outlet', label: 'Kepala Outlet', render: (val) => val ? <span className="text-slate-800">{val}</span> : <span className="text-slate-400">-</span> },
    { key: 'area_supervisor', label: 'Area SPV', render: (val) => val ? <span className="text-slate-800">{val}</span> : <span className="text-slate-400">-</span> },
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
    { key: 'jabatan', label: 'Jabatan / Posisi' },
    { key: 'divisi', label: 'Divisi' },
    {
      key: 'kode_outlet',
      label: 'Outlet',
      render: (val) => {
        const readable = getReadableOutletName(val, outlets);
        return (
          <div className="leading-tight">
            <div className="font-semibold text-slate-900">{readable}</div>
            {val && val !== readable && (
              <div className="text-[10px] font-mono text-slate-400">{val}</div>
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
        <OfflineIndicator />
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
        <OfflineIndicator />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative flex min-h-screen bg-[#F8FAFC] text-[#0F172A] selection:bg-[#96171B] selection:text-white">
      {/* Subtle outer-margin geometric backdrop */}
      <GeometricBackdrop variant="dashboard" />

      {/* Toast Notification */}
      {globalToast && (
        <div className="fixed bottom-20 sm:bottom-6 right-5 z-50 bg-[#0F172A] text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-2.5 text-xs font-semibold border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 size={16} className="text-[#96171B] shrink-0" />
          <span>{globalToast}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        currentUser={currentUser}
        workspaceMode={workspaceMode}
        onSelectWorkspaceMode={(mode) => {
          setWorkspaceMode(mode);
          localStorage.setItem('hara_workspace_mode', mode);
        }}
        onOpenAICoach={() => setAiCoachOpen(true)}
        onOpenPublicExam={navigateToUjian}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onLogout={handleLogout}
      />

      {/* Main Content Viewport */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Command & Status Header */}
        <Header
          currentTab={currentTab}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          currentUser={currentUser}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          selectedOutletCode={selectedOutletCode}
          onSelectOutletCode={setSelectedOutletCode}
          outlets={outlets}
          onLogout={handleLogout}
          onlineCount={onlineUsers.length}
          onOpenPresenceModal={() => setPresenceModalOpen(true)}
        />

        {/* Viewport Router with Global Page Motion */}
        <main className="flex-1 p-3.5 sm:p-6 md:p-8 max-w-7xl w-full mx-auto space-y-6 pb-24 md:pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              <Suspense fallback={<ViewLoadingFallback />}>
          {currentTab === 'dashboard' && (
            <DashboardView
              onNavigate={setCurrentTab}
              selectedOutletCode={selectedOutletCode}
              onOpenAICoach={() => setAiCoachOpen(true)}
              onSelectOutletCode={setSelectedOutletCode}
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

          {currentTab === 'analitik-radar' && (
            <AnalitikRadarView
              selectedOutletCode={selectedOutletCode}
              onNavigateToTab={setCurrentTab}
            />
          )}

          {currentTab === 'perbandingan-training-operasional' && (
            <TrainingVsOperasionalView
              selectedOutletCode={selectedOutletCode}
              onNavigateToOnboarding={() => {
                setWorkspaceMode('onboarding');
                localStorage.setItem('hara_workspace_mode', 'onboarding');
                setCurrentTab('kurikulum-onboarding');
              }}
              onNavigateToSupervisi={() => {
                setWorkspaceMode('operasional');
                localStorage.setItem('hara_workspace_mode', 'operasional');
                setCurrentTab('supervisi-lapangan');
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
              onOpenRaporKru={(kruName) => {
                setCurrentTab('laporan-resmi');
              }}
            />
          )}

          {(currentTab === 'jobdesk-trainer' || (currentTab as string) === 'jobdesk-pd') && (
            <TrainerJobdeskView
              onNavigate={setCurrentTab}
              selectedOutletCode={selectedOutletCode}
            />
          )}

          {currentTab === 'master' && (
            <div className="space-y-6">
              {/* Unified Page Header Banner */}
              <PageHeaderBanner
                category="MASTER DATA"
                title="Master Data Outlet & Kru Restoran"
                description="Kelola seluruh cabang restoran Hara Chicken dalam jaringan serta master database personil kru, penempatan, dan spesialisasi divisi."
                icon={<Store size={22} />}
                tabs={[
                  {
                    id: 'outlets',
                    label: 'Master Outlet',
                    icon: Store,
                    count: outlets.length,
                  },
                  {
                    id: 'kru',
                    label: 'Master Kru & Personil',
                    icon: Users,
                  },
                ]}
                activeTab={masterSubTab}
                onSelectTab={(id) => setMasterSubTab(id as 'outlets' | 'kru')}
              />

              {masterSubTab === 'outlets' ? (
                <CrudSection
                  table="outlets"
                  title="Master Data Outlet"
                  icon={<Store size={18} className="text-[#96171B]" />}
                  description="Kelola seluruh cabang restoran Hara Chicken dalam jaringan nasional."
                  columns={outletCols}
                  fields={outletFields}
                />
              ) : (
                <CrudSection
                  table="kru"
                  title="Master Data Kru Restoran"
                  icon={<Users size={18} className="text-[#96171B]" />}
                  description="Data kru operasional, divisi (Kitchen, Helper, Geprek, Kasir), dan penempatan cabang."
                  columns={kruCols}
                  fields={kruFields}
                  filterOutletCode={selectedOutletCode}
                />
              )}
            </div>
          )}

          {currentTab === 'penugasan-trainer' && (
            <PenugasanTrainerView
              selectedOutletCode={selectedOutletCode}
              onSelectOutletCode={setSelectedOutletCode}
            />
          )}

          {currentTab === 'jadwal-kunjungan' && (
            <JadwalKunjunganView
              selectedOutletCode={selectedOutletCode}
              onSelectOutletCode={setSelectedOutletCode}
              currentUser={currentUser}
            />
          )}

          {/* 1. ASISTEN KUNJUNGAN OUTLET (FIELD TOOLKIT) */}
          {currentTab === 'supervisi-lapangan' && (
            <FieldToolkitVisitView
              selectedOutletCode={selectedOutletCode}
              onSelectOutletCode={setSelectedOutletCode}
            />
          )}

          {/* Legacy sub-tabs fallback for observasi, coaching, keluhan, talent */}
          {(currentTab === 'observasi' ||
            currentTab === 'coaching' ||
            currentTab === 'keluhan' ||
            currentTab === 'talent') && (
            <OperasionalLapanganView
              allowedSubTabs={['observasi', 'coaching', 'keluhan', 'talent']}
              initialSubTab={currentTab as OperasionalSubTab}
              customCategory="SUPERVISI OPERASIONAL"
              customTitle="Supervisi Lapangan & Coaching Kru"
              customDescription="Audit kepatuhan SOP 5S shift restoran, bimbingan GROW coaching 1-on-1, penanganan keluhan konsumen RCA, dan talent tracker promosi."
              selectedOutletCode={selectedOutletCode}
              onOpenAIAction={handleOpenAIAction}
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
              customTitle="TNA & Rencana Pelatihan Cabang"
              customDescription="Identifikasi kebutuhan pelatihan (TNA Gap Matrix), matriks kesenjangan kompetensi, dan agenda jadwal pelatihan berkala."
              selectedOutletCode={selectedOutletCode}
              onOpenAIAction={handleOpenAIAction}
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
              customCategory="EVALUASI KOMPETENSI"
              customTitle="Pusat Evaluasi & Sertifikasi Kru (4 Pilar Baku)"
              customDescription="Standarisasi mutu baku QSR dengan pengujian terpadu 4 Pilar HARA: Teori SOP (20%), Praktik Stopwatch SOS (40%), Lisan HACCP (15%), dan Sikap Budaya H.A.R.A (25%)."
              selectedOutletCode={selectedOutletCode}
              onOpenAIAction={handleOpenAIAction}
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
              customTitle="Bank SOP & Bank Soal Resmi"
              customDescription="Repositori dokumen SOP resmi 4 stasiun kerja restoran dan butir bank soal evaluasi terverifikasi."
              selectedOutletCode={selectedOutletCode}
              onOpenAIAction={handleOpenAIAction}
              onSelectOutletCode={setSelectedOutletCode}
            />
          )}

          {/* 5. LAPORAN & DIAGNOSTIK EKSEKUTIF (Consolidating laporan, laporan-diagnostik) */}
          {(currentTab === 'laporan-resmi' ||
            currentTab === 'laporan-eksekutif' ||
            currentTab === 'laporan' ||
            currentTab === 'laporan-diagnostik') && (
            <UnifiedLaporanEksekutifView
              selectedOutletCode={selectedOutletCode}
              initialMode={currentTab === 'laporan-diagnostik' ? 'dossier_cabang' : 'rapor_kru'}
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
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Navigation (Training Workflow, md:hidden) */}
        <BottomNav
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onOpenMenu={() => setMobileSidebarOpen(true)}
        />
      </div>

      {/* Lazy-Loaded Modals (Only mounted when open to minimize bundle overhead) */}
      <Suspense fallback={null}>
        {aiActionData && (
          <AIActionModal
            data={aiActionData}
            onClose={() => setAiActionData(null)}
            onSuccess={(msg) => {
              showToast(msg);
              refreshAppData();
            }}
          />
        )}

        {aiCoachOpen && (
          <AICoachModal
            isOpen={aiCoachOpen}
            onClose={() => setAiCoachOpen(false)}
            selectedOutletCode={selectedOutletCode}
          />
        )}

        {commandPaletteOpen && (
          <CommandPaletteModal
            isOpen={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
            onSelectTab={setCurrentTab}
            onOpenAICoach={() => setAiCoachOpen(true)}
          />
        )}

        {googleWorkspaceOpen && (
          <GoogleWorkspaceModal
            isOpen={googleWorkspaceOpen}
            onClose={() => setGoogleWorkspaceOpen(false)}
            onShowToast={showToast}
          />
        )}

        {presenceModalOpen && (
          <OnlinePresenceModal
            isOpen={presenceModalOpen}
            onClose={() => setPresenceModalOpen(false)}
            onlineUsers={onlineUsers}
          />
        )}
      </Suspense>
      {/* Non-intrusive Offline Status Notice */}
      <OfflineIndicator />
    </div>
    </MotionConfig>
  );
}

export default App;
