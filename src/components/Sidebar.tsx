import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  FileCheck,
  Brain,
  Shield,
  Settings,
  Users,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Target,
  UtensilsCrossed,
  BarChart3,
  Flame,
  Building2,
  X,
  Download,
  Store,
  TrendingUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppUser, Outlet, Kru } from '../types';
import { ROLE_PERMISSIONS, getRolePermission, resolveCanonicalNavTab } from '../lib/rbac';
import { HaraLogo } from './HaraLogo';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { db } from '../lib/storage';
import { getActiveOperationalOutlets, getActiveCanonicalKru } from '../lib/canonicalMaster';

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

export const TAB_DISPLAY_TITLES: Partial<Record<NavTab, { title: string; group: string; subtitle?: string }>> = {
  dashboard: {
    title: 'Command Center',
    group: 'Command Center',
    subtitle: 'Peta Kesehatan Outlet (HC-xxx) · 1 Sumber Data',
  },
  'kurikulum-onboarding': {
    title: 'Praktik & Batch Onboarding',
    group: 'Siklus Hidup Kru',
    subtitle: 'Penilaian Praktik (50/30/20) · Pembagi Tugas & SK · Batch · Silabus',
  },
  'efektivitas-training': {
    title: 'Efektivitas Training',
    group: 'Siklus Hidup Kru',
    subtitle: 'Perbandingan TC vs OJT · Uji Lisan 15/38 Topik · Praktik Outlet 97 Item',
  },
  'monitoring-training': {
    title: 'Monitoring OJT Cabang',
    group: 'Siklus Hidup Kru',
    subtitle: 'Progres Cohort Gate 1–4 · Panduan 30 Hari · Catatan Pendampingan',
  },
  'ojt-30hari': {
    title: 'Program OJT 30 Hari',
    group: 'Siklus Hidup Kru',
    subtitle: 'Panduan 30 Hari · Checklist Gate 1–4',
  },
  'evaluasi-kompetensi': {
    title: 'Evaluasi & Ujian Kru',
    group: 'Siklus Hidup Kru',
    subtitle: 'Evaluasi 4-Pilar · Teori, Praktik, Lisan, Sikap & Matriks Kompetensi',
  },
  'tna-rencana': {
    title: 'Kebutuhan & Jadwal Training',
    group: 'Operasional Cabang',
    subtitle: 'TNA Gap Matrix · Jadwal Training · Matriks Gap Skill',
  },
  observasi: {
    title: 'Audit Shift & Komplain',
    group: 'Operasional Cabang',
    subtitle: 'Observasi Shift Lapangan, Coaching & SLA Resolusi Komplain',
  },
  'stasiun-kerja': {
    title: 'Panduan Stasiun Kerja',
    group: 'Standar & Pengetahuan',
    subtitle: 'Panduan 4 Stasiun Kerja Operasional & Standar HACCP',
  },
  'budaya-hara': {
    title: 'Nilai & Budaya Kerja',
    group: 'Standar & Pengetahuan',
    subtitle: 'Nilai Budaya H.A.R.A & Standar Perilaku Kru',
  },
  'bank-sop-soal': {
    title: 'Pusat SOP & Bank Soal',
    group: 'Standar & Pengetahuan',
    subtitle: 'Bank SOP Aktif & Kumpulan Soal Ujian Teori Kru',
  },
  'laporan-resmi': {
    title: 'Rapor Kru & Ekspor',
    group: 'Rapor & Sistem',
    subtitle: 'Rapor Kru · Sertifikat PDF · Ringkasan WhatsApp',
  },
  master: {
    title: 'Data Outlet & Kru',
    group: 'Rapor & Sistem',
    subtitle: 'Master Outlet Operasional (HC-xxx) & Data Kru Kanonik',
  },
  users: {
    title: 'Manajemen Pengguna',
    group: 'Rapor & Sistem',
    subtitle: 'Akun Trainer, Kepala Outlet, SPV & Akses RBAC',
  },
  settings: {
    title: 'Pengaturan & RBAC',
    group: 'Rapor & Sistem',
    subtitle: 'Konfigurasi Sistem, Cloud Sync & Standar Penilaian',
  },
  bantuan: {
    title: 'Panduan Penggunaan',
    group: 'Rapor & Sistem',
    subtitle: 'Dokumentasi Alur Kerja HARA TROS',
  },
};

type WorkspaceMode = 'all' | 'tc' | 'ops';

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
    workspaces: WorkspaceMode[];
  }[];
}

