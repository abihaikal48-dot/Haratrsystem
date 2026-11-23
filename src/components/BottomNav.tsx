import React from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  ClipboardCheck,
  FileCheck,
  Menu,
} from 'lucide-react';
import { NavTab } from './Sidebar';

interface BottomNavProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenMenu: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onSelectTab,
  onOpenMenu,
}) => {
  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'kurikulum-onboarding',
      label: 'Onboarding',
      icon: GraduationCap,
    },
    {
      id: 'evaluasi-kompetensi',
      label: 'Evaluasi',
      icon: ClipboardCheck,
    },
    {
      id: 'laporan-resmi',
      label: 'Rapor',
      icon: FileCheck,
    },
  ];

  return (
    <nav
      aria-label="Navigasi Utama Training Mobile"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+0.25rem)] select-none print:hidden"
    >
      <div className="max-w-lg mx-auto grid grid-cols-5 gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            currentTab === item.id ||
            (item.id === 'kurikulum-onboarding' &&
              ['kurikulum-onboarding', 'monitoring-training', 'budaya-hara', 'stasiun-kerja'].includes(currentTab)) ||
            (item.id === 'evaluasi-kompetensi' &&
              ['evaluasi-kompetensi', 'evaluasi-kru', 'bank-sop-soal', 'bank-sop', 'bank-soal', 'penilaian-teori', 'penilaian-praktik', 'penilaian-lisan', 'kompetensi'].includes(currentTab)) ||
            (item.id === 'laporan-resmi' &&
              ['laporan-resmi', 'analitik-radar', 'laporan-diagnostik', 'laporan-eksekutif', 'laporan'].includes(currentTab));

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative min-h-[48px] flex flex-col items-center justify-center rounded-xl px-1 text-[10.5px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#96171B] font-bold bg-red-50/60'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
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
          className="min-h-[48px] flex flex-col items-center justify-center rounded-xl px-1 text-[10.5px] font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
          title="Buka Menu Lengkap & Pengaturan"
        >
          <Menu size={19} className="mb-0.5 stroke-[1.75]" />
          <span className="truncate max-w-full leading-tight">Menu</span>
        </button>
      </div>
    </nav>
  );
};
