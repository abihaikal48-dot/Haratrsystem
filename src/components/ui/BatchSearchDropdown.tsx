import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Search, ChevronDown, Check, Users, Calendar, Plus, X, Layers
} from 'lucide-react';
import { OnboardingBatch } from '../../types';

interface BatchSearchDropdownProps {
  batches: OnboardingBatch[];
  selectedBatchId: string;
  onSelectBatch: (batchId: string) => void;
  includeAllOption?: boolean;
  allOptionLabel?: string;
  onCreateNewBatch?: () => void;
  placeholder?: string;
  compact?: boolean;
  className?: string;
}

const STATUS_FILTERS = ['Semua', 'Berjalan', 'Direncanakan', 'Selesai'] as const;
type StatusFilterType = (typeof STATUS_FILTERS)[number];

function formatShortDateRange(start?: string, end?: string): string {
  if (!start) return '-';
  try {
    const d1 = new Date(start);
    if (Number.isNaN(d1.getTime())) return start;
    const fmt = (d: Date) =>
      d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    if (!end || end === start) return fmt(d1);
    const d2 = new Date(end);
    if (Number.isNaN(d2.getTime())) return fmt(d1);
    if (d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear()) {
      return `${String(d1.getDate()).padStart(2, '0')}–${fmt(d2)}`;
    }
    return `${fmt(d1)} – ${fmt(d2)}`;
  } catch {
    return start;
  }
}