const GROUPS: NavGroup[] = [
  {
    label: 'Command Center',
    items: [
      { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard, workspaces: ['all', 'tc', 'ops'] },
    ],
  },
  {
    label: 'Siklus Hidup Kru',
    items: [
      { id: 'kurikulum-onboarding', label: 'Praktik & Batch Onboarding', icon: GraduationCap, workspaces: ['all', 'tc'] },
      { id: 'efektivitas-training', label: 'Efektivitas Training', icon: BarChart3, workspaces: ['all', 'tc', 'ops'] },
      { id: 'monitoring-training', label: 'Monitoring OJT Cabang', icon: TrendingUp, workspaces: ['all', 'tc', 'ops'] },
      { id: 'evaluasi-kompetensi', label: 'Evaluasi & Ujian Kru', icon: Target, workspaces: ['all', 'tc'] },
    ],
  },
  {
    label: 'Operasional Cabang',
    items: [
      { id: 'tna-rencana', label: 'Kebutuhan & Jadwal Training', icon: Users, workspaces: ['all', 'ops'] },
      { id: 'observasi', label: 'Audit Shift & Komplain', icon: Store, workspaces: ['all', 'ops'] },
    ],
  },
  {
    label: 'Standar & Pengetahuan',
    items: [
      { id: 'stasiun-kerja', label: 'Panduan Stasiun Kerja', icon: UtensilsCrossed, workspaces: ['all', 'tc', 'ops'] },
      { id: 'budaya-hara', label: 'Nilai & Budaya Kerja', icon: Flame, workspaces: ['all', 'tc', 'ops'] },
      { id: 'bank-sop-soal', label: 'Pusat SOP & Bank Soal', icon: BookOpen, workspaces: ['all', 'tc', 'ops'] },
    ],
  },
  {
    label: 'Rapor & Sistem',
    items: [
      { id: 'laporan-resmi', label: 'Rapor Kru & Ekspor', icon: FileCheck, workspaces: ['all', 'tc', 'ops'] },
      { id: 'master', label: 'Data Outlet & Kru', icon: Building2, workspaces: ['all', 'ops'] },
      { id: 'users', label: 'Manajemen Pengguna', icon: Shield, workspaces: ['all'] },
      { id: 'settings', label: 'Pengaturan & RBAC', icon: Settings, workspaces: ['all'] },
      { id: 'bantuan', label: 'Panduan Penggunaan', icon: HelpCircle, workspaces: ['all', 'tc', 'ops'] },
    ],
  },
];

