import React from 'react';
import {
  BarChart3, GraduationCap, Target, Store, ArrowUpRight,
  CheckCircle2, Clock, Users
} from 'lucide-react';
import { OnboardingBatch } from '../../types';
import { OutletUnifiedStat } from './ModernDashboardCharts';

interface DataAnalyticsCardProps {
  scopeLabel: string;
  // Training completion metrics
  trainingPassRate: number;
  trainingTotalExams: number;
  trainingAvgScore: number;
  ojtTotal: number;
  ojtCompleted: number;
  tnaTotal: number;
  tnaResolved: number;
  // Onboarding batches metrics
  batches: OnboardingBatch[];
  onboardingAvgScore: number;
  onboardingPassRate: number;
  onboardingTotalSesi: number;
  stopwatchRate: number;
  // Operational performance across ALL outlets
  outletStats: OutletUnifiedStat[];
  onSwitchDomain: (domain: 'onboarding' | 'training' | 'outlet') => void;
}

const CircularGauge: React.FC<{
  value: number;
  color: string;
  trackColor?: string;
  label: string;
}> = ({ value, color, trackColor = '#E2E8F0', label }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative w-[72px] h-[72px] shrink-0 flex items-center justify-center">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 68 68" aria-hidden="true">
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth="6"
        />
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-mono font-black text-sm text-slate-900 tabular-nums">{clamped}%</span>
        <span className="text-[9px] font-semibold text-slate-400 uppercase mt-0.5">{label}</span>
      </div>
    </div>
  );
};

