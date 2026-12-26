import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search, X } from 'lucide-react';

export interface HaraSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  group?: string;
  disabled?: boolean;
}

export interface HaraSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: HaraSelectOption[];
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  compact?: boolean;
  icon?: React.ReactNode;
  className?: string;
  triggerClassName?: string;
  align?: 'left' | 'right';
  ariaLabel?: string;
}

export const HaraSelect: React.FC<HaraSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Pilih opsi...',
  searchable,
  searchPlaceholder = 'Cari pilihan...',
  disabled = false,
  compact = false,
  icon,
  className = '',
  triggerClassName = '',
  align = 'left',
  ariaLabel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxListHeight: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const showSearch = searchable ?? options.length >= 8;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q)) ||
        (opt.group && opt.group.toLowerCase().includes(q))
    );
  }, [options, searchQuery]);

  const groupedOptions = useMemo(() => {
    const hasGroups = filteredOptions.some((o) => Boolean(o.group));
    if (!hasGroups) {
      return [{ group: '', items: filteredOptions }];
    }
    const map = new Map<string, HaraSelectOption[]>();
    filteredOptions.forEach((opt) => {
      const key = opt.group || 'Lainnya';
      const arr = map.get(key) || [];
      arr.push(opt);
      map.set(key, arr);
    });
    return Array.from(map.entries()).map(([group, items]) => ({ group, items }));
  }, [filteredOptions]);

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 10;
    const desiredWidth = Math.min(Math.max(rect.width, 220), vw - margin * 2);

    let left = align === 'right' ? rect.right - desiredWidth : rect.left;
    if (left + desiredWidth > vw - margin) {
      left = Math.max(margin, vw - desiredWidth - margin);
    }
    if (left < margin) {
      left = margin;
    }

    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const chromeHeight = showSearch ? 62 : 12;

    let top = rect.bottom + 6;
    let available = spaceBelow - 6;
    if (spaceBelow < 210 && spaceAbove > spaceBelow) {
      const panelHeight = Math.min(340, spaceAbove - 6);
      top = Math.max(margin, rect.top - panelHeight - 6);
      available = panelHeight;
    }

    const maxListHeight = Math.max(140, Math.min(288, available - chromeHeight));
    setMenuPos({ top, left, width: desiredWidth, maxListHeight });
  }, [align, showSearch]);

  useEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleReposition = () => updateMenuPosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, updateMenuPosition]);

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setSearchQuery('');
        requestAnimationFrame(() => updateMenuPosition());
      }
      return next;
    });
  };

  const portal =
    isOpen && menuPos && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
            }}
            className="z-[9999] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-slate-900"
          >
            {showSearch && (
              <div className="p-2.5 border-b border-slate-100 bg-slate-50/90">
                <div className="relative">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-200 bg-white text-base sm:text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#96171B]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Hapus pencarian"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>
            )}

            <div
              style={{ maxHeight: menuPos.maxListHeight }}
              className="overflow-y-auto overscroll-contain py-1"
            >
              {filteredOptions.length === 0 ? (
                <div className="px-3.5 py-5 text-center text-xs text-slate-400">
                  Tidak ada opsi yang cocok.
                </div>
              ) : (
                groupedOptions.map((grp) => (
                  <div key={grp.group || 'default'}>
                    {grp.group && (
                      <div className="px-3.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/70 border-y border-slate-100 first:border-t-0">
                        {grp.group}
                      </div>
                    )}
                    {grp.items.map((opt, optIdx) => {
                      const isSelected = opt.value === value;
                      return (
                        <button
                          key={`${grp.group || 'default'}-${opt.value}-${optIdx}`}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          disabled={opt.disabled}
                          onClick={() => {
                            if (opt.disabled) return;
                            onChange(opt.value);
                            setIsOpen(false);
                          }}
                          className={`w-full min-h-[42px] px-3.5 py-2 text-left flex items-center justify-between gap-2.5 text-xs transition-colors ${
                            opt.disabled
                              ? 'opacity-45 cursor-not-allowed text-slate-400'
                              : isSelected
                              ? 'bg-red-50/85 text-[#96171B] font-bold cursor-pointer'
                              : 'text-slate-800 hover:bg-slate-50 font-medium cursor-pointer'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate leading-snug">{opt.label}</div>
                            {opt.sublabel && (
                              <div className="text-[11px] text-slate-500 font-normal truncate mt-0.5">
                                {opt.sublabel}
                              </div>
                            )}
                          </div>
                          {isSelected && <Check size={14} className="text-[#96171B] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        onClick={handleToggle}
        className={`w-full ${
          compact ? 'min-h-[38px] px-2.5 py-1.5' : 'min-h-[42px] px-3 py-2'
        } rounded-xl border bg-white text-left flex items-center justify-between gap-2 text-xs transition-colors ${
          disabled
            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
            : isOpen
            ? 'border-[#96171B] ring-2 ring-[#96171B]/15 text-slate-900 cursor-pointer'
            : 'border-slate-200 hover:border-slate-300 text-slate-800 cursor-pointer'
        } ${triggerClassName}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {icon && <span className="shrink-0 text-slate-400 flex items-center">{icon}</span>}
          <span
            className={`truncate ${
              selectedOption ? 'font-semibold text-slate-900' : 'text-slate-400 font-normal'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[#96171B]' : 'text-slate-400'
          }`}
        />
      </button>
      {portal}
    </div>
  );
};
