import React from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  ClipboardCheck,
  FileCheck,
  Users,
  UtensilsCrossed,
  BarChart3,
  Menu,
} from 'lucide-react';
import { NavTab } from './Sidebar';
import { AppUser } from '../types';
import { getBottomNavTabsForRole } from '../lib/rbac';

interface BottomNavProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenMenu: () => void;
  currentUser?: AppUser;
}

const TAB_META: Partial<
  Record<NavTab, { label: string; icon: React.ComponentType<{ size?: number; className?: string }> }>
> = {
  dashboard: { label: 'Dashboard', icon: LayoutDashboard },
  'kurikulum-onboarding': { label: 'Onboarding', icon: GraduationCap },
  'monitoring-training': { label: 'OJT', icon: Users },
  'efektivitas-training': { label: 'Efektivitas', icon: BarChart3 },
  'stasiun-kerja': { label: 'Stasiun', icon: UtensilsCrossed },
  'evaluasi-kompetensi': { label: 'Evaluasi', icon: ClipboardCheck },
  'laporan-resmi': { label: 'Laporan', icon: FileCheck },
};

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onSelectTab,
  onOpenMenu,
  currentUser,
}) => {
  const allowedMobileTabs = getBottomNavTabsForRole(currentUser?.role);
  const navItems = allowedMobileTabs.map((id) => ({
    id,
    label: TAB_META[id]?.label || 'Menu',
    icon: TAB_META[id]?.icon || LayoutDashboard,
  }));

  const gridColsClass =
    navItems.length === 4
      ? 'grid-cols-5'
      : navItems.length === 3
      ? 'grid-cols-4'
      : 'grid-cols-3';

  return (
    <nav
      aria-label="Navigasi Utama Mobile"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+0.25rem)] select-none print:hidden"
    >
      <div className={`max-w-lg mx-auto grid ${gridColsClass} gap-1`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            currentTab === item.id ||
            (item.id === 'kurikulum-onboarding' &&
              ['kurikulum-onboarding', 'budaya-hara'].includes(currentTab)) ||
            (item.id === 'monitoring-training' &&
              ['monitoring-training', 'ojt-30hari'].includes(currentTab)) ||
            (item.id === 'evaluasi-kompetensi' &&
              ['evaluasi-kompetensi', 'evaluasi-kru', 'bank-sop-soal', 'bank-sop', 'bank-soal', 'penilaian-teori', 'penilaian-praktik', 'penilaian-lisan', 'kompetensi'].includes(currentTab)) ||
            (item.id === 'laporan-resmi' &&
              ['laporan-resmi', 'laporan-diagnostik', 'laporan-eksekutif', 'laporan'].includes(currentTab));

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative min-h-[48px] flex flex-col items-center justify-center rounded-xl px-1 text-[10.5px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#96171B] font-bold bg-red-50/70'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 inset-x-3 h-0.5 bg-[#96171B] rounded-full" />
              )}
              <Icon
                size={19}
                className={`mb-0.5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
              />
              <span className="truncate max-w-full leading-tight">{item.label}</span>
            </button>
          );
        })}

        {/* Menu Drawer Trigger */}
        <button
          type="button"
          onClick={onOpenMenu}
          className="min-h-[48px] flex flex-col items-center justify-center rounded-xl px-1 text-[10.5px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
          title="Buka Menu Lengkap"
        >
          <Menu size={19} className="mb-0.5 stroke-[1.75]" />
          <span className="truncate max-w-full leading-tight">Menu</span>
        </button>
      </div>
    </nav>
  );
};