export const DataAnalyticsCard: React.FC<DataAnalyticsCardProps> = ({
  scopeLabel,
  trainingPassRate,
  trainingTotalExams,
  trainingAvgScore,
  ojtTotal,
  ojtCompleted,
  tnaTotal,
  tnaResolved,
  batches,
  onboardingAvgScore,
  onboardingPassRate,
  onboardingTotalSesi,
  stopwatchRate,
  outletStats,
  onSwitchDomain,
}) => {
  // 1. Training completion calculation
  const ojtCompletionPct = ojtTotal > 0 ? Math.round((ojtCompleted / ojtTotal) * 100) : 0;
  const tnaCompletionPct = tnaTotal > 0 ? Math.round((tnaResolved / tnaTotal) * 100) : 100;
  const trainingCompositeCompletion = (() => {
    const parts: number[] = [];
    if (trainingTotalExams > 0) parts.push(trainingPassRate);
    if (ojtTotal > 0) parts.push(ojtCompletionPct);
    if (tnaTotal > 0) parts.push(tnaCompletionPct);
    return parts.length > 0 ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : 0;
  })();

  // 2. Onboarding batches metrics
  const activeBatches = batches.filter((b) => b.status === 'Berjalan');
  const plannedBatches = batches.filter((b) => b.status === 'Direncanakan');
  const completedBatches = batches.filter((b) => b.status === 'Selesai');
  const totalParticipants = batches.reduce((acc, b) => acc + (b.peserta?.length || 0), 0);
  const activeParticipants = activeBatches.reduce((acc, b) => acc + (b.peserta?.length || 0), 0);

  // 3. Operational performance across ALL outlets
  const totalOutlets = outletStats.length;
  const unggulCount = outletStats.filter((o) => o.status === 'Unggul').length;
  const lulusCount = outletStats.filter((o) => o.status === 'Lulus').length;
  const pembinaanCount = outletStats.filter((o) => o.status === 'Perlu Pembinaan').length;
  const belumCount = outletStats.filter((o) => o.status === 'Belum Ada Data').length;
  const evaluatedOutlets = outletStats.filter((o) => o.totalSesi > 0);
  const coveragePct = totalOutlets > 0 ? Math.round((evaluatedOutlets.length / totalOutlets) * 100) : 0;
  const nationalAvg =
    evaluatedOutlets.length > 0
      ? Math.round(evaluatedOutlets.reduce((a, o) => a + o.compositeAvg, 0) / evaluatedOutlets.length)
      : 0;

  const pct = (count: number) => (totalOutlets > 0 ? (count / totalOutlets) * 100 : 0);

  return (
    <section
      aria-label="Ringkasan Data Analytics Terpadu"
      className="w-full rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden"
    >
      {/* Top Card Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#96171B] text-white flex items-center justify-center shrink-0 shadow-2xs">
            <BarChart3 size={17} />
          </div>
          <div className="min-w-0">
            <h2 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900 leading-tight truncate">
              Data Analytics Terpadu
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">
              Konsolidasi Training, Batch Onboarding &amp; Performa Operasional · {scopeLabel}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-600 shrink-0">
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-mono tabular-nums">
            Skor Nasional: <strong className="text-[#96171B]">{nationalAvg}/100</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-mono tabular-nums">
            {totalOutlets} Outlet
          </span>
        </div>
      </div>

      {/* 3-Column Responsive Consolidated Breakdown Grid */}
      <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {/* Column 1: Training Completion Rates */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                <Target size={13} /> Penyelesaian Training
              </span>
              <div className="text-xs text-slate-500 mt-0.5">
                {trainingTotalExams} ujian · {ojtTotal} OJT · {tnaTotal} TNA
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwitchDomain('training')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
              title="Buka Detail Training"
            >
              <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <CircularGauge value={trainingCompositeCompletion} color="#2563EB" label="Tuntas" />
            <div className="flex-1 space-y-2.5 min-w-0 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-600 font-medium truncate">Ujian Kru (Skor {trainingAvgScore})</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{trainingPassRate}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${trainingPassRate}%` }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-600 font-medium truncate">OJT 30 Hari ({ojtCompleted}/{ojtTotal})</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{ojtCompletionPct}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${ojtCompletionPct}%` }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-600 font-medium truncate">TNA Selesai ({tnaResolved}/{tnaTotal})</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{tnaCompletionPct}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: `${tnaCompletionPct}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Column 2: Active Onboarding Batches */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#96171B] uppercase tracking-wider">
                <GraduationCap size={13} /> Batch Onboarding
              </span>
              <div className="text-xs text-slate-500 mt-0.5">
                {batches.length} total batch · {totalParticipants} peserta kru
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwitchDomain('onboarding')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-[#96171B] hover:bg-red-50 transition-colors cursor-pointer"
              title="Buka Detail Onboarding"
            >
              <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <CircularGauge value={onboardingPassRate} color="#96171B" label="KKM 70" />
            <div className="flex-1 grid grid-cols-2 gap-2 min-w-0">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Batch Aktif</div>
                <div className="text-lg font-black font-mono text-[#96171B] leading-tight mt-0.5 tabular-nums">
                  {activeBatches.length}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {activeParticipants} kru berjalan
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Rata-rata SOP</div>
                <div className="text-lg font-black font-mono text-slate-900 leading-tight mt-0.5 tabular-nums">
                  {onboardingAvgScore}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {onboardingTotalSesi}x praktik
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 size={12} className="text-emerald-600" />
              <strong>{completedBatches.length}</strong> Selesai
            </span>
            <span className="inline-flex items-center gap-1">
              <Users size={12} className="text-amber-600" />
              <strong>{plannedBatches.length}</strong> Direncanakan
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock size={12} className="text-[#96171B]" />
              SOS <strong>{stopwatchRate}%</strong>
            </span>
          </div>
        </div>

        {/* Column 3: Operational Performance Across All Outlets */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 flex flex-col justify-between space-y-4 md:col-span-2 xl:col-span-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                <Store size={13} /> Performa Seluruh Outlet
              </span>
              <div className="text-xs text-slate-500 mt-0.5">
                {evaluatedOutlets.length} dari {totalOutlets} cabang terevaluasi ({coveragePct}%)
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwitchDomain('outlet')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
              title="Lihat Seluruh Outlet"
            >
              <ArrowUpRight size={15} />
            </button>
          </div>

          {/* Stacked Operational Tier Distribution Bar */}
          <div className="space-y-2.5">
            <div className="h-3.5 w-full rounded-full bg-slate-200/80 overflow-hidden flex">
              {unggulCount > 0 && (
                <div
                  className="h-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${pct(unggulCount)}%` }}
                  title={`Unggul (≥85): ${unggulCount} outlet`}
                />
              )}
              {lulusCount > 0 && (
                <div
                  className="h-full bg-amber-500 transition-all duration-500"
                  style={{ width: `${pct(lulusCount)}%` }}
                  title={`Lulus (70–84): ${lulusCount} outlet`}
                />
              )}
              {pembinaanCount > 0 && (
                <div
                  className="h-full bg-rose-600 transition-all duration-500"
                  style={{ width: `${pct(pembinaanCount)}%` }}
                  title={`Perlu Pembinaan (<70): ${pembinaanCount} outlet`}
                />
              )}
              {belumCount > 0 && (
                <div
                  className="h-full bg-slate-300 transition-all duration-500"
                  style={{ width: `${pct(belumCount)}%` }}
                  title={`Belum Ada Data: ${belumCount} outlet`}
                />
              )}
            </div>

            {/* 4 Tier Counters */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80">
                <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                  Unggul ≥85
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">{unggulCount}</span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80">
                <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  Lulus 70–84
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">{lulusCount}</span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80">
                <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                  <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                  Pembinaan
                </span>
                <span className="font-mono font-bold text-rose-700 tabular-nums">{pembinaanCount}</span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80">
                <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                  <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                  Belum Dinilai
                </span>
                <span className="font-mono font-bold text-slate-500 tabular-nums">{belumCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
