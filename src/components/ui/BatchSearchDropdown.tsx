import React, { useState, useMemo, useRef, useEffect } from 'react';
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
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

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
    if (status === 'Berjalan') return 'text-emerald-700';
    if (status === 'Selesai') return 'text-slate-500';
    return 'text-amber-700';
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setTimeout(() => searchInputRef.current?.focus(), 30);
        }}
        className={`w-full ${
          compact ? 'min-h-[38px] px-2.5 py-1.5' : 'min-h-[42px] px-3.5 py-2'
        } rounded-xl border bg-white text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
          isOpen
            ? 'border-[#96171B] ring-2 ring-[#96171B]/15'
            : 'border-slate-200 hover:border-slate-300'
        }`}
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Layers size={14} className="text-[#96171B] shrink-0" />
          {selectedBatchId === 'ALL' && includeAllOption ? (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 truncate">{allOptionLabel}</div>
            </div>
          ) : selectedBatch ? (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 truncate">
                {selectedBatch.nama_batch}
              </div>
              {!compact && (
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5 truncate tabular-nums">
                  <span className="font-mono text-slate-600">{selectedBatch.nomor_batch}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatShortDateRange(selectedBatch.tanggal_mulai, selectedBatch.tanggal_selesai)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedBatch.peserta?.length || 0} Kru</span>
                </div>
              )}
            </div>
          ) : (
            <span className="text-xs text-slate-400 truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {compact && selectedBatch && (
            <span className="text-[11px] font-mono tabular-nums text-slate-500 hidden sm:inline">
              {selectedBatch.peserta?.length || 0} Kru
            </span>
          )}
          <ChevronDown
            size={14}
            className={`text-slate-400 transition-transform duration-150 ${isOpen ? 'rotate-180 text-[#96171B]' : ''}`}
          />
        </div>
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 z-50 w-full min-w-[300px] sm:min-w-[360px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
          {/* Search Bar & Status Filter */}
          <div className="p-3 border-b border-slate-100 bg-slate-50/70 space-y-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsOpen(false);
                }}
                placeholder="Cari nama batch, tanggal, atau nama peserta..."
                className="w-full pl-8 pr-7 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#96171B]"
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

            <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`flex-1 py-1 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Batch List */}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {includeAllOption && (
              <button
                type="button"
                onClick={() => {
                  onSelectBatch('ALL');
                  setIsOpen(false);
                }}
                className={`w-full min-h-[44px] px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                  selectedBatchId === 'ALL'
                    ? 'bg-red-50/70 text-[#96171B]'
                    : 'hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div>
                  <div className="font-bold">{allOptionLabel}</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    Menampilkan gabungan dari {batches.length} batch terdaftar
                  </div>
                </div>
                {selectedBatchId === 'ALL' && <Check size={15} className="text-[#96171B] shrink-0" />}
              </button>
            )}

            {filteredBatches.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500">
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
                    className={`w-full min-h-[48px] px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-red-50/75 text-[#96171B]'
                        : 'hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-xs font-bold truncate">{b.nama_batch}</div>
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                        <span className="font-mono text-slate-600">{b.nomor_batch}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={11} className="text-slate-400" />
                          {formatShortDateRange(b.tanggal_mulai, b.tanggal_selesai)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Users size={11} className="text-slate-400" />
                          {b.peserta?.length || 0} Kru
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${statusTextColor(b.status)}`}>
                          {b.status}
                        </span>
                      </div>
                      {matchedPeserta && (
                        <div className="text-[10.5px] text-[#96171B] font-medium truncate">
                          Peserta cocok: {matchedPeserta.nama_kru} ({matchedPeserta.kode_outlet})
                        </div>
                      )}
                    </div>
                    {isSelected && <Check size={15} className="text-[#96171B] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer Quick Action */}
          <div className="px-3 py-2 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between text-[11px] text-slate-500">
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
                className="inline-flex items-center gap-1 font-bold text-[#96171B] hover:text-[#7A1216] cursor-pointer"
              >
                <Plus size={12} />
                <span>Buka Batch Baru</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
