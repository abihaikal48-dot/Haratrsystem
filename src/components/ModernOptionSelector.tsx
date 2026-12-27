import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface OptionItem {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  color?: string;
}

export interface ModernOptionSelectorProps {
  value: string;
  onChange: (val: string) => void;
  options: (string | OptionItem)[];
  placeholder?: string;
  disabled?: boolean;
  inlineChips?: boolean; // Force chips representation if true, combobox if false
  searchable?: boolean;
  label?: string;
  required?: boolean;
  className?: string;
  triggerClassName?: string;
  size?: 'xs' | 'sm' | 'md';
  clearable?: boolean;
}

interface MenuCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

export const ModernOptionSelector: React.FC<ModernOptionSelectorProps> = ({
  value,
  onChange,
  options,
  placeholder = '-- Pilih Opsi --',
  disabled = false,
  inlineChips,
  searchable,
  label,
  required,
  className = '',
  triggerClassName = '',
  size = 'sm',
  clearable = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [menuCoords, setMenuCoords] = useState<MenuCoords | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Normalize options to objects & deduplicate by value
  const rawNormalized: OptionItem[] = (options || []).map((opt) => {
    if (typeof opt === 'string') {
      return { value: opt, label: opt };
    }
    return opt;
  });

  const normalizedOptions: OptionItem[] = [];
  const seenValues = new Set<string>();
  for (const opt of rawNormalized) {
    if (!opt || opt.value === undefined || opt.value === null) continue;
    const vStr = String(opt.value);
    if (!seenValues.has(vStr)) {
      seenValues.add(vStr);
      normalizedOptions.push(opt);
    }
  }

  // Decide if we should render inline chips (default true if <= 5 options and not explicitly set to false)
  const shouldRenderChips = inlineChips !== undefined ? inlineChips : normalizedOptions.length <= 5;
  const showSearchInput = searchable !== undefined ? searchable : normalizedOptions.length > 5;

  // Filter options when searching
  const filteredOptions = normalizedOptions.filter((opt) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      opt.label.toLowerCase().includes(q) ||
      opt.value.toLowerCase().includes(q) ||
      (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
    );
  });

  const updateMenuPosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 8;
    const gap = 6;

    const desiredWidth = Math.min(Math.max(rect.width, 220), viewportW - margin * 2);
    const clampedLeft = Math.max(margin, Math.min(rect.left, viewportW - desiredWidth - margin));

    const spaceBelow = viewportH - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;
    const openUpward = spaceBelow < 240 && spaceAbove > spaceBelow;

    if (openUpward) {
      setMenuCoords({
        bottom: viewportH - rect.top + gap,
        left: clampedLeft,
        width: desiredWidth,
        maxHeight: Math.min(320, Math.max(150, spaceAbove)),
      });
    } else {
      setMenuCoords({
        top: rect.bottom + gap,
        left: clampedLeft,
        width: desiredWidth,
        maxHeight: Math.min(320, Math.max(150, spaceBelow)),
      });
    }
  }, []);

  // Recompute position on open, resize, or scroll
  useEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();

    const handleScrollOrResize = () => updateMenuPosition();
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, updateMenuPosition]);

  // Close on outside click or Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideTrigger = containerRef.current?.contains(target);
      const insideDropdown = dropdownRef.current?.contains(target);
      if (!insideTrigger && !insideDropdown) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const selectedOpt = normalizedOptions.find((o) => o.value === value);

  const sizeClasses = {
    xs: 'px-2.5 py-1.5 text-[11px] min-h-[36px] sm:min-h-[34px]',
    sm: 'px-3 py-2 text-xs min-h-[40px] sm:min-h-[38px]',
    md: 'px-3.5 py-2.5 text-xs min-h-[44px] sm:min-h-[42px]',
  }[size];

  // 1. RENDER CHIPS/PILLS FOR SHORT LISTS
  if (shouldRenderChips) {
    return (
      <div className={`space-y-1.5 ${className}`}>
        {label && (
          <label className="block font-semibold text-[#3d3d3d] text-[11px]">
            {label} {required && <span className="text-[#dc2626]">*</span>}
          </label>
        )}
        <div className="flex flex-wrap gap-1.5">
          {normalizedOptions.map((opt, idx) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={`chip-${opt.value}-${idx}`}
                type="button"
                disabled={disabled}
                onClick={() => onChange(opt.value)}
                className={`${sizeClasses} rounded-xl font-semibold transition-colors flex items-center gap-1.5 cursor-pointer border whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#7a2426] text-white border-[#7a2426]'
                    : 'bg-white text-[#3d3d3d] border-black/10 hover:bg-[#faf6f1] hover:border-black/20 hover:text-[#1f1a17]'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isSelected && <Check size={12} className="shrink-0 stroke-[3]" />}
                <span>{opt.label}</span>
                {opt.badge && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-[#f4eee6] text-[#5c534c]'
                    }`}
                  >
                    {opt.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 2. RENDER SEARCHABLE PORTAL-SAFE COMBOBOX FOR LONGER LISTS
  const dropdownPortal =
    isOpen && menuCoords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: menuCoords.top,
              bottom: menuCoords.bottom,
              left: menuCoords.left,
              width: menuCoords.width,
              maxHeight: menuCoords.maxHeight,
            }}
            className="z-[9999] bg-white rounded-2xl border border-black/10 shadow-lg overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Search Box */}
            {showSearchInput && (
              <div className="p-2 border-b border-black/8 bg-[#faf6f1] sticky top-0 z-10 flex items-center gap-2 shrink-0">
                <Search size={13} className="text-[#837971] shrink-0 ml-1" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Cari opsi / filter..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-transparent text-base sm:text-xs font-medium text-[#1f1a17] outline-none placeholder:text-[#837971] placeholder:font-normal py-1"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="text-[#837971] hover:text-[#1f1a17] p-1 rounded-md cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            {/* Options List */}
            <div className="overflow-y-auto p-1.5 space-y-0.5 flex-1">
              {filteredOptions.length === 0 ? (
                <div className="p-4 text-center text-xs text-[#837971]">
                  Tidak ada opsi yang cocok
                </div>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={`opt-${opt.value}-${idx}`}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setIsOpen(false);
                        setSearch('');
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-[#7a2426]/8 text-[#7a2426] font-bold border border-[#7a2426]/15'
                          : 'hover:bg-[#faf6f1] text-[#1f1a17] font-medium border border-transparent'
                      }`}
                    >
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="truncate">{opt.label}</span>
                          {opt.badge && (
                            <span className="text-[9px] bg-[#f4eee6] text-[#5c534c] px-1.5 py-0.5 rounded font-bold uppercase shrink-0">
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        {opt.sublabel && (
                          <span className="text-[10.5px] text-[#5c534c] font-normal truncate mt-0.5">
                            {opt.sublabel}
                          </span>
                        )}
                      </div>

                      {isSelected && (
                        <Check size={14} className="text-[#7a2426] shrink-0 stroke-[3]" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className={`space-y-1 relative ${className}`} ref={containerRef}>
      {label && (
        <label className="block font-semibold text-[#3d3d3d] text-[11px]">
          {label} {required && <span className="text-[#dc2626]">*</span>}
        </label>
      )}

      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full text-left bg-white border rounded-xl ${sizeClasses} flex items-center justify-between gap-2 transition-colors cursor-pointer ${
          isOpen
            ? 'border-[#7a2426] ring-2 ring-[#7a2426]/12'
            : 'border-black/10 hover:border-black/20'
        } ${disabled ? 'opacity-50 cursor-not-allowed bg-[#f5efe6]' : ''} ${triggerClassName}`}
      >
        <div className="flex items-center gap-2 truncate">
          {selectedOpt ? (
            <div className="flex items-center gap-1.5 truncate">
              <span className="font-semibold text-[#1f1a17] truncate">{selectedOpt.label}</span>
              {selectedOpt.badge && (
                <span className="text-[9.5px] bg-[#7a2426]/8 text-[#7a2426] border border-[#7a2426]/15 px-1.5 py-0.5 rounded-md font-bold shrink-0">
                  {selectedOpt.badge}
                </span>
              )}
            </div>
          ) : (
            <span className="text-[#837971] font-medium truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 text-[#837971] shrink-0">
          {clearable && value && !disabled && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="p-0.5 hover:text-[#1f1a17] rounded cursor-pointer"
              title="Hapus pilihan"
            >
              <X size={12} />
            </span>
          )}
          <ChevronDown
            size={14}
            className={`transition-transform duration-150 ${isOpen ? 'rotate-180 text-[#7a2426]' : ''}`}
          />
        </div>
      </button>

      {dropdownPortal}
    </div>
  );
};
