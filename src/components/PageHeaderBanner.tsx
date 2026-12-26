import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { HARA_SPRING } from './ui/MotionPrimitives';

interface PageHeaderBannerProps {
  category: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  rightElement?: React.ReactNode;
  compact?: boolean;
  tabs?: {
    id: string;
    label: string;
    icon?: React.ComponentType<{ size?: number; className?: string }>;
    count?: number;
    badge?: string;
  }[];
  activeTab?: string;
  onSelectTab?: (id: any) => void;
}

const formatKicker = (raw: string): string => {
  const clean = (raw || '').trim();
  if (!clean) return '';
  if (clean === clean.toUpperCase()) {
    return clean
      .toLowerCase()
      .split(/\s+/)
      .map((w) => {
        if (['sop', 'ojt', 'tna', 'tc', 'spv', 'ko', 'rnd', 'hara', 'tros'].includes(w)) {
          return w.toUpperCase();
        }
        if (w === '&' || w === '/') return w;
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .join(' ');
  }
  return clean;
};

export const PageHeaderBanner: React.FC<PageHeaderBannerProps> = ({
  category,
  title,
  description,
  icon,
  rightElement,
  compact = false,
  tabs,
  activeTab,
  onSelectTab,
}) => {
  const kickerLabel = formatKicker(category);
  const tabGroupId = useId();

  if (compact) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-red-50 text-[#96171B] flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold text-[#96171B] whitespace-nowrap shrink-0">
              {kickerLabel}
            </span>
            <span className="text-slate-300" aria-hidden="true">/</span>
            <h1 className="text-sm font-bold font-['Outfit'] text-slate-900 leading-none truncate">
              {title}
            </h1>
          </div>
        </div>

        {tabs && tabs.length > 0 && onSelectTab && (
          <div className="flex items-center gap-1 overflow-x-auto p-1 bg-slate-100 rounded-xl border border-slate-200/80">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={`phb-compact-${tabGroupId}`}
                      transition={HARA_SPRING}
                      className="absolute inset-0 rounded-lg bg-white border border-slate-200/80 shadow-2xs"
                      aria-hidden="true"
                    />
                  )}
                  {Icon && <Icon size={13} className={`relative z-10 ${active ? 'text-[#96171B]' : 'text-slate-400'}`} />}
                  <span className="relative z-10">{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className={`relative z-10 text-[11px] font-mono tabular-nums ${active ? 'text-[#96171B]' : 'text-slate-400'}`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {rightElement && (
          <div className="flex items-center gap-2 shrink-0">
            {rightElement}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Clean Editorial Page Header (Zero Heavy Box Clutter) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-1">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-[#96171B] flex items-center justify-center shrink-0 mt-0.5">
            {icon}
          </div>
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-semibold text-[#96171B]">
              {kickerLabel}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-['Outfit'] text-slate-900 tracking-tight leading-snug text-balance">
              {title}
            </h1>
            {description && (
              <p className="text-xs sm:text-sm text-slate-500 max-w-3xl leading-relaxed">
                {description}
              </p>
            )}
          </div>
        </div>

        {rightElement && (
          <div className="flex items-center gap-2 shrink-0 self-start lg:self-end">
            {rightElement}
          </div>
        )}
      </div>

      {/* Crisp Horizontal Underline Navigation Tabs */}
      {tabs && tabs.length > 0 && onSelectTab ? (
        <div className="border-b border-slate-200 overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative flex items-center gap-2 min-h-[40px] px-3.5 py-2.5 text-xs sm:text-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#96171B] font-semibold'
                      : 'text-slate-600 hover:text-slate-900 font-medium'
                  }`}
                >
                  {Icon && <Icon size={15} className={active ? 'text-[#96171B]' : 'text-slate-400'} />}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        active ? 'text-[#96171B] font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                  {tab.badge && (
                    <span className="text-[11px] text-slate-400 font-normal">
                      · {tab.badge}
                    </span>
                  )}
                  {active && (
                    <motion.span
                      layoutId={`phb-underline-${tabGroupId}`}
                      transition={HARA_SPRING}
                      className="absolute bottom-0 inset-x-0 h-0.5 bg-[#96171B] rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="border-b border-slate-200" />
      )}
    </div>
  );
};
