import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface DetailDrawerProps {
  open: boolean;
  onClose: () => void;
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  open,
  onClose,
  eyebrow,
  title,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="detail-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/35 z-50"
          />
          <motion.aside
            key="detail-drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="fixed top-0 right-0 z-50 h-full w-full max-w-md bg-[#faf6f1] shadow-xl border-l border-black/10 flex flex-col"
          >
            <div className="absolute left-0 top-10 bottom-10 w-1 rounded-full hara-accent-bar" aria-hidden="true" />
            <div className="px-6 py-5 bg-white border-b border-black/8 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#837971] truncate">
                  {eyebrow}
                </div>
                <h2 className="text-lg font-black text-[#7a2426] mt-0.5 leading-snug truncate">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-black/50 hover:bg-black/5 hover:text-[#7a2426] shrink-0 transition-colors cursor-pointer"
                aria-label="Tutup Detail"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">{children}</div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
