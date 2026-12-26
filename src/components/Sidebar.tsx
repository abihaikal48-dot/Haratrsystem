import React from 'react';
import {
  LayoutDashboard, BookOpen, FileCheck, Brain,
  Shield, Settings, Users, HelpCircle, ChevronLeft, ChevronRight,
  GraduationCap, Target, UtensilsCrossed, BarChart3,
  Flame, Building2, Award, X, Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppUser } from '../types';
import { HaraLogo } from './HaraLogo';
import { ROLE_PERMISSIONS, getRolePermission, resolveCanonicalNavTab } from '../lib/rbac';
import { usePWAInstall } from '../hooks/usePWAInstall';

export { ROLE_PERMISSIONS };

export type NavTab =
  | 'dashboard'
  | 'monitoring-training'
  | 'efektivitas-training'
  | 'evaluasi-kompetensi'
  | 'laporan-resmi'
  | 'operasional-sop'
  | 'budaya-hara'
  | 'stasiun-kerja'
  | 'master'
  | 'users'
  | 'settings'
  | 'bantuan'
  | 'kurikulum-onboarding'
  | 'ojt-30hari'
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

export const TAB_DISPLAY_TITLES: Partial<Record<NavTab, { title: string; group: string }>> = {
  dashboard: { title: 'Dashboard Operasional', group: 'Ringkasan' },
  'kurikulum-onboarding': { title: 'Praktik & Batch Onboarding', group: 'Onboarding & OJT' },
  'monitoring-training': { title: 'Monitoring OJT Cabang', group: 'Onboarding & OJT' },
  'efektivitas-training': { title: 'Efektivitas Training', group: 'Onboarding & OJT' },
  'ojt-30hari': { title: 'Program OJT 30 Hari', group: 'Onboarding & OJT' },
  'budaya-hara': { title: 'Nilai & Budaya Kerja', group: 'Standar Kerja' },
  'stasiun-kerja': { title: 'Panduan Stasiun Kerja', group: 'Standar Kerja' },
  'bank-sop-soal': { title: 'Standar SOP & Bank Soal', group: 'Evaluasi & SOP' },
  'evaluasi-kompetensi': { title: 'Evaluasi & Ujian Kru', group: 'Evaluasi & SOP' },
  'tna-rencana': { title: 'Kebutuhan & Jadwal Training', group: 'Evaluasi & SOP' },
  'laporan-resmi': { title: 'Rapor Kru & Cetak Dokumen', group: 'Laporan' },
  master: { title: 'Data Outlet & Kru', group: 'Data & Sistem' },
  users: { title: 'Manajemen Pengguna', group: 'Data & Sistem' },
  settings: { title: 'Pengaturan Sistem', group: 'Data & Sistem' },
  bantuan: { title: 'Panduan Penggunaan', group: 'Bantuan' },
};

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  currentUser: AppUser;
  onOpenPublicExam?: () => void;
  onOpenCommandPalette?: () => void;
  onLogout?: () => void;
}

interface NavGroup {
  label: string;
  items: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }[];
}

