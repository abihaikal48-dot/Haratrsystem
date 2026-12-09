import React, { useState } from 'react';
import {
  Play, Pause, CheckCircle2, Plus, Users, Clock, Timer,
  X, Flame, UserPlus, Check, AlertTriangle, Layers
} from 'lucide-react';
import type { AssessmentSessionTab, SOPProductItem } from './OnboardingProductPracticeView';
import type { Kru } from '../../types';
import { HaraSelect } from '../ui/HaraSelect';

interface LiveMultiTimerDockProps {
  sessions: AssessmentSessionTab[];
  activeTabId: string;
  allProducts: SOPProductItem[];
  candidateKrus: Kru[];
  getProductTargetSeconds: (productName: string) => number;
  getPlacementLabel: (crewName: string) => string;
  onSelectSession: (sessionId: string) => void;
  onToggleSessionTimer: (sessionId: string, action: 'start' | 'pause' | 'reset') => void;
  onFinishAndGradeSession: (sessionId: string) => void;
  onToggleAllTimers: (action: 'start_all' | 'pause_all') => void;
  onQuickAddCrewSession: (payload: {
    kru?: Kru;
    manualName?: string;
    productName: string;
    autoStart: boolean;
  }) => void;
  onOpenBatchMultiPicker: () => void;
  onCloseSession: (sessionId: string) => void;
}

