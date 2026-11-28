import React from 'react';
import {
  LayoutDashboard, Store, Search, Award, BookOpen, FileCheck, Brain,
  Shield, Settings, Users, HelpCircle, ChevronLeft, ChevronRight,
  GraduationCap, Target, UtensilsCrossed, BarChart3, CalendarCheck,
  Flame, Building2, GitCompare, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppUser } from '../types';
import { HaraLogo } from './HaraLogo';

export type WorkspaceMode = 'onboarding' | 'operasional' | 'komparasi';

export type NavTab =
  | 'dashboard'
  | 'monitoring-training'
  | 'evaluasi-kompetensi'
  | 'laporan-resmi'
  | 'operasional-sop'
  | 'budaya-hara'
  | 'stasiun-kerja'
  | 'analitik-radar'
  | 'supervisi-lapangan'
  | 'perbandingan-training-operasional'
  | 'master'
  | 'users'
  | 'settings'
  | 'bantuan'
  | 'kurikulum-onboarding'
  | 'ojt-30hari'
  | 'jobdesk-trainer'
  | 'penugasan-trainer'
  | 'jadwal-kunjungan'
  | 'tna-rencana'
  | 'evaluasi-kru'
  | 'bank-sop-soal'
  | 'laporan-eksekutif'
  | 'observasi'
  | 'coaching'
  | 'keluhan'
  | 'talent'
  | 'tna'
  | 'gap'
  | 'rencana'
  | 'penilaian-teori'
  | 'penilaian-praktik'
  | 'penilaian-lisan'
  | 'kompetensi'
  | 'bank-sop'
  | 'bank-soal'
  | 'laporan'
  | 'laporan-diagnostik';