const WORKSPACE_OPTIONS: { id: WorkspaceMode; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'tc', label: 'TC' },
  { id: 'ops', label: 'Outlet' },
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
  const [workspace, setWorkspace] = useState<WorkspaceMode>('all');
  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    const unsub = db.subscribe('*', () => setSyncTick((t) => t + 1));
    return unsub;
  }, []);

  const networkCounts = useMemo(() => {
    void syncTick;
    const activeOutlets = getActiveOperationalOutlets(db.getTable<Outlet>('outlets')).length;
    const activeKru = getActiveCanonicalKru(db.getTable<Kru>('kru')).length;
    const syncTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    return { activeOutlets, activeKru, syncTime };
  }, [syncTick]);

  const roleConfig = getRolePermission(currentUser?.role);
  const allowedTabs = roleConfig.allowedTabs;

  const authorizedGroups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => allowedTabs.includes(item.id) && (workspace === 'all' || item.workspaces.includes(workspace))
    ),
  })).filter((group) => group.items.length > 0);

  const isNavItemActive = (itemId: NavTab): boolean => {
    const canonical = resolveCanonicalNavTab(currentTab);
    if (canonical === itemId) return true;
    if (itemId === 'observasi' && ['observasi', 'coaching', 'keluhan', 'talent'].includes(currentTab)) return true;
    return false;
  };

  const renderBrandMark = (isCompact: boolean) => (
    <HaraLogo variant="icon" size={isCompact ? 'xs' : 'sm'} />
  );

  const renderSidebarInner = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <>
        {/* Brand Header */}
        <div className="px-4 py-3.5 border-b border-black/8 flex items-center justify-between gap-2 bg-white shrink-0 h-16">
          <div className="flex items-center gap-3 overflow-hidden min-w-0">
            {renderBrandMark(isCompact)}
            {!isCompact && (
              <div className="min-w-0">
                <div className="text-sm font-black tracking-tight text-[#1f1a17] leading-none whitespace-nowrap">
                  Hara <span className="text-[#7a2426]">TROS</span>
                </div>
                <div className="text-[10.5px] font-medium text-[#837971] mt-1 truncate">
                  Trainer &amp; Operations System
                </div>
              </div>
            )}
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 rounded-xl text-[#837971] hover:bg-[#f4eee6] hover:text-[#1f1a17] transition-colors cursor-pointer shrink-0"
              aria-label="Tutup Menu"
            >
              <X size={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden md:flex w-7 h-7 hover:bg-[#f4eee6] text-[#837971] hover:text-[#7a2426] rounded-lg items-center justify-center transition-colors cursor-pointer shrink-0"
              title={collapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
            >
              {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>
          )}
        </div>

        {/* Workspace Switcher */}
        {!isCompact && (
          <div className="px-4 pt-4 pb-2 shrink-0">
            <div className="text-[11px] font-semibold text-[#837971] mb-1.5 px-1">
              Ruang Kerja
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#f4eee6] border border-black/6">
              {WORKSPACE_OPTIONS.map((opt) => {
                const active = workspace === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setWorkspace(opt.id)}
                    className={`py-1.5 px-1 rounded-lg text-xs transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#7a2426] font-semibold shadow-2xs border border-black/6'
                        : 'text-[#5c534c] font-medium hover:text-[#1f1a17]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 5-Pillar Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {authorizedGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              {!isCompact && (
                <div className="px-3 mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#837971] truncate">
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
                      aria-current={active ? 'page' : undefined}
                      className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-xs sm:text-[13px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#7a2426]/8 text-[#7a2426] font-semibold'
                          : 'text-[#3c342f] font-medium hover:bg-[#f4eee6]/75 hover:text-[#1f1a17]'
                      } ${isCompact ? 'justify-center px-2' : ''}`}
                    >
                      {active && !isCompact && (
                        <span
                          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#7a2426]"
                          aria-hidden="true"
                        />
                      )}
                      <Icon
                        size={16}
                        className={`shrink-0 ${active ? 'text-[#7a2426]' : 'text-[#837971]'}`}
                      />
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Quick Portal Ujian Kru Access */}
          {onOpenPublicExam && roleConfig.canAccessPublicExam && (
            <div className="pt-3 border-t border-black/8">
              <button
                type="button"
                onClick={() => {
                  onOpenPublicExam();
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold text-[#5c534c] bg-[#faf6f1] hover:bg-[#f4eee6] hover:text-[#7a2426] border border-black/8 transition-colors cursor-pointer ${
                  isCompact ? 'justify-center px-2' : ''
                }`}
                title="Buka Portal Ujian Kru"
              >
                <Brain size={16} className="text-[#7a2426] shrink-0" />
                {!isCompact && <span className="truncate">Portal Ujian Kru</span>}
              </button>
            </div>
          )}
        </nav>

        {/* In-App PWA Install Control */}
        {canInstallNative && !isInstalled && (
          <div className="px-3 pb-2 bg-white shrink-0">
            <button
              type="button"
              disabled={isPrompting}
              onClick={() => install()}
              title="Pasang Hara TROS di Perangkat"
              className={`w-full min-h-[38px] flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-[#7a2426] hover:bg-[#631c1e] text-white transition-colors cursor-pointer disabled:opacity-60 ${
                isCompact ? 'justify-center px-2' : 'justify-center'
              }`}
            >
              <Download size={14} className="shrink-0 text-white/90" />
              {!isCompact && <span className="truncate">Pasang Aplikasi</span>}
            </button>
          </div>
        )}

        {/* Live Cloud Sync Footer */}
        <div className="px-4 py-3.5 border-t border-black/8 bg-[#faf6f1] shrink-0">
          {isCompact ? (
            <div className="flex justify-center" title={`${networkCounts.activeOutlets} Outlet · ${networkCounts.activeKru} Kru`}>
              <span className="w-2 h-2 rounded-full bg-[#1e6b52]" />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#1e6b52]">
                  <span className="w-2 h-2 rounded-full bg-[#1e6b52]" />
                  Data Tersinkron
                </span>
                <span className="font-mono-num text-[#837971] text-[11px]">{networkCounts.syncTime}</span>
              </div>
              <div className="text-[11px] text-[#837971] mt-1 truncate">
                {networkCounts.activeOutlets} Outlet · {networkCounts.activeKru} Kru Aktif
              </div>
            </>
          )}
        </div>
      </>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        style={{ width: collapsed ? 76 : 272 }}
        className="hidden md:flex sticky top-[2px] left-0 h-[calc(100vh-2px)] bg-white text-[#1f1a17] flex-col z-40 border-r border-black/8 shrink-0 select-none overflow-hidden transition-[width] duration-200 ease-out"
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
              className="fixed inset-0 bg-[#1f1a17]/35 backdrop-blur-[1px] z-40 md:hidden"
              onClick={onCloseMobile}
            />
            <motion.aside
              key="mobile-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-[2px] left-0 h-[calc(100dvh-2px)] w-72 max-w-[85vw] bg-white text-[#1f1a17] flex flex-col z-50 border-r border-black/8 shadow-xl md:hidden select-none"
            >
              {renderSidebarInner(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
