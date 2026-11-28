import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, ReferenceLine, Cell, PieChart, Pie
} from 'recharts';
import {
  TrendingUp, Store, Layers, CheckCircle2, Search, ArrowUpDown, Filter
} from 'lucide-react';
import {
  Outlet, HasilUjianKruMingguan, PenilaianPraktikOnboardingProduk, PenilaianPraktik
} from '../../types';

export type DashboardDomain = 'semua' | 'onboarding' | 'training' | 'outlet';

export interface OutletUnifiedStat {
  kode: string;
  nama: string;
  shortName: string;
  onboardingAvg: number;
  onboardingCount: number;
  onboardingPassPct: number;
  trainingAvg: number;
  trainingCount: number;
  trainingPassPct: number;
  compositeAvg: number;
  totalSesi: number;
  kelulusanPct: number;
  status: 'Unggul' | 'Lulus' | 'Perlu Pembinaan' | 'Belum Ada Data';
}

interface ModernDashboardChartsProps {
  domain: DashboardDomain;
  outlets: Outlet[];
  outletUnifiedStats: OutletUnifiedStat[];
  examHistory: HasilUjianKruMingguan[];
  practiceHistory: PenilaianPraktikOnboardingProduk[];
  legacyPractice: PenilaianPraktik[];
  selectedOutletCode: string;
  onSelectOutletCode?: (code: string) => void;
}

const COLORS = {
  crimson: '#96171B',
  amber: '#D97706',
  emerald: '#059669',
  blue: '#2563EB',
  slate: '#475569',
  rose: '#E11D48',
  muted: '#CBD5E1',
};

const getScoreBarColor = (score: number, hasData: boolean) => {
  if (!hasData) return '#E2E8F0';
  if (score >= 85) return COLORS.emerald;
  if (score >= 70) return COLORS.amber;
  return COLORS.rose;
};

