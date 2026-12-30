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
      <div className="bg-white rounded-2xl border border-black/8 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#f4eee6] border border-black/6 text-[#7a2426] flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold text-[#837971] whitespace-nowrap shrink-0">
              {kickerLabel}
            </span>
            <span className="text-black/20" aria-hidden="true">/</span>
            <h1 className="text-sm font-bold text-[#1f1a17] leading-none truncate">
              {title}
            </h1>
          </div>
        </div>

        {tabs && tabs.length > 0 && onSelectTab && (
          <div className="flex items-center gap-1 overflow-x-auto p-1 bg-[#f4eee6] rounded-xl border border-black/6">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#7a2426] font-semibold'
                      : 'text-[#5c534c] font-medium hover:text-[#1f1a17]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={`phb-compact-${tabGroupId}`}
                      transition={HARA_SPRING}
                      className="absolute inset-0 rounded-lg bg-white border border-black/6 shadow-2xs"
                      aria-hidden="true"
                    />
                  )}
                  {Icon && <Icon size={13} className={`relative z-10 ${active ? 'text-[#7a2426]' : 'text-[#837971]'}`} />}
                  <span className="relative z-10">{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className={`relative z-10 text-[11px] font-mono-num ${active ? 'text-[#7a2426]/80' : 'text-[#837971]'}`}>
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

  const hasTabs = Boolean(tabs && tabs.length > 0 && onSelectTab);

  if (!hasTabs && !rightElement) {
    return null;
  }

  return (
    <div
      className={
        hasTabs
          ? 'border-b border-black/8 flex flex-col lg:flex-row lg:items-end justify-between gap-2'
          : 'flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-black/8'
      }
    >
      {hasTabs ? (
        <div className="overflow-x-auto min-w-0 flex-1">
          <div className="flex items-center gap-1 min-w-max">
            {tabs!.map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab!(tab.id)}
                  className={`relative flex items-center gap-2 min-h-[40px] px-3.5 py-2 text-xs sm:text-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#7a2426] font-semibold'
                      : 'text-[#5c534c] hover:text-[#1f1a17] font-medium'
                  }`}
                >
                  {Icon && (
                    <Icon
                      size={14}
                      className={active ? 'text-[#7a2426]' : 'text-[#837971]'}
                    />
                  )}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`text-[11px] font-mono-num ${
                        active ? 'text-[#7a2426] font-semibold' : 'text-[#837971]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                  {tab.badge && (
                    <span className="text-[11px] text-[#837971] font-medium">
                      · {tab.badge}
                    </span>
                  )}
                  {active && (
                    <motion.span
                      layoutId={`phb-underline-${tabGroupId}`}
                      transition={HARA_SPRING}
                      className="absolute bottom-0 inset-x-0 h-[2px] bg-[#7a2426] rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="text-xs sm:text-[13px] text-[#5c534c] leading-relaxed min-w-0 flex-1">
          {description || title}
        </p>
      )}

      {rightElement && (
        <div className="flex items-center gap-2 shrink-0 pb-1.5 lg:pb-1">
          {rightElement}
        </div>
      )}
    </div>
  );
};
