import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * HARA TROS v2.0 Shared Motion Tokens & Design Primitives
 * Compositor-only (transform + opacity), <= 200ms routine transitions,
 * respects global <MotionConfig reducedMotion="user">.
 */
export const HARA_EASE = [0.16, 1, 0.3, 1] as const;

export const HARA_TRANSITION = {
  duration: 0.18,
  ease: HARA_EASE,
};

export const HARA_FAST_TRANSITION = {
  duration: 0.14,
  ease: HARA_EASE,
};

export const HARA_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 36,
  mass: 0.7,
};

interface AnimatedTabPanelProps {
  panelKey: string | number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Crisp compositor-only panel switch (fade + 6px vertical settle).
 */
export const AnimatedTabPanel: React.FC<AnimatedTabPanelProps> = ({
  panelKey,
  className = '',
  children,
}) => {
  return (
    <motion.div
      key={panelKey}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={HARA_TRANSITION}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface AnimatedProgressBarProps {
  value: number; // 0..100
  tone?: 'brand' | 'emerald' | 'amber' | 'rose' | 'slate';
  heightClass?: string;
  className?: string;
  label?: string;
}

const PROGRESS_TONE_CLASS: Record<NonNullable<AnimatedProgressBarProps['tone']>, string> = {
  brand: 'bg-[#7a2426]',
  emerald: 'bg-[#047857]',
  amber: 'bg-[#b45309]',
  rose: 'bg-[#dc2626]',
  slate: 'bg-[#5c534c]',
};

/**
 * Compositor-only progress bar using transform: scaleX(...) instead of width.
 */
export const AnimatedProgressBar: React.FC<AnimatedProgressBarProps> = ({
  value,
  tone = 'brand',
  heightClass = 'h-1.5',
  className = '',
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`w-full overflow-hidden rounded-full bg-[#f0e9df] ${heightClass} ${className}`}
    >
      <motion.div
        initial={false}
        animate={{ scaleX: clamped / 100 }}
        transition={HARA_TRANSITION}
        className={`h-full w-full origin-left ${PROGRESS_TONE_CLASS[tone]}`}
      />
    </div>
  );
};

interface AnimatedScoreValueProps {
  value: number | string;
  className?: string;
}

/**
 * Numeric readout with subtle vertical settle when the score updates.
 */
export const AnimatedScoreValue: React.FC<AnimatedScoreValueProps> = ({
  value,
  className = '',
}) => {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={String(value)}
        initial={{ opacity: 0.35, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={HARA_FAST_TRANSITION}
        className={`inline-block font-mono tabular-nums ${className}`}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
};

interface StatusTextProps {
  tone: 'emerald' | 'sky' | 'amber' | 'rose' | 'slate' | 'brand';
  children: React.ReactNode;
  className?: string;
}

const STATUS_DOT_COLOR: Record<StatusTextProps['tone'], string> = {
  emerald: 'bg-[#047857]',
  sky: 'bg-[#1d4ed8]',
  amber: 'bg-[#b45309]',
  rose: 'bg-[#dc2626]',
  slate: 'bg-[#837971]',
  brand: 'bg-[#7a2426]',
};

const STATUS_TEXT_COLOR: Record<StatusTextProps['tone'], string> = {
  emerald: 'text-[#047857]',
  sky: 'text-[#1d4ed8]',
  amber: 'text-[#b45309]',
  rose: 'text-[#dc2626]',
  slate: 'text-[#5c534c]',
  brand: 'text-[#7a2426]',
};

/**
 * Zero-pill inline semantic status label.
 */
export const StatusText: React.FC<StatusTextProps> = ({ tone, children, className = '' }) => {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${STATUS_TEXT_COLOR[tone]} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT_COLOR[tone]}`} aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
};

interface SectionTitleProps {
  kicker?: string;
  title: string;
  description?: string;
  right?: React.ReactNode;
  className?: string;
}

/**
 * Clean editorial section heading without shouting uppercase micro-labels.
 */
export const SectionTitle: React.FC<SectionTitleProps> = ({
  kicker,
  title,
  description,
  right,
  className = '',
}) => {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${className}`}>
      <div className="min-w-0">
        {kicker && (
          <div className="text-xs font-semibold text-[#7a2426] leading-snug">{kicker}</div>
        )}
        <h3 className="text-base font-bold text-[#1f1a17] tracking-tight leading-snug">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-[#5c534c] mt-0.5 leading-relaxed">{description}</p>
        )}
      </div>
      {right && <div className="shrink-0 flex items-center gap-2">{right}</div>}
    </div>
  );
};

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (val: T) => void;
  layoutId: string;
  className?: string;
  size?: 'sm' | 'md';
}

/**
 * Animated segmented control with crisp sliding surface pill (layoutId).
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className = '',
  size = 'md',
}: SegmentedControlProps<T>) {
  const btnHeight = size === 'sm' ? 'min-h-[38px] sm:min-h-[34px] px-3 text-xs' : 'min-h-[42px] sm:min-h-[38px] px-3.5 text-xs';
  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 p-1 rounded-xl bg-[#f4eee6] border border-black/8 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative ${btnHeight} rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-1.5 ${
              active ? 'text-[#7a2426]' : 'text-[#5c534c] hover:text-[#1f1a17]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={HARA_SPRING}
                className="absolute inset-0 rounded-lg bg-white border border-black/8"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={`relative z-10 font-mono tabular-nums text-[11px] ${
                  active ? 'text-[#7a2426]' : 'text-[#837971]'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