export const ROLE_PERMISSIONS: Record<string, {
  label: string;
  allowedTabs: NavTab[];
  defaultTab: NavTab;
  badgeColor: string;
}> = {
  'Admin': {
    label: 'Administrator HQ & Owner',
    allowedTabs: [
      'dashboard', 'analitik-radar', 'kurikulum-onboarding', 'monitoring-training',
      'jobdesk-trainer', 'penugasan-trainer', 'jadwal-kunjungan', 'budaya-hara',
      'stasiun-kerja', 'bank-sop-soal', 'evaluasi-kompetensi', 'supervisi-lapangan',
      'tna-rencana', 'laporan-resmi', 'master', 'users', 'settings', 'bantuan',
      'operasional-sop', 'ojt-30hari', 'evaluasi-kru', 'laporan-eksekutif',
      'laporan-diagnostik', 'observasi', 'coaching', 'keluhan', 'talent',
      'penilaian-teori', 'penilaian-praktik', 'penilaian-lisan', 'kompetensi',
      'bank-sop', 'bank-soal', 'tna', 'gap', 'rencana', 'laporan', 'perbandingan-training-operasional'
    ],
    defaultTab: 'dashboard',
    badgeColor: 'bg-neutral-100 text-neutral-800 border-neutral-200',
  },
  'Trainer': {
    label: 'Lead Trainer & People Dev',
    allowedTabs: [
      'dashboard', 'analitik-radar', 'kurikulum-onboarding', 'monitoring-training',
      'jobdesk-trainer', 'penugasan-trainer', 'jadwal-kunjungan', 'budaya-hara',
      'stasiun-kerja', 'bank-sop-soal', 'evaluasi-kompetensi', 'supervisi-lapangan',
      'tna-rencana', 'laporan-resmi', 'master', 'settings', 'bantuan',
      'operasional-sop', 'ojt-30hari', 'evaluasi-kru', 'laporan-eksekutif',
      'laporan-diagnostik', 'penilaian-teori', 'penilaian-praktik',
      'penilaian-lisan', 'kompetensi', 'bank-sop', 'bank-soal', 'observasi', 'coaching',
      'tna', 'gap', 'rencana', 'laporan', 'perbandingan-training-operasional'
    ],
    defaultTab: 'dashboard',
    badgeColor: 'bg-neutral-100 text-neutral-800 border-neutral-200',
  },
  'RnD': {
    label: 'Research & Development (RnD)',
    allowedTabs: [
      'dashboard', 'analitik-radar', 'stasiun-kerja', 'kurikulum-onboarding',
      'monitoring-training', 'budaya-hara', 'bank-sop-soal', 'evaluasi-kompetensi',
      'supervisi-lapangan', 'tna-rencana', 'laporan-resmi', 'master', 'bantuan',
      'operasional-sop', 'ojt-30hari', 'evaluasi-kru', 'laporan-eksekutif',
      'laporan-diagnostik', 'penilaian-teori', 'penilaian-praktik',
      'penilaian-lisan', 'kompetensi', 'bank-sop', 'bank-soal', 'observasi', 'coaching',
      'tna', 'gap', 'rencana', 'laporan', 'perbandingan-training-operasional'
    ],
    defaultTab: 'dashboard',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  'Kepala Outlet': {
    label: 'Kepala Outlet (Store Manager)',
    allowedTabs: [
      'dashboard', 'monitoring-training', 'budaya-hara', 'stasiun-kerja',
      'bank-sop-soal', 'evaluasi-kompetensi', 'supervisi-lapangan', 'jadwal-kunjungan',
      'laporan-resmi', 'master', 'bantuan',
      'kurikulum-onboarding', 'ojt-30hari', 'laporan-eksekutif',
      'observasi', 'keluhan', 'bank-sop', 'laporan', 'perbandingan-training-operasional'
    ],
    defaultTab: 'dashboard',
    badgeColor: 'bg-neutral-100 text-neutral-800 border-neutral-200',
  },
  'Area Supervisor': {
    label: 'Area Supervisor (Pengawas Wilayah)',
    allowedTabs: [
      'dashboard', 'analitik-radar', 'kurikulum-onboarding', 'monitoring-training',
      'penugasan-trainer', 'jadwal-kunjungan', 'budaya-hara', 'stasiun-kerja',
      'bank-sop-soal', 'evaluasi-kompetensi', 'supervisi-lapangan', 'tna-rencana',
      'laporan-resmi', 'master', 'bantuan',
      'ojt-30hari', 'evaluasi-kru', 'laporan-eksekutif',
      'laporan-diagnostik', 'observasi', 'tna', 'gap', 'keluhan',
      'kompetensi', 'laporan', 'bank-sop', 'perbandingan-training-operasional'
    ],
    defaultTab: 'dashboard',
    badgeColor: 'bg-neutral-100 text-neutral-800 border-neutral-200',
  },
  'SPV Rekrutmen': {
    label: 'SPV Rekrutmen & Talent Acquisition',
    allowedTabs: [
      'dashboard', 'kurikulum-onboarding', 'monitoring-training', 'budaya-hara',
      'stasiun-kerja', 'bank-sop-soal', 'evaluasi-kompetensi', 'supervisi-lapangan',
      'laporan-resmi', 'master', 'bantuan',
      'ojt-30hari', 'laporan-eksekutif', 'talent', 'bank-sop', 'laporan', 'perbandingan-training-operasional'
    ],
    defaultTab: 'dashboard',
    badgeColor: 'bg-neutral-100 text-neutral-800 border-neutral-200',
  },
};

export const TAB_DISPLAY_TITLES: Partial<Record<NavTab, { title: string; group: string }>> = {
  dashboard: { title: 'Dashboard Utama', group: 'Analitik & Ringkasan' },
  'kurikulum-onboarding': { title: 'Praktik & Batch Onboarding', group: 'Onboarding (TC)' },
  'monitoring-training': { title: 'Monitoring Training Kru', group: 'Training & OJT' },
  'ojt-30hari': { title: 'Program OJT 30 Hari', group: 'Training & OJT' },
  'budaya-hara': { title: 'Nilai & Budaya Hara', group: 'Budaya Kerja' },
  'stasiun-kerja': { title: 'Stasiun Kerja Kitchen & Service', group: 'Operasional' },
  'bank-sop-soal': { title: 'Standar SOP & Bank Soal', group: 'Standar SOP' },
  'evaluasi-kompetensi': { title: 'Evaluasi & Ujian Kompetensi', group: 'Evaluasi' },
  'tna-rencana': { title: 'TNA & Rencana Training', group: 'Pengembangan' },
  'laporan-resmi': { title: 'Rapor Kru & Cetak Laporan', group: 'Laporan' },
  'analitik-radar': { title: 'Radar Kompetensi 4 Divisi', group: 'Analitik' },
  master: { title: 'Master Outlet & Kru Cabang', group: 'Master Data' },
  users: { title: 'Manajemen Akun Pengguna', group: 'Administrasi' },
  settings: { title: 'Pengaturan Sistem', group: 'Administrasi' },
  bantuan: { title: 'Pusat Bantuan & Panduan', group: 'Bantuan' },
};

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  currentUser: AppUser;
  workspaceMode?: WorkspaceMode;
  onSelectWorkspaceMode?: (mode: WorkspaceMode) => void;
  onOpenAICoach?: () => void;
  onOpenPublicExam?: () => void;
  onOpenCommandPalette?: () => void;
  onLogout?: () => void;
}

interface NavGroup {
  label: string;
  category?: 'all' | 'onboarding' | 'operasional';
  items: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }[];
}

