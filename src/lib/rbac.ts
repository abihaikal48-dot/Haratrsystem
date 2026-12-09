import type { NavTab } from '../components/Sidebar';
import type { DashboardDomain } from '../components/analytics/ModernDashboardCharts';

export type SettingsTabId = 'profil' | 'standar' | 'bobot' | 'cloud' | 'ekspor' | 'integritas';

export interface RolePermissionConfig {
  label: string;
  shortDesc: string;
  jobdeskSummary: string;
  allowedTabs: NavTab[];
  defaultTab: NavTab;
  allowedDashboardDomains: DashboardDomain[];
  canSwitchGlobalOutlet: boolean;
  canAccessPublicExam: boolean;
  canManageUsers: boolean;
  canFillPracticeTC: boolean;
  canFillUjiLisanV2: boolean;
  canFillPraktikOjtV2: boolean;
  canVerifyPraktikOjtV2: boolean;
  canEditSopTargets: boolean;
  allowedSettingsTabs: SettingsTabId[];
  badgeColor: string;
}

export const ROLE_PERMISSIONS: Record<string, RolePermissionConfig> = {
  Admin: {
    label: 'Administrator HQ & Owner',
    shortDesc: 'Akses penuh seluruh modul, manajemen akun, pengaturan cloud & konfigurasi sistem',
    jobdeskSummary: 'Kontrol penuh operasional Hara TROS, kelola akun seluruh peran, sinkronisasi cloud, serta audit & ekspor data nasional.',
    allowedTabs: [
      'dashboard', 'kurikulum-onboarding', 'monitoring-training', 'efektivitas-training',
      'budaya-hara', 'stasiun-kerja', 'bank-sop-soal', 'evaluasi-kompetensi',
      'tna-rencana', 'laporan-resmi', 'master', 'users', 'settings', 'bantuan',
      'operasional-sop', 'ojt-30hari', 'evaluasi-kru', 'laporan-eksekutif',
      'laporan-diagnostik', 'observasi', 'coaching', 'keluhan', 'talent',
      'penilaian-teori', 'penilaian-praktik', 'penilaian-lisan', 'kompetensi',
      'bank-sop', 'bank-soal', 'tna', 'gap', 'rencana', 'laporan',
    ],
    defaultTab: 'dashboard',
    allowedDashboardDomains: ['semua', 'onboarding', 'training', 'outlet'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: true,
    canManageUsers: true,
    canFillPracticeTC: true,
    canFillUjiLisanV2: true,
    canFillPraktikOjtV2: true,
    canVerifyPraktikOjtV2: true,
    canEditSopTargets: true,
    allowedSettingsTabs: ['profil', 'standar', 'bobot', 'cloud', 'ekspor', 'integritas'],
    badgeColor: 'bg-[#96171B]/10 text-[#96171B] border-[#96171B]/25',
  },
  Trainer: {
    label: 'Lead Trainer & People Dev',
    shortDesc: 'Kurikulum onboarding, Uji Lisan v2 (38 topik), verifikasi OJT, TNA & rapor kompetensi',
    jobdeskSummary: 'Melaksanakan praktik TC & Uji Lisan SOP v2, memverifikasi Formulir Praktik 97 Item dari Kepala Outlet, serta mengelola standar bobot & TNA.',
    allowedTabs: [
      'dashboard', 'kurikulum-onboarding', 'monitoring-training', 'efektivitas-training',
      'budaya-hara', 'stasiun-kerja', 'bank-sop-soal', 'evaluasi-kompetensi',
      'tna-rencana', 'laporan-resmi', 'master', 'settings', 'bantuan',
      'operasional-sop', 'ojt-30hari', 'evaluasi-kru', 'laporan-eksekutif',
      'laporan-diagnostik', 'penilaian-teori', 'penilaian-praktik',
      'penilaian-lisan', 'kompetensi', 'bank-sop', 'bank-soal', 'observasi', 'coaching',
      'tna', 'gap', 'rencana', 'laporan',
    ],
    defaultTab: 'dashboard',
    allowedDashboardDomains: ['semua', 'onboarding', 'training', 'outlet'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: true,
    canManageUsers: false,
    canFillPracticeTC: true,
    canFillUjiLisanV2: true,
    canFillPraktikOjtV2: false,
    canVerifyPraktikOjtV2: true,
    canEditSopTargets: true,
    allowedSettingsTabs: ['profil', 'standar', 'bobot', 'ekspor'],
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  Onboarding: {
    label: 'Tim Onboarding (Training Center)',
    shortDesc: 'Fokus kelas batch onboarding, penilaian praktik produk TC, OJT & komparasi efektivitas',
    jobdeskSummary: 'Mengelola batch peserta baru di Training Center, menilai praktik produk stopwatch real-time, memantau retensi TC ke OJT, dan mencetak laporan batch.',
    allowedTabs: [
      'dashboard',
      'kurikulum-onboarding',
      'monitoring-training',
      'efektivitas-training',
      'ojt-30hari',
      'budaya-hara',
      'stasiun-kerja',
      'laporan-resmi',
      'laporan-eksekutif',
      'settings',
      'bantuan',
    ],
    defaultTab: 'kurikulum-onboarding',
    allowedDashboardDomains: ['onboarding'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: false,
    canManageUsers: false,
    canFillPracticeTC: true,
    canFillUjiLisanV2: true,
    canFillPraktikOjtV2: false,
    canVerifyPraktikOjtV2: false,
    canEditSopTargets: false,
    allowedSettingsTabs: ['profil', 'ekspor'],
    badgeColor: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  RnD: {
    label: 'Research & Development (RnD)',
    shortDesc: 'Standar target produk SOP, penilaian praktik TC, stasiun kerja & Bank SOP',
    jobdeskSummary: 'Menetapkan target waktu & kualitas baku produk SOP (termasuk standar produksi dapur), memantau praktik produk TC, serta memelihara Bank SOP.',
    allowedTabs: [
      'dashboard',
      'kurikulum-onboarding',
      'efektivitas-training',
      'stasiun-kerja',
      'bank-sop-soal',
      'bank-sop',
      'operasional-sop',
      'laporan-resmi',
      'laporan-eksekutif',
      'settings',
      'bantuan',
    ],
    defaultTab: 'kurikulum-onboarding',
    allowedDashboardDomains: ['onboarding', 'outlet'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: false,
    canManageUsers: false,
    canFillPracticeTC: true,
    canFillUjiLisanV2: false,
    canFillPraktikOjtV2: false,
    canVerifyPraktikOjtV2: false,
    canEditSopTargets: true,
    allowedSettingsTabs: ['profil', 'standar', 'ekspor'],
    badgeColor: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  'Kepala Outlet': {
    label: 'Kepala Outlet (Store Manager)',
    shortDesc: 'Pengisi Formulir Praktik OJT 97 Item cabang sendiri, monitoring kru & cetak rapor cabang',
    jobdeskSummary: 'Menilai Formulir Praktik OJT v2 (97 Item) untuk kru baru di cabangnya, memantau progres OJT harian, dan mengunduh rapor kru cabang sendiri.',
    allowedTabs: [
      'dashboard',
      'monitoring-training',
      'efektivitas-training',
      'ojt-30hari',
      'budaya-hara',
      'stasiun-kerja',
      'bank-sop-soal',
      'bank-sop',
      'operasional-sop',
      'evaluasi-kompetensi',
      'evaluasi-kru',
      'kompetensi',
      'laporan-resmi',
      'laporan-eksekutif',
      'settings',
      'bantuan',
    ],
    defaultTab: 'dashboard',
    allowedDashboardDomains: ['training', 'outlet'],
    canSwitchGlobalOutlet: false,
    canAccessPublicExam: true,
    canManageUsers: false,
    canFillPracticeTC: false,
    canFillUjiLisanV2: false,
    canFillPraktikOjtV2: true,
    canVerifyPraktikOjtV2: false,
    canEditSopTargets: false,
    allowedSettingsTabs: ['profil', 'ekspor'],
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  'Area Supervisor': {
    label: 'Area Supervisor (Pengawas Wilayah)',
    shortDesc: 'Pengisi & pengawas Praktik OJT 97 Item lintas cabang, TNA, monitoring OJT & rekap outlet',
    jobdeskSummary: 'Mengawasi serta menilai Formulir Praktik OJT 97 Item lintas cabang binaannya, mengevaluasi perbandingan TC vs OJT, TNA, dan rekap outlet.',
    allowedTabs: [
      'dashboard',
      'monitoring-training',
      'efektivitas-training',
      'ojt-30hari',
      'evaluasi-kompetensi',
      'evaluasi-kru',
      'kompetensi',
      'tna-rencana',
      'tna',
      'gap',
      'rencana',
      'laporan-resmi',
      'laporan-eksekutif',
      'laporan-diagnostik',
      'master',
      'settings',
      'bantuan',
    ],
    defaultTab: 'dashboard',
    allowedDashboardDomains: ['semua', 'training', 'outlet'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: false,
    canManageUsers: false,
    canFillPracticeTC: false,
    canFillUjiLisanV2: false,
    canFillPraktikOjtV2: true,
    canVerifyPraktikOjtV2: false,
    canEditSopTargets: false,
    allowedSettingsTabs: ['profil', 'ekspor'],
    badgeColor: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  'SPV Rekrutmen': {
    label: 'SPV Rekrutmen & Talent Acquisition',
    shortDesc: 'Pipeline batch onboarding peserta baru, monitoring OJT, retensi efektivitas & master kru',
    jobdeskSummary: 'Memantau kualitas kandidat dari batch onboarding hingga penempatan OJT cabang, meninjau komparasi efektivitas, dan memperbarui master kru.',
    allowedTabs: [
      'dashboard',
      'kurikulum-onboarding',
      'monitoring-training',
      'efektivitas-training',
      'ojt-30hari',
      'budaya-hara',
      'laporan-resmi',
      'laporan-eksekutif',
      'master',
      'settings',
      'bantuan',
    ],
    defaultTab: 'kurikulum-onboarding',
    allowedDashboardDomains: ['onboarding', 'outlet'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: false,
    canManageUsers: false,
    canFillPracticeTC: false,
    canFillUjiLisanV2: false,
    canFillPraktikOjtV2: false,
    canVerifyPraktikOjtV2: false,
    canEditSopTargets: false,
    allowedSettingsTabs: ['profil', 'ekspor'],
    badgeColor: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
};

export function getRolePermission(role?: string | null): RolePermissionConfig {
  if (role && ROLE_PERMISSIONS[role]) {
    return ROLE_PERMISSIONS[role];
  }
  return ROLE_PERMISSIONS.Trainer;
}

export function canAccessTab(role: string | undefined | null, tab: NavTab): boolean {
  const cfg = getRolePermission(role);
  return cfg.allowedTabs.includes(tab);
}

export function getAllowedDashboardDomains(role?: string | null): DashboardDomain[] {
  return getRolePermission(role).allowedDashboardDomains;
}

export function getBottomNavTabsForRole(role?: string | null): NavTab[] {
  const cfg = getRolePermission(role);
  const candidates: NavTab[] =
    role === 'Onboarding' || role === 'RnD' || role === 'SPV Rekrutmen'
      ? ['kurikulum-onboarding', 'efektivitas-training', 'monitoring-training', 'laporan-resmi', 'dashboard']
      : role === 'Kepala Outlet' || role === 'Area Supervisor'
      ? ['dashboard', 'efektivitas-training', 'monitoring-training', 'laporan-resmi']
      : ['dashboard', 'kurikulum-onboarding', 'efektivitas-training', 'laporan-resmi'];

  const picked: NavTab[] = [];
  for (const tab of candidates) {
    if (cfg.allowedTabs.includes(tab) && !picked.includes(tab)) {
      picked.push(tab);
    }
    if (picked.length === 4) break;
  }
  return picked;
}
