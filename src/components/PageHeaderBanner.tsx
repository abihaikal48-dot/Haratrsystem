import React from 'react';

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
  if (compact) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-red-50 text-[#96171B] border border-red-100 flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-bold text-[#96171B] uppercase tracking-wider whitespace-nowrap shrink-0">
              {category}
            </span>
            <span className="text-slate-300">·</span>
            <h1 className="text-sm font-black font-['Outfit'] text-[#0F172A] leading-none truncate">
              {title}
            </h1>
          </div>
        </div>

        {tabs && tabs.length > 0 && onSelectTab && (
          <div className="flex items-center gap-1 overflow-x-auto p-1 bg-slate-100 rounded-xl border border-slate-200">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  {Icon && <Icon size={13} className={active ? 'text-[#96171B]' : 'text-slate-400'} />}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className={`text-[10px] font-mono tabular-nums ${active ? 'text-[#96171B] font-bold' : 'text-slate-400'}`}>
                      ({tab.count})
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
    <div className="space-y-3.5">
      {/* Top Banner Box - Unified Slate & Rounded-2xl Tokens */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left Title & Description */}
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-red-50 text-[#96171B] border border-red-100 flex items-center justify-center shrink-0 mt-0.5">
              {icon}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-bold tracking-wider text-[#96171B] uppercase">
                  {category}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black font-['Outfit'] text-[#0F172A] tracking-tight leading-snug">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 max-w-3xl leading-relaxed">
                {description}
              </p>
            </div>
          </div>

          {/* Right Action Element */}
          {rightElement && (
            <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
              {rightElement}
            </div>
          )}
        </div>
      </div>

      {/* Segmented Sub-tabs Switcher */}
      {tabs && tabs.length > 0 && onSelectTab && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200 gap-1">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 font-bold border border-slate-200 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  {Icon && <Icon size={14} className={active ? 'text-[#96171B]' : 'text-slate-400'} />}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        active ? 'text-[#96171B] font-bold' : 'text-slate-400'
                      }`}
                    >
                      ({tab.count})
                    </span>
                  )}
                  {tab.badge && (
                    <span className="text-[10px] text-slate-500 font-normal">
                      · {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