export const ModernDashboardCharts: React.FC<ModernDashboardChartsProps> = ({
  domain,
  outletUnifiedStats,
  examHistory,
  practiceHistory,
  legacyPractice,
  onSelectOutletCode,
}) => {
  const [outletSearch, setOutletSearch] = useState('');
  const [outletSort, setOutletSort] = useState<'score_desc' | 'score_asc' | 'sessions_desc' | 'name_asc'>('score_desc');
  const [outletDataFilter, setOutletDataFilter] = useState<'ALL' | 'EVALUATED' | 'UNASSESSED' | 'REMEDIAL'>('ALL');
  const [outletMetric, setOutletMetric] = useState<'composite' | 'onboarding' | 'training'>('composite');

  const [productSearch, setProductSearch] = useState('');

  // Filtered & sorted outlets for full-outlet visualization (NEVER truncated!)
  const visibleOutlets = useMemo(() => {
    const q = outletSearch.trim().toLowerCase();
    const list = outletUnifiedStats.filter((o) => {
      if (outletDataFilter === 'EVALUATED' && o.totalSesi === 0) return false;
      if (outletDataFilter === 'UNASSESSED' && o.totalSesi > 0) return false;
      if (outletDataFilter === 'REMEDIAL' && !(o.totalSesi > 0 && o.compositeAvg < 70)) return false;
      if (q && !o.nama.toLowerCase().includes(q) && !o.kode.toLowerCase().includes(q)) return false;
      return true;
    });

    const getMetricVal = (o: OutletUnifiedStat) =>
      outletMetric === 'onboarding'
        ? o.onboardingAvg
        : outletMetric === 'training'
        ? o.trainingAvg
        : o.compositeAvg;

    return [...list].sort((a, b) => {
      if (outletSort === 'score_desc') {
        const diff = getMetricVal(b) - getMetricVal(a);
        return diff !== 0 ? diff : b.totalSesi - a.totalSesi;
      }
      if (outletSort === 'score_asc') {
        if (a.totalSesi === 0 && b.totalSesi > 0) return 1;
        if (b.totalSesi === 0 && a.totalSesi > 0) return -1;
        return getMetricVal(a) - getMetricVal(b);
      }
      if (outletSort === 'sessions_desc') return b.totalSesi - a.totalSesi;
      return a.nama.localeCompare(b.nama, 'id');
    });
  }, [outletUnifiedStats, outletSearch, outletSort, outletDataFilter, outletMetric]);

  const outletChartData = useMemo(() => {
    return visibleOutlets.map((o) => {
      const val =
        outletMetric === 'onboarding'
          ? o.onboardingAvg
          : outletMetric === 'training'
          ? o.trainingAvg
          : o.compositeAvg;
      const count =
        outletMetric === 'onboarding'
          ? o.onboardingCount
          : outletMetric === 'training'
          ? o.trainingCount
          : o.totalSesi;
      return {
        ...o,
        label: o.shortName.length > 22 ? `${o.shortName.slice(0, 21)}…` : o.shortName,
        activeScore: val,
        activeCount: count,
      };
    });
  }, [visibleOutlets, outletMetric]);

  // Dynamic chart height so 10, 50, or 150 outlets are ALL readable with zero truncation!
  const outletChartHeight = Math.max(260, outletChartData.length * 32 + 36);

  // 2. Trend over time — explicitly separated between Onboarding (Praktik SOP) and Training (Ujian Kru)
  const trendData = useMemo(() => {
    const byDate: Record<
      string,
      { onbSum: number; onbCount: number; trnSum: number; trnCount: number }
    > = {};

    const ensure = (d: string) => {
      if (!byDate[d]) byDate[d] = { onbSum: 0, onbCount: 0, trnSum: 0, trnCount: 0 };
      return byDate[d];
    };

    practiceHistory.forEach((p) => {
      const d = (p.tanggal || '').slice(0, 10);
      if (!d) return;
      const bucket = ensure(d);
      bucket.onbSum += Number(p.skor_akhir || 0);
      bucket.onbCount += 1;
    });

    legacyPractice.forEach((p) => {
      const d = (p.tanggal || '').slice(0, 10);
      if (!d) return;
      const bucket = ensure(d);
      bucket.onbSum += Number(p.skor_akhir || 0);
      bucket.onbCount += 1;
    });

    examHistory.forEach((e) => {
      const d = (e.tanggal || '').slice(0, 10);
      if (!d) return;
      const bucket = ensure(d);
      bucket.trnSum += Number(e.skor_akhir_komposit || 0);
      bucket.trnCount += 1;
    });

    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateStr, v]) => {
        const dt = new Date(`${dateStr}T00:00:00`);
        const label = isNaN(dt.getTime())
          ? dateStr
          : dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
        return {
          date: dateStr,
          label,
          onboarding: v.onbCount > 0 ? Math.round(v.onbSum / v.onbCount) : null,
          training: v.trnCount > 0 ? Math.round(v.trnSum / v.trnCount) : null,
          onbCount: v.onbCount,
          trnCount: v.trnCount,
        };
      });
  }, [practiceHistory, legacyPractice, examHistory]);

  // 3. Onboarding: ALL SOP Products Performance (ZERO truncation)
  const productStats = useMemo(() => {
    const map: Record<
      string,
      {
        sum: number;
        count: number;
        prosedurSum: number;
        waktuSum: number;
        knowledgeSum: number;
        pass: number;
      }
    > = {};

    practiceHistory.forEach((p) => {
      const name = p.produk_nama || 'Produk SOP';
      if (!map[name]) {
        map[name] = { sum: 0, count: 0, prosedurSum: 0, waktuSum: 0, knowledgeSum: 0, pass: 0 };
      }
      const m = map[name];
      const sc = Number(p.skor_akhir || 0);
      m.sum += sc;
      m.count += 1;
      m.prosedurSum += Number(p.skor_prosedur ?? p.skor_langkah_sop ?? sc);
      m.waktuSum += Number(p.skor_waktu ?? sc);
      m.knowledgeSum += Number(p.skor_knowledge ?? sc);
      if (sc >= 70 && !p.gagal_titik_kritis) m.pass += 1;
    });

    const q = productSearch.trim().toLowerCase();
    return Object.entries(map)
      .filter(([name]) => !q || name.toLowerCase().includes(q))
      .map(([name, m]) => ({
        name,
        shortName: name.length > 26 ? `${name.slice(0, 25)}…` : name,
        avg: Math.round(m.sum / m.count),
        prosedur: Math.round(m.prosedurSum / m.count),
        waktu: Math.round(m.waktuSum / m.count),
        knowledge: Math.round(m.knowledgeSum / m.count),
        passPct: Math.round((m.pass / m.count) * 100),
        sesi: m.count,
      }))
      .sort((a, b) => a.avg - b.avg); // Lowest first so bottlenecks stand out immediately
  }, [practiceHistory, productSearch]);

  const productChartHeight = Math.max(240, productStats.length * 32 + 32);

  // 4. Onboarding 50/30/20 Pillar Averages + Grade Distribution
  const onboardingBreakdown = useMemo(() => {
    const total = practiceHistory.length;
    if (total === 0) {
      return {
        pillars: [
          { name: 'Prosedur SOP (50%)', skor: 0, color: COLORS.crimson },
          { name: 'Ketepatan Waktu (30%)', skor: 0, color: COLORS.amber },
          { name: 'Knowledge SOP (20%)', skor: 0, color: COLORS.blue },
        ],
        grades: [],
      };
    }

    const avgP = Math.round(
      practiceHistory.reduce((a, p) => a + Number(p.skor_prosedur ?? p.skor_langkah_sop ?? p.skor_akhir ?? 0), 0) / total
    );
    const avgW = Math.round(
      practiceHistory.reduce((a, p) => a + Number(p.skor_waktu ?? p.skor_akhir ?? 0), 0) / total
    );
    const avgK = Math.round(
      practiceHistory.reduce((a, p) => a + Number(p.skor_knowledge ?? p.skor_akhir ?? 0), 0) / total
    );

    const gradeA = practiceHistory.filter((p) => Number(p.skor_akhir || 0) >= 85 && !p.gagal_titik_kritis).length;
    const gradeB = practiceHistory.filter(
      (p) => Number(p.skor_akhir || 0) >= 70 && Number(p.skor_akhir || 0) < 85 && !p.gagal_titik_kritis
    ).length;
    const remedial = total - gradeA - gradeB;

    return {
      pillars: [
        { name: 'Prosedur SOP (50%)', skor: avgP, color: COLORS.crimson },
        { name: 'Waktu Stopwatch (30%)', skor: avgW, color: COLORS.amber },
        { name: 'Knowledge SOP (20%)', skor: avgK, color: COLORS.blue },
      ],
      grades: [
        { name: 'Mahir (≥85)', value: gradeA, color: COLORS.emerald },
        { name: 'Lulus (70–84)', value: gradeB, color: COLORS.amber },
        { name: 'Remedial (<70/Kritis)', value: remedial, color: COLORS.rose },
      ].filter((g) => g.value > 0),
    };
  }, [practiceHistory]);

  // 5. Training: Exam Performance by Division
  const divisionStats = useMemo(() => {
    const divisions = ['Kitchen', 'Geprek', 'Kasir', 'Helper'];
    return divisions.map((div) => {
      const items = examHistory.filter((e) => e.divisi === div);
      const count = items.length;
      const avg = count > 0
        ? Math.round(items.reduce((a, e) => a + Number(e.skor_akhir_komposit || 0), 0) / count)
        : 0;
      const pass = items.filter((e) => Number(e.skor_akhir_komposit || 0) >= 70).length;
      return {
        divisi: div,
        avg,
        sesi: count,
        passPct: count > 0 ? Math.round((pass / count) * 100) : 0,
      };
    });
  }, [examHistory]);

  const showAllOutletsChart = domain === 'semua' || domain === 'outlet';
  const showTrendChart = domain === 'semua' || domain === 'onboarding' || domain === 'training';
  const showOnboardingCharts = domain === 'onboarding';
  const showTrainingCharts = domain === 'training';

  return (
    <div className="space-y-5">
      {/* =====================================================================
          1. VISUALISASI SELURUH OUTLET (SCALABLE UNTUK 100+ CABANG, ZERO CAP!)
          ===================================================================== */}
      {showAllOutletsChart && (
        <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Store size={16} className="text-[#96171B]" />
                <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                  Visualisasi Performa Seluruh Outlet ({outletChartData.length} dari {outletUnifiedStats.length} Cabang)
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Menampilkan seluruh outlet tanpa pemotongan. Gulir vertikal pada grafik untuk menelusuri seluruh cabang dan klik batang outlet untuk memfilter.
              </p>
            </div>

            {/* Analyst Controls */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {/* Metric Switch */}
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                {[
                  { id: 'composite' as const, label: 'Gabungan' },
                  { id: 'onboarding' as const, label: 'Onboarding' },
                  { id: 'training' as const, label: 'Training' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setOutletMetric(m.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      outletMetric === m.id
                        ? 'bg-white text-[#96171B] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Filter Status */}
              <div className="relative flex items-center">
                <Filter size={12} className="absolute left-2.5 text-slate-400 pointer-events-none" />
                <select
                  value={outletDataFilter}
                  onChange={(e) => setOutletDataFilter(e.target.value as any)}
                  className="pl-7 pr-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none focus:border-[#96171B]"
                >
                  <option value="ALL">Semua Outlet ({outletUnifiedStats.length})</option>
                  <option value="EVALUATED">Sudah Ada Data</option>
                  <option value="UNASSESSED">Belum Ada Data</option>
                  <option value="REMEDIAL">Di Bawah KKM (&lt;70)</option>
                </select>
              </div>

              {/* Sort */}
              <div className="relative flex items-center">
                <ArrowUpDown size={12} className="absolute left-2.5 text-slate-400 pointer-events-none" />
                <select
                  value={outletSort}
                  onChange={(e) => setOutletSort(e.target.value as any)}
                  className="pl-7 pr-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none focus:border-[#96171B]"
                >
                  <option value="score_desc">Skor Tertinggi</option>
                  <option value="score_asc">Skor Terendah</option>
                  <option value="sessions_desc">Sesi Terbanyak</option>
                  <option value="name_asc">Nama A–Z</option>
                </select>
              </div>

              {/* Search Outlet */}
              <div className="relative">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={outletSearch}
                  onChange={(e) => setOutletSearch(e.target.value)}
                  placeholder="Cari outlet..."
                  className="pl-7 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-[#96171B] outline-none w-36 sm:w-44"
                />
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" /> Unggul (≥85)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-600" /> Lulus KKM (70–84)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-600" /> Perlu Pembinaan (&lt;70)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-200" /> Belum Ada Evaluasi (0)
            </span>
            <span className="ml-auto text-slate-400 font-mono">Garis putus-putus = KKM 70</span>
          </div>

          {outletChartData.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              Tidak ada outlet yang cocok dengan filter pencarian saat ini.
            </div>
          ) : (
            <div className="max-h-[460px] overflow-y-auto pr-2 rounded-xl border border-slate-100 bg-slate-50/40 p-2">
              <div style={{ height: outletChartHeight, minWidth: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={outletChartData}
                    layout="vertical"
                    margin={{ top: 8, right: 32, left: 8, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={{ stroke: '#E2E8F0' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={155}
                      tick={{ fontSize: 11, fill: '#1E293B', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(150, 23, 27, 0.05)' }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0].payload as OutletUnifiedStat & { activeScore: number; activeCount: number };
                        return (
                          <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs space-y-1.5 min-w-[210px]">
                            <div className="font-bold text-slate-900">{row.nama}</div>
                            <div className="text-[10px] font-mono text-slate-400">{row.kode}</div>
                            <div className="pt-1 border-t border-slate-100 space-y-1">
                              <div className="flex justify-between">
                                <span className="text-slate-500">Onboarding (SOP):</span>
                                <span className="font-bold text-slate-900 tabular-nums">
                                  {row.onboardingCount > 0 ? `${row.onboardingAvg}/100 (${row.onboardingCount}x)` : 'Belum ada'}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-500">Training (Ujian):</span>
                                <span className="font-bold text-slate-900 tabular-nums">
                                  {row.trainingCount > 0 ? `${row.trainingAvg}/100 (${row.trainingCount}x)` : 'Belum ada'}
                                </span>
                              </div>
                              <div className="flex justify-between pt-1 border-t border-slate-100">
                                <span className="text-slate-600 font-semibold">Skor Gabungan:</span>
                                <span className="font-black text-[#96171B] tabular-nums">{row.compositeAvg}/100</span>
                              </div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine
                      x={70}
                      stroke={COLORS.crimson}
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                    />
                    <Bar
                      dataKey="activeScore"
                      radius={[0, 6, 6, 0]}
                      barSize={18}
                      onClick={(data: any) => {
                        if (data?.kode && onSelectOutletCode) {
                          onSelectOutletCode(data.kode);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      {outletChartData.map((entry) => (
                        <Cell
                          key={entry.kode}
                          fill={getScoreBarColor(entry.activeScore, entry.activeCount > 0)}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          2. TREN WAKTU TERPISAH: ONBOARDING vs TRAINING
          ===================================================================== */}
      {showTrendChart && (
        <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp size={16} className="text-[#96171B]" />
                <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                  {domain === 'onboarding'
                    ? 'Tren Skor Praktik Onboarding per Tanggal'
                    : domain === 'training'
                    ? 'Tren Skor Ujian Training Kru per Tanggal'
                    : 'Tren Harian Terpisah: Onboarding (Praktik SOP) vs Training (Ujian Kru)'}
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Memantau perkembangan rata-rata skor harian terhadap ambang KKM 70.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              {(domain === 'semua' || domain === 'onboarding') && (
                <span className="inline-flex items-center gap-1.5 text-[#96171B]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#96171B]" /> Onboarding SOP
                </span>
              )}
              {(domain === 'semua' || domain === 'training') && (
                <span className="inline-flex items-center gap-1.5 text-blue-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Training Ujian Kru
                </span>
              )}
            </div>
          </div>

          {trendData.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Belum ada data tanggal evaluasi untuk ditampilkan pada grafik tren.
            </div>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="onbGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS.crimson} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={COLORS.crimson} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="trnGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS.blue} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={COLORS.blue} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: '#E2E8F0',
                      fontSize: 12,
                    }}
                  />
                  <ReferenceLine y={70} stroke={COLORS.amber} strokeDasharray="4 4" />
                  {(domain === 'semua' || domain === 'onboarding') && (
                    <Area
                      type="monotone"
                      dataKey="onboarding"
                      name="Onboarding (Praktik SOP)"
                      stroke={COLORS.crimson}
                      strokeWidth={2.4}
                      fill="url(#onbGrad)"
                      connectNulls
                    />
                  )}
                  {(domain === 'semua' || domain === 'training') && (
                    <Area
                      type="monotone"
                      dataKey="training"
                      name="Training (Ujian Kru)"
                      stroke={COLORS.blue}
                      strokeWidth={2.4}
                      fill="url(#trnGrad)"
                      connectNulls
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          3. KHUSUS DOMAIN ONBOARDING: PILAR 50/30/20 + SELURUH PRODUK SOP
          ===================================================================== */}
      {showOnboardingCharts && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Pilar 50/30/20 + Grade Distribution */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <CheckCircle2 size={16} className="text-[#96171B]" />
              <h3 className="font-['Outfit'] font-bold text-sm text-slate-900">
                Komposisi Pilar 50/30/20 &amp; Distribusi Grade
              </h3>
            </div>

            <div className="space-y-3">
              {onboardingBreakdown.pillars.map((p) => (
                <div key={p.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700">{p.name}</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">{p.skor}/100</span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, p.skor)}%`, backgroundColor: p.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {onboardingBreakdown.grades.length > 0 && (
              <div className="pt-3 border-t border-slate-100 flex items-center gap-4">
                <div className="w-32 h-32 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={onboardingBreakdown.grades}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={30}
                        outerRadius={54}
                        paddingAngle={3}
                      >
                        {onboardingBreakdown.grades.map((g) => (
                          <Cell key={g.name} fill={g.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 text-xs flex-1">
                  {onboardingBreakdown.grades.map((g) => (
                    <div key={g.name} className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                        {g.name}
                      </span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">{g.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* All SOP Products Performance (Scrollable, zero cap) */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <Layers size={16} className="text-[#96171B]" />
                  <h3 className="font-['Outfit'] font-bold text-sm text-slate-900">
                    Rata-Rata Skor Seluruh Produk SOP ({productStats.length} Produk)
                  </h3>
                </div>
                <p className="text-[11px] text-slate-500">Diurutkan dari skor terendah agar produk rawan remedial terlihat lebih dulu.</p>
              </div>
              <div className="relative">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Cari produk SOP..."
                  className="pl-7 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none focus:bg-white focus:border-[#96171B] w-44"
                />
              </div>
            </div>

            {productStats.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Belum ada riwayat praktik produk untuk filter ini.
              </div>
            ) : (
              <div className="max-h-[360px] overflow-y-auto pr-2">
                <div style={{ height: productChartHeight }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productStats} layout="vertical" margin={{ top: 4, right: 24, left: 6, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis
                        type="category"
                        dataKey="shortName"
                        width={165}
                        tick={{ fontSize: 11, fill: '#1E293B', fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value: any) => [`${value}/100`, 'Skor Rata-rata']}
                        contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }}
                      />
                      <ReferenceLine x={70} stroke={COLORS.crimson} strokeDasharray="4 4" />
                      <Bar dataKey="avg" radius={[0, 6, 6, 0]} barSize={16}>
                        {productStats.map((entry) => (
                          <Cell key={entry.name} fill={getScoreBarColor(entry.avg, true)} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          4. KHUSUS DOMAIN TRAINING: PERFORMA 4 DIVISI UJIAN KRU
          ===================================================================== */}
      {showTrainingCharts && (
        <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Layers size={16} className="text-blue-600" />
            <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
              Performa Ujian Kompetensi Kru per Divisi
            </h3>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={divisionStats} margin={{ top: 10, right: 20, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="divisi" tick={{ fontSize: 12, fill: '#1E293B', fontWeight: 600 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }} />
                <ReferenceLine y={70} stroke={COLORS.crimson} strokeDasharray="4 4" />
                <Bar dataKey="avg" name="Rata-rata Skor" radius={[8, 8, 0, 0]} barSize={44}>
                  {divisionStats.map((d) => (
                    <Cell key={d.divisi} fill={getScoreBarColor(d.avg, d.sesi > 0)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
};
