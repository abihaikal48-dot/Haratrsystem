import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  detailText?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  detailText,
  confirmLabel = 'Hapus Data',
  cancelLabel = 'Batal',
  isDestructive = true,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1f1a17]/45 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-black/10 overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div
              className={`p-3 rounded-xl shrink-0 border ${
                isDestructive
                  ? 'bg-[#fee2e2]/70 text-[#b91c1c] border-[#dc2626]/15'
                  : 'bg-[#fef3c7]/80 text-[#b45309] border-[#b45309]/15'
              }`}
            >
              {isDestructive ? <Trash2 size={22} /> : <AlertTriangle size={22} />}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#1f1a17]">{title}</h3>
                <button
                  type="button"
                  onClick={onCancel}
                  className="p-1.5 text-[#837971] hover:text-[#1f1a17] rounded-xl hover:bg-[#faf6f1] transition-colors cursor-pointer"
                  aria-label="Tutup"
                >
                  <X size={18} />
                </button>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#5c534c]">
                {message}
              </p>

              {detailText && (
                <div className="mt-3 p-2.5 rounded-xl bg-[#faf6f1] border border-black/8 text-xs font-mono text-[#1f1a17] break-words">
                  {detailText}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-[#faf6f1] border-t border-black/8">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#3d3d3d] bg-white hover:bg-[#f5efe6] border border-black/10 rounded-xl transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[40px] px-4 py-2 text-xs font-bold text-white rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 ${
              isDestructive
                ? 'bg-[#dc2626] hover:bg-[#b91c1c]'
                : 'bg-[#7a2426] hover:bg-[#631c1e]'
            }`}
          >
            {isDestructive && <Trash2 size={14} />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