const GROUPS: NavGroup[] = [
  {
    label: 'Ringkasan',
    items: [
      { id: 'dashboard', label: 'Dashboard Operasional', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Onboarding & OJT',
    items: [
      { id: 'kurikulum-onboarding', label: 'Praktik & Batch Onboarding', icon: GraduationCap },
      { id: 'monitoring-training', label: 'Monitoring OJT Cabang', icon: Users },
      { id: 'efektivitas-training', label: 'Efektivitas Training', icon: BarChart3 },
    ],
  },
  {
    label: 'Standar & Evaluasi',
    items: [
      { id: 'stasiun-kerja', label: 'Panduan Stasiun Kerja', icon: UtensilsCrossed },
      { id: 'budaya-hara', label: 'Nilai & Budaya Kerja', icon: Flame },
      { id: 'bank-sop-soal', label: 'Standar SOP & Bank Soal', icon: BookOpen },
      { id: 'evaluasi-kompetensi', label: 'Evaluasi & Ujian Kru', icon: Target },
      { id: 'tna-rencana', label: 'Kebutuhan & Jadwal Training', icon: Award },
    ],
  },
  {
    label: 'Laporan',
    items: [
      { id: 'laporan-resmi', label: 'Rapor Kru & Cetak Dokumen', icon: FileCheck },
    ],
  },
  {
    label: 'Data & Sistem',
    items: [
      { id: 'master', label: 'Data Outlet & Kru', icon: Building2 },
      { id: 'users', label: 'Manajemen Pengguna', icon: Shield },
      { id: 'settings', label: 'Pengaturan Sistem', icon: Settings },
      { id: 'bantuan', label: 'Panduan Penggunaan', icon: HelpCircle },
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
}) => {
  const { canInstallNative, isInstalled, isPrompting, install } = usePWAInstall();
  const roleConfig = getRolePermission(currentUser?.role);
  const allowedTabs = roleConfig.allowedTabs;

  const authorizedGroups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => allowedTabs.includes(item.id)),
  })).filter((group) => group.items.length > 0);

  const isNavItemActive = (itemId: NavTab): boolean => {
    return resolveCanonicalNavTab(currentTab) === itemId;
  };

  const initials = currentUser?.nama
    ? currentUser.nama.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'HA';

  const renderSidebarInner = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <>
        {/* Brand Header (Matches Flush 56px Top Bar Height) */}
        <div className="flex items-center justify-between px-3.5 h-14 border-b border-slate-200 shrink-0 bg-white">
          <div className="flex items-center gap-2.5 overflow-hidden min-w-0">
            <HaraLogo variant="icon" size={isCompact ? 'xs' : 'sm'} />
            {!isCompact && (
              <span className="text-sm font-bold font-['Outfit'] text-slate-900 tracking-tight whitespace-nowrap">
                Hara <span className="text-[#96171B]">TROS</span>
              </span>
            )}
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="w-8 h-8 hover:bg-slate-100 text-slate-500 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Tutup Menu"
            >
              <X size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden md:flex w-7 h-7 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded-lg items-center justify-center transition-colors cursor-pointer shrink-0"
              title={collapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
            >
              {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          {authorizedGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              {!isCompact && (
                <div className="text-[11px] font-semibold text-slate-400 px-2.5 pb-0.5 truncate">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        onCloseMobile();
                      }}
                      title={isCompact ? item.label : undefined}
                      className={`w-full min-h-[38px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors text-left cursor-pointer ${
                        active
                          ? 'bg-red-50 text-[#96171B] font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                      } ${isCompact ? 'justify-center px-2' : ''}`}
                    >
                      <Icon
                        size={16}
                        className={`shrink-0 ${
                          active ? 'text-[#96171B]' : 'text-slate-400'
                        }`}
                      />
                      {!isCompact && (
                        <span className="truncate flex-1 min-w-0">
                          {item.label}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Quick Portal Ujian Kru Access */}
          {onOpenPublicExam && roleConfig.canAccessPublicExam && (
            <div className="pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  onOpenPublicExam();
                  onCloseMobile();
                }}
                className={`w-full min-h-[38px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-slate-700 hover:bg-slate-100 hover:text-[#96171B] transition-colors cursor-pointer ${
                  isCompact ? 'justify-center px-2' : ''
                }`}
                title="Buka Portal Ujian Kru"
              >
                <Brain size={16} className="text-[#96171B] shrink-0" />
                {!isCompact && <span className="truncate">Portal Ujian Kru</span>}
              </button>
            </div>
          )}
        </nav>

        {/* In-App PWA Install Control (Hidden when already installed or unsupported) */}
        {canInstallNative && !isInstalled && (
          <div className="px-2.5 pb-2 bg-white shrink-0">
            <button
              type="button"
              disabled={isPrompting}
              onClick={() => install()}
              title="Pasang Hara TROS di Perangkat"
              className={`w-full min-h-[38px] flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer disabled:opacity-60 ${
                isCompact ? 'justify-center px-2' : 'justify-center'
              }`}
            >
              <Download size={14} className="shrink-0" />
              {!isCompact && <span className="truncate">Pasang Aplikasi</span>}
            </button>
          </div>
        )}

        {/* Clean Minimal User Footer */}
        <div className="px-3 py-2.5 border-t border-slate-200 bg-white shrink-0">
          <div
            className={`flex items-center ${
              isCompact ? 'justify-center' : 'gap-2.5'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white font-semibold text-xs flex items-center justify-center shrink-0">
              {initials}
            </div>
            {!isCompact && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-900 truncate">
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
      {/* Desktop Sticky Sidebar */}
      <aside
        style={{ width: collapsed ? 72 : 252 }}
        className="hidden md:flex sticky top-0 left-0 h-screen bg-white text-slate-800 flex-col z-40 border-r border-slate-200 shrink-0 select-none overflow-hidden transition-[width] duration-200 ease-out"
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile Drawer & Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-slate-900/40 z-40 md:hidden"
              onClick={onCloseMobile}
            />
            <motion.aside
              key="mobile-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-0 left-0 h-[100dvh] w-[272px] max-w-[85vw] bg-white text-slate-800 flex flex-col z-50 border-r border-slate-200 shadow-xl md:hidden select-none"
            >
              {renderSidebarInner(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
