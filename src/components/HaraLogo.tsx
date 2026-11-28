import React from 'react';

export const OFFICIAL_HARA_LOGO_SRC = '/hara-logo-clean.png';

interface HaraLogoProps {
  variant?: 'full' | 'icon' | 'dark-full' | 'white' | 'horizontal' | 'badge' | 'symbol' | 'vertical' | 'color';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  showSubtitle?: boolean;
  interactive?: boolean;
}

export const HaraLogo: React.FC<HaraLogoProps> = ({
  variant = 'full',
  size = 'md',
  className = '',
  showSubtitle = true,
}) => {
  const sizeMap = {
    xs: { icon: 28, titleSize: 13, subSize: 8, badgeSize: 8, gap: 'gap-2' },
    sm: { icon: 36, titleSize: 15, subSize: 8.5, badgeSize: 8.5, gap: 'gap-2.5' },
    md: { icon: 44, titleSize: 18, subSize: 9, badgeSize: 9, gap: 'gap-2.5' },
    lg: { icon: 54, titleSize: 22, subSize: 10, badgeSize: 10, gap: 'gap-3' },
    xl: { icon: 72, titleSize: 28, subSize: 11.5, badgeSize: 11, gap: 'gap-3.5' },
    '2xl': { icon: 96, titleSize: 36, subSize: 13, badgeSize: 12, gap: 'gap-4' },
  };

  const dim = sizeMap[size] || sizeMap.md;
  const isDark = variant === 'dark-full' || variant === 'white';

  const renderIcon = (iconSize: number, darkBg = false) => (
    <span
      style={{ width: iconSize, height: iconSize }}
      className={`relative inline-flex items-center justify-center shrink-0 rounded-xl select-none transition-transform duration-200 ${
        darkBg
          ? 'bg-white p-1 shadow-xs ring-1 ring-white/25'
          : 'bg-white p-0.5 border border-slate-200/80 shadow-2xs'
      }`}
    >
      <img
        src={OFFICIAL_HARA_LOGO_SRC}
        alt="Logo Resmi Hara TROS"
        width={iconSize}
        height={iconSize}
        draggable={false}
        className="w-full h-full object-contain select-none"
      />
    </span>
  );

  if (variant === 'icon' || variant === 'symbol') {
    return (
      <div
        className={`inline-flex items-center justify-center ${className}`}
        title="Hara TROS — Trainer & Operations System"
      >
        {renderIcon(dim.icon, false)}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center ${dim.gap} select-none ${className}`}>
      {renderIcon(dim.icon, isDark)}

      <div className="flex flex-col justify-center leading-none text-left min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`font-black tracking-tight whitespace-nowrap ${
              isDark ? 'text-white' : 'text-[#96171B]'
            }`}
            style={{
              fontSize: `${dim.titleSize}px`,
              lineHeight: 1.05,
              letterSpacing: '-0.025em',
              fontFamily: '"Outfit", "Plus Jakarta Sans", -apple-system, sans-serif',
              fontWeight: 900,
            }}
          >
            <span>HARA</span>
            <span className="text-[#D48B1E] ml-1">CHICKEN</span>
          </span>

          <span
            className={`font-extrabold uppercase tracking-wider rounded-md border shrink-0 ${
              isDark
                ? 'bg-amber-400/15 text-amber-300 border-amber-400/30'
                : 'bg-red-50 text-[#96171B] border-red-200/90'
            }`}
            style={{
              fontSize: `${dim.badgeSize}px`,
              padding: '2px 6px',
              lineHeight: 1.1,
              fontFamily: '"Outfit", sans-serif',
              letterSpacing: '0.08em',
            }}
          >
            TROS
          </span>
        </div>

        {showSubtitle && (
          <div className="flex items-center gap-1.5 mt-1">
            <span
              className={`font-semibold uppercase tracking-[0.11em] truncate ${
                isDark ? 'text-amber-200/90' : 'text-slate-500'
              }`}
              style={{
                fontSize: `${dim.subSize}px`,
                fontFamily: '"Plus Jakarta Sans", sans-serif',
              }}
            >
              TRAINER &amp; OPERATIONS SYSTEM
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
