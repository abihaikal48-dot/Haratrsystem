import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

interface SpideyExamAnchorProps {
  onClick: () => void;
}

/**
 * Keeps the "Portal Ujian Kru" button 100% horizontally level with the brand logo
 * inside the top bar, while hanging the brand-new happy-eyes upward-pointing
 * HARA mascot directly beneath the button, pivoting at its exact rope anchor (88% 0%).
 */
export const SpideyExamAnchor: React.FC<SpideyExamAnchorProps> = ({ onClick }) => {
  const prefersReducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative inline-flex flex-col items-center shrink-0 select-none"
    >
      {/* Level Header Button — Always aligned horizontally with HaraLogo */}
      <motion.button
        type="button"
        onClick={onClick}
        whileHover={prefersReducedMotion ? undefined : { y: -1 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
        className="relative z-20 inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-white hover:bg-red-50/90 text-[#96171B] border border-red-200/90 text-[11px] sm:text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96171B]"
      >
        <span className="hidden sm:inline">Portal Ujian Kru</span>
        <span className="sm:hidden">Ujian Kru</span>
        <ExternalLink size={12} className="shrink-0" />
      </motion.button>

      {/* Hanging Web-Masked HARA Mascot Directly Beneath Button, Pointing Straight UP */}
      {!imgFailed && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[2px] z-10 pointer-events-auto">
          <motion.button
            type="button"
            onClick={onClick}
            aria-label="Buka Portal Ujian Kru"
            style={{ transformOrigin: '88% 0%' }}
            initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : isHovered
                  ? { opacity: 1, y: 2, rotate: 0, scale: 1.05 }
                  : {
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      rotate: [-2.2, 2.2, -2.2],
                    }
            }
            transition={
              isHovered
                ? { type: 'spring', stiffness: 320, damping: 18 }
                : {
                    opacity: { duration: 0.3 },
                    y: { type: 'spring', stiffness: 220, damping: 18 },
                    rotate: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
                  }
            }
            className="block cursor-pointer focus-visible:outline-2 focus-visible:outline-[#96171B] rounded-lg"
          >
            <img
              src="/assets/mascot/hara_pose_spidey_dynamic_clean.webp"
              alt="Maskot HARA bertopeng jaring bergelantungan menunjuk ke tombol Portal Ujian Kru"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-[64px] sm:h-[82px] w-auto max-w-none object-contain block drop-shadow-[0_6px_12px_rgba(15,23,42,0.14)]"
              draggable={false}
            />
          </motion.button>
        </div>
      )}
    </div>
  );
};