const formatClock = (totalSec: number): string => {
  const safe = Math.max(0, Math.floor(totalSec || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const LiveMultiTimerDock: React.FC<LiveMultiTimerDockProps> = ({
  sessions,
  activeTabId,
  allProducts,
  candidateKrus,
  getProductTargetSeconds,
  getPlacementLabel,
  onSelectSession,
  onToggleSessionTimer,
  onFinishAndGradeSession,
  onToggleAllTimers,
  onQuickAddCrewSession,
  onOpenBatchMultiPicker,
  onCloseSession,
}) => {
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddMode, setQuickAddMode] = useState<'list' | 'manual'>('list');
  const [selectedKruId, setSelectedKruId] = useState<string>('');
  const [manualCrewName, setManualCrewName] = useState<string>('');
  const [selectedProductName, setSelectedProductName] = useState<string>(
    allProducts[0]?.nama || 'Nasi 4 Cup'
  );
  const [autoStartTimer, setAutoStartTimer] = useState<boolean>(true);

  const runningCount = sessions.filter((s) => s.isTimerRunning).length;
  const activeSessionIds = new Set(sessions.filter((s) => !s.isManualName).map((s) => s.kruId));

  const crewOptions = candidateKrus.map((k) => ({
    value: k.id,
    label: k.nama_kru,
    sublabel: `${getPlacementLabel(k.nama_kru)} · ${k.divisi}${activeSessionIds.has(k.id) ? ' (Sudah di papan)' : ''}`,
    group: activeSessionIds.has(k.id) ? 'Sudah Aktif di Papan' : 'Siap Ditambahkan',
  }));

  const productOptions = allProducts.map((p) => ({
    value: p.nama,
    label: p.nama,
    sublabel: `${p.station} · Target ${formatClock(p.stdDetik)}`,
    group: `${p.day} · ${p.station}`,
  }));

  const handleConfirmQuickAdd = () => {
    if (quickAddMode === 'manual') {
      const cleanName = manualCrewName.trim();
      if (!cleanName) return;
      onQuickAddCrewSession({
        manualName: cleanName,
        productName: selectedProductName || allProducts[0]?.nama || 'Nasi 4 Cup',
        autoStart: autoStartTimer,
      });
      setManualCrewName('');
      setIsQuickAddOpen(false);
      return;
    }

    const picked = candidateKrus.find((k) => k.id === selectedKruId) || candidateKrus.find((k) => !activeSessionIds.has(k.id)) || candidateKrus[0];
    if (!picked) return;
    onQuickAddCrewSession({
      kru: picked,
      productName: selectedProductName || allProducts[0]?.nama || 'Nasi 4 Cup',
      autoStart: autoStartTimer,
    });
    setSelectedKruId('');
    setIsQuickAddOpen(false);
  };

  return (
    <section className="rounded-2xl bg-white border border-slate-200/95 shadow-2xs overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/75 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-red-50 border border-red-200/80 text-[#96171B] flex items-center justify-center shrink-0">
            <Timer size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-bold font-['Outfit'] text-slate-900">
                Papan Multi-Timer Dapur Real-Time
              </h3>
              <span className="text-[11px] font-mono font-bold tabular-nums text-slate-600 bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                {runningCount} berjalan · {sessions.length} kru aktif
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Pantau banyak kru &amp; produk serentak. Tap <strong>Selesai &amp; Nilai</strong> pada kartu kru mana saja untuk langsung mengisi detail SOP.
            </p>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {sessions.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onToggleAllTimers('start_all')}
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                title="Jalankan semua stopwatch serentak"
              >
                <Play size={12} className="fill-current" />
                <span>Mulai Semua</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleAllTimers('pause_all')}
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                title="Jeda semua stopwatch yang berjalan"
              >
                <Pause size={12} />
                <span>Jeda Semua</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenBatchMultiPicker}
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Users size={13} className="text-slate-500" />
            <span className="hidden sm:inline">Pilih Multi-Kru</span>
            <span className="sm:hidden">Multi-Kru</span>
          </button>

          <button
            type="button"
            onClick={() => setIsQuickAddOpen((v) => !v)}
            className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              isQuickAddOpen
                ? 'bg-slate-900 text-white'
                : 'bg-[#96171B] hover:bg-[#7A1216] text-white'
            }`}
          >
            {isQuickAddOpen ? <X size={13} /> : <Plus size={13} />}
            <span>Tambah Kru Cepat</span>
          </button>
        </div>
      </div>

      {/* Inline Non-Interruptive Quick Add Crew Bar */}
      {isQuickAddOpen && (
        <div className="px-4 py-3.5 bg-[#FAF8F5] border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <UserPlus size={14} className="text-[#96171B]" />
              <span>Tambah Kru ke Papan Timer (Timer Lain Tetap Berjalan)</span>
            </div>
            <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setQuickAddMode('list')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  quickAddMode === 'list' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Dari Daftar Batch
              </button>
              <button
                type="button"
                onClick={() => setQuickAddMode('manual')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  quickAddMode === 'manual' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Ketik Nama Baru
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-4 space-y-1">
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                {quickAddMode === 'list' ? 'Pilih Kru' : 'Nama Lengkap Kru'}
              </label>
              {quickAddMode === 'list' ? (
                <HaraSelect
                  value={selectedKruId}
                  onChange={setSelectedKruId}
                  options={crewOptions}
                  placeholder="Pilih peserta dari batch..."
                  searchable
                  searchPlaceholder="Cari nama kru atau outlet..."
                  compact
                />
              ) : (
                <input
                  type="text"
                  value={manualCrewName}
                  onChange={(e) => setManualCrewName(e.target.value)}
                  placeholder="Ketik nama kru baru..."
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-base sm:text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#96171B]"
                />
              )}
            </div>

            <div className="sm:col-span-4 space-y-1">
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Produk SOP yang Diuji
              </label>
              <HaraSelect
                value={selectedProductName}
                onChange={setSelectedProductName}
                options={productOptions}
                placeholder="Pilih produk SOP..."
                searchable
                searchPlaceholder="Cari produk SOP..."
                compact
              />
            </div>

            <div className="sm:col-span-4 flex flex-wrap sm:flex-nowrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-2.5 min-h-[38px] rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={autoStartTimer}
                  onChange={(e) => setAutoStartTimer(e.target.checked)}
                  className="rounded text-[#96171B] focus:ring-[#96171B]"
                />
                <span>Langsung Mulai</span>
              </label>
              <button
                type="button"
                onClick={handleConfirmQuickAdd}
                className="flex-1 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Check size={14} />
                <span>Masukkan ke Papan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Parallel Multi-Timer Cards Grid */}
      <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {sessions.map((sess, idx) => {
          const isActive = sess.id === activeTabId;
          const displayName = sess.isManualName
            ? sess.manualNameInput.trim() || `Peserta ${idx + 1}`
            : sess.namaKru;
          const targetSec = Math.max(1, getProductTargetSeconds(sess.productNama));
          const elapsed = Math.max(0, sess.timerSeconds || 0);
          const pct = Math.min(100, Math.round((elapsed / targetSec) * 100));
          const isOvertime = elapsed > targetSec;
          const isWarning = !isOvertime && elapsed >= targetSec * 0.85;
          const completedCount = (sess.completedProducts || []).length;

          const clockColor = isOvertime
            ? 'text-rose-700'
            : isWarning
            ? 'text-amber-700'
            : sess.isTimerRunning
            ? 'text-emerald-700'
            : 'text-slate-900';

          const progressColor = isOvertime
            ? 'bg-rose-600'
            : isWarning
            ? 'bg-amber-500'
            : sess.isTimerRunning
            ? 'bg-emerald-600'
            : 'bg-slate-400';

          return (
            <div
              key={sess.id}
              onClick={() => onSelectSession(sess.id)}
              className={`rounded-2xl border p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                isActive
                  ? 'bg-red-50/45 border-[#96171B] ring-2 ring-[#96171B]/12'
                  : sess.isTimerRunning
                  ? 'bg-emerald-50/30 border-emerald-200 hover:border-emerald-300'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              {/* Top Row: Name + Close */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {displayName}
                    </span>
                    {isActive && (
                      <span className="text-[10px] font-bold text-[#96171B] bg-white border border-red-200 px-1.5 py-0.2 rounded-md shrink-0">
                        Aktif
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {getPlacementLabel(displayName)}
                    {completedCount > 0 && ` · ${completedCount} selesai`}
                  </div>
                </div>

                {sessions.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseSession(sess.id);
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                    title="Tutup kartu kru ini"
                    aria-label={`Tutup ${displayName}`}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Active Product + Stopwatch */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700 truncate">
                    <Layers size={11} className="text-[#96171B] shrink-0" />
                    <span className="truncate">{sess.productNama}</span>
                  </span>
                  <span className="text-[10.5px] font-mono text-slate-500 tabular-nums shrink-0">
                    Target {formatClock(targetSec)}
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <div className={`text-2xl font-black font-mono tabular-nums tracking-tight ${clockColor}`}>
                    {formatClock(elapsed)}
                  </div>
                  <div className="text-[10.5px] font-semibold">
                    {isOvertime ? (
                      <span className="inline-flex items-center gap-1 text-rose-700">
                        <AlertTriangle size={11} /> +{formatClock(elapsed - targetSec)}
                      </span>
                    ) : sess.isTimerRunning ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <Flame size={11} /> Berjalan
                      </span>
                    ) : elapsed > 0 ? (
                      <span className="text-slate-500">Jeda</span>
                    ) : (
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <Clock size={10} /> Siap
                      </span>
                    )}
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {/* Independent Action Buttons */}
              <div
                className="grid grid-cols-2 gap-1.5 pt-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() =>
                    onToggleSessionTimer(sess.id, sess.isTimerRunning ? 'pause' : 'start')
                  }
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    sess.isTimerRunning
                      ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {sess.isTimerRunning ? (
                    <>
                      <Pause size={13} />
                      <span>Jeda</span>
                    </>
                  ) : (
                    <>
                      <Play size={13} className="fill-current" />
                      <span>{elapsed > 0 ? 'Lanjut' : 'Mulai'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onFinishAndGradeSession(sess.id)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[#96171B] hover:bg-[#7A1216] text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                  title="Hentikan stopwatch & langsung buka form penilaian detail kru ini"
                >
                  <CheckCircle2 size={13} />
                  <span>Nilai</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
