import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Store, Search, Check, Plus, ChevronDown, X } from 'lucide-react';
import { Outlet } from '../../types';
import {
  findOutletByNameOrCode,
  formatCanonicalOutletName,
  generateAutoOutletCode,
  resolveOrCreateOutletByName,
  stripHaraPrefix,
} from '../../lib/outletAutoCode';
import { db } from '../../lib/storage';

interface OutletNameComboboxProps {
  /** Nilai saat ini (bisa berupa kode_outlet atau nama_outlet) */
  value: string;
  /** Mode nilai yang dikirim ke parent: 'code' menyimpan kode_outlet (untuk Master Kru), 'name' menyimpan nama singkat/outlet */
  valueMode?: 'code' | 'name';
  outlets: Outlet[];
  onChange: (nextValue: string, meta?: { outlet: Outlet; created: boolean }) => void;
  placeholder?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  allowCreateNew?: boolean;
  helperText?: string;
}

export const OutletNameCombobox: React.FC<OutletNameComboboxProps> = ({
  value,
  valueMode = 'code',
  outlets,
  onChange,
  placeholder = 'Pilih atau ketik nama outlet (misal: RSI, Condongcatur)...',
  disabled = false,
  size = 'sm',
  allowCreateNew = true,
  helperText,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOutlet = useMemo(
    () => findOutletByNameOrCode(value, outlets),
    [value, outlets]
  );

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  const sortedOutlets = useMemo(() => {
    return [...outlets].sort((a, b) =>
      stripHaraPrefix(a.nama_outlet).localeCompare(stripHaraPrefix(b.nama_outlet), 'id')
    );
  }, [outlets]);

  const filteredOutlets = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedOutlets;
    return sortedOutlets.filter((o) => {
      const name = (o.nama_outlet || '').toLowerCase();
      const short = stripHaraPrefix(o.nama_outlet || '').toLowerCase();
      const code = (o.kode_outlet || '').toLowerCase();
      return name.includes(q) || short.includes(q) || code.includes(q);
    });
  }, [sortedOutlets, query]);

  const trimmedQuery = query.trim();
  const exactMatchExists = useMemo(() => {
    if (!trimmedQuery) return true;
    return Boolean(findOutletByNameOrCode(trimmedQuery, outlets));
  }, [trimmedQuery, outlets]);

  const canCreateNew = allowCreateNew && trimmedQuery.length >= 2 && !exactMatchExists;

  const autoCodePreview = useMemo(() => {
    if (!canCreateNew) return '';
    return generateAutoOutletCode(formatCanonicalOutletName(trimmedQuery), outlets);
  }, [canCreateNew, trimmedQuery, outlets]);

  const handleSelectExisting = (outlet: Outlet) => {
    const nextVal = valueMode === 'code' ? outlet.kode_outlet : stripHaraPrefix(outlet.nama_outlet);
    onChange(nextVal, { outlet, created: false });
    setQuery('');
    setIsOpen(false);
  };

  const handleCreateAndSelect = () => {
    if (!trimmedQuery) return;
    const result = resolveOrCreateOutletByName(trimmedQuery, outlets, (newOutlet) => {
      db.insertRow('outlets', newOutlet);
    });
    const nextVal =
      valueMode === 'code'
        ? result.outlet.kode_outlet
        : stripHaraPrefix(result.outlet.nama_outlet);
    onChange(nextVal, result);
    setQuery('');
    setIsOpen(false);
  };

  const displayLabel = selectedOutlet
    ? selectedOutlet.nama_outlet
    : value
    ? value
    : '';

  const totalItems = filteredOutlets.length + (canCreateNew ? 1 : 0);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (totalItems > 0 ? (prev + 1) % totalItems : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (totalItems > 0 ? (prev - 1 + totalItems) % totalItems : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex < filteredOutlets.length) {
        handleSelectExisting(filteredOutlets[activeIndex]);
      } else if (canCreateNew) {
        handleCreateAndSelect();
      }
    }
  };

  const heightCls = size === 'md' ? 'min-h-[44px] sm:min-h-[42px] px-3 py-2 text-xs' : 'min-h-[40px] sm:min-h-[38px] px-3 py-1.5 text-xs';

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setIsOpen((prev) => !prev);
          setActiveIndex(0);
          setTimeout(() => inputRef.current?.focus(), 30);
        }}
        className={`w-full ${heightCls} rounded-xl border bg-white text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          isOpen
            ? 'border-[#7a2426] ring-2 ring-[#7a2426]/12'
            : 'border-black/10 hover:border-black/20'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Store size={14} className="text-[#837971] shrink-0" />
          {displayLabel ? (
            <div className="min-w-0 flex-1 flex items-center gap-1.5">
              <span className="font-semibold text-[#1f1a17] truncate">{displayLabel}</span>
              {selectedOutlet?.kode_outlet && (
                <span className="text-[11px] font-mono tabular-nums text-[#837971] shrink-0">
                  · {selectedOutlet.kode_outlet}
                </span>
              )}
            </div>
          ) : (
            <span className="text-[#837971] truncate font-medium">{placeholder}</span>
          )}
        </div>
        <ChevronDown
          size={14}
          className={`text-[#837971] shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180 text-[#7a2426]' : ''}`}
        />
      </button>

      {helperText && (
        <p className="mt-1 text-[11px] text-[#5c534c] leading-snug">{helperText}</p>
      )}

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 bg-white rounded-2xl border border-black/10 shadow-lg overflow-hidden">
          <div className="p-2.5 border-b border-black/8 bg-[#faf6f1]">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#837971]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Cari atau ketik nama outlet baru..."
                className="w-full pl-8 pr-7 py-2 rounded-xl border border-black/10 bg-white text-base sm:text-xs font-medium text-[#1f1a17] placeholder-[#837971] focus:outline-none focus:border-[#7a2426]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#837971] hover:text-[#1f1a17] cursor-pointer"
                  aria-label="Bersihkan pencarian"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto py-1">
            {filteredOutlets.map((o, idx) => {
              const isSelected = selectedOutlet?.id === o.id;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => handleSelectExisting(o)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`w-full min-h-[42px] sm:min-h-[40px] px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#7a2426]/8 text-[#7a2426] font-bold'
                      : isActive
                      ? 'bg-[#faf6f1] text-[#1f1a17]'
                      : 'text-[#3d3d3d] hover:bg-[#faf6f1]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{o.nama_outlet}</div>
                    <div className="text-[11px] text-[#837971] font-mono tabular-nums">
                      Kode otomatis: {o.kode_outlet}
                    </div>
                  </div>
                  {isSelected && <Check size={14} className="text-[#7a2426] shrink-0" />}
                </button>
              );
            })}

            {filteredOutlets.length === 0 && !canCreateNew && (
              <div className="px-3 py-4 text-center text-xs text-[#837971]">
                Outlet tidak ditemukan. Ketik minimal 2 huruf untuk mendaftarkan outlet baru.
              </div>
            )}

            {canCreateNew && (
              <div className="p-1.5 border-t border-black/8 bg-[#faf6f1]">
                <button
                  type="button"
                  onClick={handleCreateAndSelect}
                  onMouseEnter={() => setActiveIndex(filteredOutlets.length)}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                    activeIndex === filteredOutlets.length
                      ? 'bg-[#7a2426] text-white'
                      : 'bg-white border border-[#7a2426]/25 text-[#7a2426] hover:bg-[#7a2426]/6'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Plus size={14} className="shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold truncate">
                        Gunakan &amp; daftarkan &ldquo;{formatCanonicalOutletName(trimmedQuery)}&rdquo;
                      </div>
                      <div
                        className={`text-[10.5px] font-mono tabular-nums ${
                          activeIndex === filteredOutlets.length ? 'text-white/80' : 'text-[#5c534c]'
                        }`}
                      >
                        Kode dibuat otomatis: {autoCodePreview} · Kepala Outlet kosong
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