const GROUPS: NavGroup[] = [
  {
    label: 'Operasional Utama',
    category: 'all',
    items: [
      { id: 'dashboard', label: 'Dashboard Utama', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Program Onboarding (TC)',
    category: 'onboarding',
    items: [
      { id: 'kurikulum-onboarding', label: 'Praktik & Batch Onboarding', icon: GraduationCap },
      { id: 'monitoring-training', label: 'Monitoring Training Kru', icon: Users },
      { id: 'budaya-hara', label: 'Nilai & Budaya Hara', icon: Flame },
      { id: 'stasiun-kerja', label: 'Stasiun Kerja Kitchen & Service', icon: UtensilsCrossed },
    ],
  },
  {
    label: 'Mode Outlet Pendampingan',
    category: 'operasional',
    items: [
      { id: 'supervisi-lapangan', label: 'Supervisi & Audit Shift', icon: Store },
      { id: 'jadwal-kunjungan', label: 'Jadwal Kunjungan Outlet', icon: CalendarCheck },
    ],
  },
  {
    label: 'Standar SOP & Evaluasi',
    category: 'all',
    items: [
      { id: 'bank-sop-soal', label: 'Standar SOP & Bank Soal', icon: BookOpen },
      { id: 'evaluasi-kompetensi', label: 'Evaluasi & Ujian Kompetensi', icon: Target },
      { id: 'tna-rencana', label: 'TNA & Rencana Training', icon: Award },
    ],
  },
  {
    label: 'Laporan & Analitik',
    category: 'all',
    items: [
      { id: 'perbandingan-training-operasional', label: 'Komparasi Training vs Ops', icon: GitCompare },
      { id: 'laporan-resmi', label: 'Rapor Kru & Cetak Laporan', icon: FileCheck },
      { id: 'analitik-radar', label: 'Radar Kompetensi 4 Divisi', icon: BarChart3 },
    ],
  },
  {
    label: 'Master & Pengaturan',
    category: 'all',
    items: [
      { id: 'master', label: 'Master Outlet & Kru Cabang', icon: Building2 },
      { id: 'users', label: 'Manajemen Akun Pengguna', icon: Shield },
      { id: 'settings', label: 'Pengaturan Sistem', icon: Settings },
      { id: 'bantuan', label: 'Pusat Bantuan & Panduan', icon: HelpCircle },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  currentUser,
  onOpenPublicExam,
  onOpenCommandPalette,
}) => {
  const userRole = currentUser?.role || 'Trainer';
  const roleConfig = ROLE_PERMISSIONS[userRole] || ROLE_PERMISSIONS['Trainer'];
  const allowedTabs = roleConfig.allowedTabs;

  const authorizedGroups = GROUPS.filter((group) => group.category !== 'operasional')
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (item.id === 'perbandingan-training-operasional') return false;
        return allowedTabs.includes(item.id);
      }),
    }))
    .filter((group) => group.items.length > 0);

  const isNavItemActive = (itemId: NavTab): boolean => {
    if (currentTab === itemId) return true;
    if (itemId === 'monitoring-training' && currentTab === 'ojt-30hari') return true;
    if (
      itemId === 'bank-sop-soal' &&
      ['operasional-sop', 'bank-sop', 'bank-soal'].includes(currentTab)
    ) {
      return true;
    }
    if (
      itemId === 'evaluasi-kompetensi' &&
      ['evaluasi-kru', 'penilaian-teori', 'penilaian-praktik', 'penilaian-lisan', 'kompetensi'].includes(currentTab)
    ) {
      return true;
    }
    if (itemId === 'tna-rencana' && ['tna', 'gap', 'rencana'].includes(currentTab)) return true;
    if (
      itemId === 'laporan-resmi' &&
      ['laporan-eksekutif', 'laporan-diagnostik', 'laporan'].includes(currentTab)
    ) {
      return true;
    }
    return false;
  };

  const initials = currentUser?.nama
    ? currentUser.nama.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'HA';

  const renderSidebarInner = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <>
        {/* Brand Header */}
        <div className="flex items-center justify-between px-3.5 py-3 border-b border-slate-100 h-16 shrink-0 bg-white/70">
          <div className="flex items-center gap-2.5 overflow-hidden min-w-0">
            <HaraLogo variant="icon" size={isCompact ? 'xs' : 'sm'} />
            <AnimatePresence initial={false}>
              {!isCompact && (
                <motion.div
                  key="brand-text"
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-col min-w-0"
                >
                  <span className="text-[13px] font-black font-['Outfit'] text-[#0F172A] tracking-wide leading-none uppercase whitespace-nowrap">
                    HARA <span className="text-[#96171B]">TROS</span>
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium mt-1 truncate">
                    Trainer &amp; Operations
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {isMobileDrawer ? (
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onCloseMobile}
              className="w-8 h-8 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Tutup Menu"
            >
              <X size={15} />
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onToggleCollapse}
              className="hidden md:flex w-7 h-7 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 rounded-xl items-center justify-center transition-colors cursor-pointer shrink-0"
              title={collapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
            >
              {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </motion.button>
          )}
        </div>

        {/* Quick Search Trigger */}
        <AnimatePresence initial={false}>
          {!isCompact && onOpenCommandPalette && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="px-3 pt-2.5 pb-1 shrink-0 overflow-hidden"
            >
              <motion.button
                whileTap={{ scale: 0.985 }}
                type="button"
                onClick={() => {
                  onOpenCommandPalette();
                  if (isMobileDrawer) onCloseMobile();
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/90 text-slate-500 hover:border-slate-300 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs">
                  <Search size={13} className="text-slate-400" />
                  <span>Cari menu cepat...</span>
                </div>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-white text-slate-400 rounded-md border border-slate-200">
                  ⌘K
                </kbd>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-4">
          {authorizedGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              {!isCompact && (
                <div className="text-[10.5px] font-bold text-slate-400 px-2.5 py-0.5 tracking-wider uppercase truncate">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.id);
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileHover={{ x: isCompact ? 0 : 2 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                      onClick={() => {
                        onSelectTab(item.id);
                        onCloseMobile();
                      }}
                      title={isCompact ? item.label : undefined}
                      className={`w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors text-left cursor-pointer relative overflow-hidden ${
                        active
                          ? 'text-[#96171B] font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/75 font-medium'
                      } ${isCompact ? 'justify-center px-2' : ''}`}
                    >
                      {/* Animated Active Pill Background */}
                      {active && (
                        <motion.div
                          layoutId={isMobileDrawer ? 'sidebarMobileActivePill' : 'sidebarDesktopActivePill'}
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          className="absolute inset-0 bg-red-50/95 border border-red-200/80 rounded-xl shadow-2xs pointer-events-none"
                        />
                      )}
                      {/* Active Left Rail */}
                      {active && (
                        <motion.div
                          layoutId={isMobileDrawer ? 'sidebarMobileActiveRail' : 'sidebarDesktopActiveRail'}
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          className="absolute left-1 top-2 bottom-2 w-1 bg-[#96171B] rounded-full pointer-events-none"
                        />
                      )}
                      <Icon
                        size={16}
                        className={`relative z-10 shrink-0 transition-colors ${
                          active ? 'text-[#96171B] stroke-[2.2]' : 'text-slate-400'
                        }`}
                      />
                      {!isCompact && (
                        <span className="relative z-10 truncate flex-1 min-w-0">
                          {item.label}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Quick Portal Ujian Kru Access */}
          {onOpenPublicExam && (
            <div className="pt-2 border-t border-slate-100">
              <motion.button
                whileHover={{ x: isCompact ? 0 : 2 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => {
                  onOpenPublicExam();
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-[#96171B] transition-colors cursor-pointer ${
                  isCompact ? 'justify-center px-2' : ''
                }`}
                title="Buka Portal Ujian Kru Mandiri"
              >
                <Brain size={15} className="text-[#96171B] shrink-0" />
                {!isCompact && <span className="truncate">Portal Ujian Kru Mandiri</span>}
              </motion.button>
            </div>
          )}
        </nav>

        {/* Compact User Card */}
        <div className="p-3 border-t border-slate-100 bg-white/70 shrink-0">
          <div
            className={`p-2 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center ${
              isCompact ? 'justify-center' : 'gap-2.5'
            } transition-colors`}
          >
            <div className="w-8 h-8 rounded-lg bg-[#0F172A] text-white font-bold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            {!isCompact && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold font-['Outfit'] text-slate-900 truncate">
                  {currentUser.nama || 'Trainer'}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {currentUser.role}
                </div>
              </div>
            )}
          </div>
        </div>
      </>
    );
  };

  return (
    <>
      {/* Desktop Sticky Animated Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 264 }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className="hidden md:flex sticky top-0 left-0 h-screen bg-white/95 backdrop-blur-md text-slate-800 flex-col z-40 border-r border-slate-200/85 shrink-0 select-none overflow-hidden"
      >
        {renderSidebarInner(false)}
      </motion.aside>

      {/* Mobile Animated Drawer & Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs z-40 md:hidden"
              onClick={onCloseMobile}
            />
            <motion.aside
              key="mobile-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
              className="fixed top-0 left-0 h-[100dvh] w-[276px] max-w-[85vw] bg-white text-slate-800 flex flex-col z-50 border-r border-slate-200 shadow-2xl md:hidden select-none"
            >
              {renderSidebarInner(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
