import type { NavTab } from '../components/Sidebar';
import type { DashboardDomain } from '../components/analytics/ModernDashboardCharts';

export interface RolePermissionConfig {
  label: string;
  shortDesc: string;
  allowedTabs: NavTab[];
  defaultTab: NavTab;
  allowedDashboardDomains: DashboardDomain[];
  canSwitchGlobalOutlet: boolean;
  canAccessPublicExam: boolean;
  badgeColor: string;
}

export const ROLE_PERMISSIONS: Record<string, RolePermissionConfig> = {
  Admin: {
    label: 'Administrator HQ & Owner',
    shortDesc: 'Akses penuh seluruh modul, akun pengguna & konfigurasi sistem',
    allowedTabs: [
      'dashboard', 'analitik-radar', 'kurikulum-onboarding', 'monitoring-training',
      'jobdesk-trainer', 'penugasan-trainer', 'jadwal-kunjungan', 'budaya-hara',
      'stasiun-kerja', 'bank-sop-soal', 'evaluasi-kompetensi', 'supervisi-lapangan',
      'tna-rencana', 'laporan-resmi', 'master', 'users', 'settings', 'bantuan',
      'operasional-sop', 'ojt-30hari', 'evaluasi-kru', 'laporan-eksekutif',
      'laporan-diagnostik', 'observasi', 'coaching', 'keluhan', 'talent',
      'penilaian-teori', 'penilaian-praktik', 'penilaian-lisan', 'kompetensi',
      'bank-sop', 'bank-soal', 'tna', 'gap', 'rencana', 'laporan',
      'perbandingan-training-operasional',
    ],
    defaultTab: 'dashboard',
    allowedDashboardDomains: ['semua', 'onboarding', 'training', 'outlet'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: true,
    badgeColor: 'bg-[#96171B]/10 text-[#96171B] border-[#96171B]/25',
  },
  Onboarding: {
    label: 'Tim Onboarding (Training Center)',
    shortDesc: 'Fokus khusus kelas batch onboarding, praktik TC, OJT, budaya & rapor onboarding',
    allowedTabs: [
      'dashboard',
      'kurikulum-onboarding',
      'monitoring-training',
      'ojt-30hari',
      'budaya-hara',
      'stasiun-kerja',
      'laporan-resmi',
      'laporan-eksekutif',
      'bantuan',
    ],
    defaultTab: 'kurikulum-onboarding',
    allowedDashboardDomains: ['onboarding'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: false,
    badgeColor: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  Trainer: {
    label: 'Lead Trainer & People Dev',
    shortDesc: 'Kurikulum onboarding, evaluasi 4 pilar, TNA, Bank SOP/Soal & rapor kompetensi',
    allowedTabs: [
      'dashboard', 'analitik-radar', 'kurikulum-onboarding', 'monitoring-training',
      'jobdesk-trainer', 'penugasan-trainer', 'jadwal-kunjungan', 'budaya-hara',
      'stasiun-kerja', 'bank-sop-soal', 'evaluasi-kompetensi', 'supervisi-lapangan',
      'tna-rencana', 'laporan-resmi', 'master', 'bantuan',
      'operasional-sop', 'ojt-30hari', 'evaluasi-kru', 'laporan-eksekutif',
      'laporan-diagnostik', 'penilaian-teori', 'penilaian-praktik',
      'penilaian-lisan', 'kompetensi', 'bank-sop', 'bank-soal', 'observasi', 'coaching',
      'tna', 'gap', 'rencana', 'laporan', 'perbandingan-training-operasional',
    ],
    defaultTab: 'dashboard',
    allowedDashboardDomains: ['semua', 'onboarding', 'training', 'outlet'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: true,
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  RnD: {
    label: 'Research & Development (RnD)',
    shortDesc: 'Penilaian praktik produk onboarding, standar stasiun kerja & Bank SOP',
    allowedTabs: [
      'dashboard',
      'kurikulum-onboarding',
      'stasiun-kerja',
      'bank-sop-soal',
      'bank-sop',
      'operasional-sop',
      'laporan-resmi',
      'laporan-eksekutif',
      'bantuan',
    ],
    defaultTab: 'kurikulum-onboarding',
    allowedDashboardDomains: ['onboarding', 'outlet'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: false,
    badgeColor: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  'Kepala Outlet': {
    label: 'Kepala Outlet (Store Manager)',
    shortDesc: 'Monitoring kru & OJT cabang sendiri, SOP stasiun kerja, hasil evaluasi & rapor',
    allowedTabs: [
      'dashboard',
      'monitoring-training',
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
      'bantuan',
    ],
    defaultTab: 'dashboard',
    allowedDashboardDomains: ['training', 'outlet'],
    canSwitchGlobalOutlet: false,
    canAccessPublicExam: true,
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  'Area Supervisor': {
    label: 'Area Supervisor (Pengawas Wilayah)',
    shortDesc: 'Analitik radar cabang, monitoring OJT, TNA & rapor kinerja outlet wilayah',
    allowedTabs: [
      'dashboard',
      'analitik-radar',
      'monitoring-training',
      'ojt-30hari',
      'jadwal-kunjungan',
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
      'bantuan',
    ],
    defaultTab: 'dashboard',
    allowedDashboardDomains: ['semua', 'training', 'outlet'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: false,
    badgeColor: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  'SPV Rekrutmen': {
    label: 'SPV Rekrutmen & Talent Acquisition',
    shortDesc: 'Pipeline batch onboarding peserta baru, monitoring OJT, budaya & master kru',
    allowedTabs: [
      'dashboard',
      'kurikulum-onboarding',
      'monitoring-training',
      'ojt-30hari',
      'budaya-hara',
      'laporan-resmi',
      'laporan-eksekutif',
      'master',
      'bantuan',
    ],
    defaultTab: 'kurikulum-onboarding',
    allowedDashboardDomains: ['onboarding', 'outlet'],
    canSwitchGlobalOutlet: true,
    canAccessPublicExam: false,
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
      ? ['kurikulum-onboarding', 'monitoring-training', 'stasiun-kerja', 'laporan-resmi', 'dashboard']
      : ['dashboard', 'kurikulum-onboarding', 'evaluasi-kompetensi', 'monitoring-training', 'laporan-resmi'];

  const picked: NavTab[] = [];
  for (const tab of candidates) {
    if (cfg.allowedTabs.includes(tab) && !picked.includes(tab)) {
      picked.push(tab);
    }
    if (picked.length === 4) break;
  }
  return picked;
}