export const BatchSearchDropdown: React.FC<BatchSearchDropdownProps> = ({
  batches,
  selectedBatchId,
  onSelectBatch,
  includeAllOption = false,
  allOptionLabel = 'Semua Batch (Seluruh Kru)',
  onCreateNewBatch,
  placeholder = 'Pilih batch pelatihan...',
  compact = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('Semua');
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxListHeight: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const desiredWidth = Math.min(Math.max(rect.width, 360), vw - margin * 2);

    let left = rect.left;
    if (left + desiredWidth > vw - margin) {
      left = Math.max(margin, vw - desiredWidth - margin);
    }
    if (left < margin) {
      left = margin;
    }

    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const chromeHeight = 148; // header search + filter + footer

    // Prefer opening below; flip above only if very tight below and much more room above
    let top = rect.bottom + 6;
    let availableTotal = spaceBelow - 6;
    if (spaceBelow < 260 && spaceAbove > spaceBelow) {
      const panelHeight = Math.min(440, spaceAbove - 6);
      top = Math.max(margin, rect.top - panelHeight - 6);
      availableTotal = panelHeight;
    }

    const maxListHeight = Math.max(180, Math.min(360, availableTotal - chromeHeight));
    setMenuPos({
      top,
      left,
      width: desiredWidth,
      maxListHeight,
    });
  }, []);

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

  // Urutkan batch terbaru di paling atas
  const sortedBatches = useMemo(() => {
    return [...batches].sort((a, b) => {
      const da = a.tanggal_mulai || a.created_at || '';
      const dbStr = b.tanggal_mulai || b.created_at || '';
      return dbStr.localeCompare(da);
    });
  }, [batches]);

  const filteredBatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedBatches.filter((b) => {
      if (statusFilter !== 'Semua' && b.status !== statusFilter) return false;
      if (!q) return true;
      const inMeta =
        (b.nama_batch || '').toLowerCase().includes(q) ||
        (b.nomor_batch || '').toLowerCase().includes(q) ||
        (b.tanggal_mulai || '').toLowerCase().includes(q) ||
        (b.kode_outlet_lokasi || '').toLowerCase().includes(q);
      if (inMeta) return true;
      return (b.peserta || []).some(
        (p) =>
          (p.nama_kru || '').toLowerCase().includes(q) ||
          (p.kode_outlet || '').toLowerCase().includes(q)
      );
    });
  }, [sortedBatches, searchQuery, statusFilter]);

  const selectedBatch = useMemo(
    () => batches.find((b) => b.id === selectedBatchId) || null,
    [batches, selectedBatchId]
  );

  const statusTextColor = (status?: string) => {
    if (status === 'Berjalan') return 'text-[#047857]';
    if (status === 'Selesai') return 'text-[#837971]';
    return 'text-[#b45309]';
  };

  const dropdownPortal =
    isOpen && menuPos && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
            }}
            className="z-[9999] bg-white rounded-2xl border border-black/10 shadow-lg overflow-hidden"
          >
            {/* Search Bar & Status Filter */}
            <div className="p-3 border-b border-black/8 bg-[#faf6f1] space-y-2">
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#837971]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setIsOpen(false);
                  }}
                  placeholder="Cari nama batch, tanggal, atau nama peserta..."
                  className="w-full pl-8 pr-7 py-2 rounded-xl border border-black/10 bg-white text-base sm:text-xs font-medium text-[#1f1a17] placeholder-[#837971] focus:outline-none focus:border-[#7a2426] focus:ring-2 focus:ring-[#7a2426]/12"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#837971] hover:text-[#1f1a17] cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#f0e9df] rounded-xl">
                {STATUS_FILTERS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`flex-1 py-1.5 sm:py-1 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      statusFilter === st
                        ? 'bg-white text-[#7a2426] border border-black/8'
                        : 'text-[#5c534c] hover:text-[#1f1a17]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Batch List */}
            <div
              style={{ maxHeight: menuPos.maxListHeight }}
              className="overflow-y-auto divide-y divide-black/6 overscroll-contain"
            >
              {includeAllOption && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectBatch('ALL');
                    setIsOpen(false);
                  }}
                  className={`w-full min-h-[46px] px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                    selectedBatchId === 'ALL'
                      ? 'bg-[#7a2426]/8 text-[#7a2426]'
                      : 'hover:bg-[#faf6f1] text-[#1f1a17]'
                  }`}
                >
                  <div>
                    <div className="font-bold">{allOptionLabel}</div>
                    <div className="text-[11px] text-[#5c534c] tabular-nums">
                      Menampilkan gabungan dari {batches.length} batch terdaftar
                    </div>
                  </div>
                  {selectedBatchId === 'ALL' && <Check size={15} className="text-[#7a2426] shrink-0" />}
                </button>
              )}

              {filteredBatches.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-[#837971]">
                  Tidak ada batch yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                filteredBatches.map((b) => {
                  const isSelected = selectedBatchId === b.id;
                  const matchedPeserta = searchQuery.trim()
                    ? (b.peserta || []).find((p) =>
                        (p.nama_kru || '').toLowerCase().includes(searchQuery.trim().toLowerCase())
                      )
                    : undefined;

                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        onSelectBatch(b.id);
                        setIsOpen(false);
                      }}
                      className={`w-full min-h-[50px] px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#7a2426]/8 text-[#7a2426]'
                          : 'hover:bg-[#faf6f1] text-[#1f1a17]'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-xs font-bold leading-snug">{b.nama_batch}</div>
                        <div className="text-[11px] text-[#5c534c] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                          <span className="font-mono text-[#3d3d3d]">{b.nomor_batch}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={11} className="text-[#837971]" />
                            {formatShortDateRange(b.tanggal_mulai, b.tanggal_selesai)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Users size={11} className="text-[#837971]" />
                            {b.peserta?.length || 0} Kru
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${statusTextColor(b.status)}`}>
                            {b.status}
                          </span>
                        </div>
                        {matchedPeserta && (
                          <div className="text-[10.5px] text-[#7a2426] font-medium truncate">
                            Peserta cocok: {matchedPeserta.nama_kru} ({matchedPeserta.kode_outlet})
                          </div>
                        )}
                      </div>
                      {isSelected && <Check size={15} className="text-[#7a2426] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer Quick Action */}
            <div className="px-3.5 py-2.5 border-t border-black/8 bg-[#faf6f1] flex items-center justify-between text-[11px] text-[#5c534c]">
              <span className="tabular-nums">
                Menampilkan {filteredBatches.length} dari {batches.length} batch
              </span>
              {onCreateNewBatch && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onCreateNewBatch();
                  }}
                  className="inline-flex items-center gap-1 font-bold text-[#7a2426] hover:text-[#7a2426] cursor-pointer"
                >
                  <Plus size={12} />
                  <span>Buka Batch Baru</span>
                </button>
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
        onClick={() => {
          setIsOpen((prev) => {
            const next = !prev;
            if (next) {
              requestAnimationFrame(() => {
                updateMenuPosition();
              });
            }
            return next;
          });
        }}
        className={`w-full ${
          compact ? 'min-h-[40px] sm:min-h-[38px] px-2.5 py-1.5' : 'min-h-[44px] sm:min-h-[42px] px-3.5 py-2'
        } rounded-xl border bg-white text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
          isOpen
            ? 'border-[#7a2426] ring-2 ring-[#7a2426]/12'
            : 'border-black/10 hover:border-black/20'
        }`}
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Layers size={14} className="text-[#7a2426] shrink-0" />
          {selectedBatchId === 'ALL' && includeAllOption ? (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#1f1a17] truncate">{allOptionLabel}</div>
            </div>
          ) : selectedBatch ? (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#1f1a17] truncate">
                {selectedBatch.nama_batch}
              </div>
              {!compact && (
                <div className="text-[11px] text-[#5c534c] flex items-center gap-1.5 truncate tabular-nums">
                  <span className="font-mono text-[#3d3d3d]">{selectedBatch.nomor_batch}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatShortDateRange(selectedBatch.tanggal_mulai, selectedBatch.tanggal_selesai)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedBatch.peserta?.length || 0} Kru</span>
                </div>
              )}
            </div>
          ) : (
            <span className="text-xs text-[#837971] truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {compact && selectedBatch && (
            <span className="text-[11px] font-mono tabular-nums text-[#5c534c] hidden sm:inline">
              {selectedBatch.peserta?.length || 0} Kru
            </span>
          )}
          <ChevronDown
            size={14}
            className={`text-[#837971] transition-transform duration-150 ${isOpen ? 'rotate-180 text-[#7a2426]' : ''}`}
          />
        </div>
      </button>

      {dropdownPortal}
    </div>
  );
};
