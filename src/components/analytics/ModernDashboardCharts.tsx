import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  ReferenceLine,
  Cell,
} from 'recharts';
import { BarChart3, TrendingUp, UtensilsCrossed, PieChart as PieChartIcon } from 'lucide-react';
import {
  HasilUjianKruMingguan,
  Outlet,
  PenilaianPraktikOnboardingProduk,
  TNA,
} from '../../types';
import { resolveRealOutletName } from '../../lib/googleSheetSync';

interface ModernDashboardChartsProps {
  outlets: Outlet[];
  practiceAssessments: PenilaianPraktikOnboardingProduk[];
  examResults: HasilUjianKruMingguan[];
  tnaList: TNA[];
  selectedOutletCode: string;
}

export const ModernDashboardCharts: React.FC<ModernDashboardChartsProps> = ({
  outlets,
  practiceAssessments,
  examResults,
  tnaList,
  selectedOutletCode,
}) => {
  // Chart 1: Performa Kompetensi per Outlet (Agregasi Ujian Kru & Praktik Produk)
  const outletPerformanceData = useMemo(() => {
    const map = new Map<
      string,
      { label: string; prakSum: number; prakCnt: number; examSum: number; examCnt: number }
    >();

    const ensure = (rawOutlet: string) => {
      const label = resolveRealOutletName(rawOutlet || 'Kantor Lempongsari');
      const key = label.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { label, prakSum: 0, prakCnt: 0, examSum: 0, examCnt: 0 });
      }
      return map.get(key)!;
    };

    practiceAssessments.forEach((p) => {
      const entry = ensure(p.outlet_penempatan || p.nama_outlet || p.kode_outlet);
      entry.prakSum += p.skor_akhir ?? 0;
      entry.prakCnt += 1;
    });

    examResults.forEach((ex) => {
      const entry = ensure(ex.kode_outlet);
      entry.examSum += ex.skor_akhir_komposit ?? 0;
      entry.examCnt += 1;
    });

    const rows = Array.from(map.values())
      .filter((r) => r.prakCnt > 0 || r.examCnt > 0)
      .sort((a, b) => (b.prakCnt + b.examCnt) - (a.prakCnt + a.examCnt))
      .slice(0, 9)
      .map((r) => ({
        name: r.label.replace(/^Hara Chicken\s+/i, '').slice(0, 14),
        fullName: r.label,
        Praktik: r.prakCnt > 0 ? Math.round(r.prakSum / r.prakCnt) : 0,
        Ujian: r.examCnt > 0 ? Math.round(r.examSum / r.examCnt) : 0,
        sesi: r.prakCnt + r.examCnt,
      }));

    if (rows.length > 0) return rows;

    return outlets.slice(0, 6).map((o) => ({
      name: o.nama_outlet.replace(/^Hara Chicken\s+/i, '').slice(0, 14),
      fullName: o.nama_outlet,
      Praktik: 0,
      Ujian: 0,
      sesi: 0,
    }));
  }, [outlets, practiceAssessments, examResults]);

  // Chart 2: Tren Skor Kompetensi & Evaluasi Lapangan per Tanggal
  const trendData = useMemo(() => {
    const byDate = new Map<
      string,
      { date: string; prakSum: number; prakCnt: number; examSum: number; examCnt: number }
    >();

    practiceAssessments.forEach((p) => {
      const d = (p.tanggal || p.created_at || '').slice(0, 10);
      if (!d) return;
      const e = byDate.get(d) || { date: d, prakSum: 0, prakCnt: 0, examSum: 0, examCnt: 0 };
      e.prakSum += p.skor_akhir ?? 0;
      e.prakCnt += 1;
      byDate.set(d, e);
    });

    examResults.forEach((ex) => {
      const d = (ex.tanggal || ex.created_at || '').slice(0, 10);
      if (!d) return;
      const e = byDate.get(d) || { date: d, prakSum: 0, prakCnt: 0, examSum: 0, examCnt: 0 };
      e.examSum += ex.skor_akhir_komposit ?? 0;
      e.examCnt += 1;
      byDate.set(d, e);
    });

    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10)
      .map((r) => {
        const dt = new Date(r.date);
        const label = Number.isNaN(dt.getTime())
          ? r.date
          : dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
        return {
          label,
          Praktik: r.prakCnt > 0 ? Math.round(r.prakSum / r.prakCnt) : null,
          Ujian: r.examCnt > 0 ? Math.round(r.examSum / r.examCnt) : null,
        };
      });
  }, [practiceAssessments, examResults]);

  // Chart 3: Rata-Rata Skor per Produk (Praktik SOP)
  const productScoreData = useMemo(() => {
    const map = new Map<string, { name: string; sum: number; count: number; onTime: number }>();
    practiceAssessments.forEach((p) => {
      const rawName = (p.produk_nama || '').trim();
      if (!rawName) return;
      const key = rawName.toLowerCase();
      const entry = map.get(key) || { name: rawName, sum: 0, count: 0, onTime: 0 };
      entry.sum += p.skor_akhir ?? 0;
      entry.count += 1;
      const act = p.waktu_detik || p.durasi_detik || 0;
      const target = p.target_detik || p.standar_durasi_detik || 0;
      if (act > 0 && target > 0 && act <= target) {
        entry.onTime += 1;
      }
      map.set(key, entry);
    });

    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map((item) => ({
        name: item.name.replace(/\(.*\)/, '').trim().slice(0, 18),
        fullName: item.name,
        Skor: Math.round(item.sum / item.count),
        TepatWaktu: Math.round((item.onTime / item.count) * 100),
        sesi: item.count,
      }));
  }, [practiceAssessments]);

  // Chart 4: Ringkasan Distribusi Kelulusan & Komponen 50/30/20
  const breakdownStats = useMemo(() => {
    const total = practiceAssessments.length;
    const mahir = practiceAssessments.filter((p) => p.skor_akhir >= 85 && !p.gagal_titik_kritis).length;
    const lulus = practiceAssessments.filter((p) => p.skor_akhir >= 70 && p.skor_akhir < 85 && !p.gagal_titik_kritis).length;
    const remedial = total - mahir - lulus;

    const avgProsedur = total > 0
      ? Math.round(practiceAssessments.reduce((s, p) => s + (p.skor_prosedur ?? p.skor_langkah_sop ?? p.skor_akhir ?? 0), 0) / total)
      : 0;
    const avgWaktu = total > 0
      ? Math.round(practiceAssessments.reduce((s, p) => s + (p.skor_waktu ?? p.skor_kecepatan ?? 0), 0) / total)
      : 0;
    const avgKnowledge = total > 0
      ? Math.round(practiceAssessments.reduce((s, p) => s + (p.skor_knowledge ?? 0), 0) / total)
      : 0;

    return {
      total,
      mahir,
      lulus,
      remedial,
      mahirPct: total > 0 ? Math.round((mahir / total) * 100) : 0,
      lulusPct: total > 0 ? Math.round((lulus / total) * 100) : 0,
      remedialPct: total > 0 ? Math.round((remedial / total) * 100) : 0,
      components: [
        { label: 'Prosedur Kerja (50%)', nilai: avgProsedur, color: '#96171B' },
        { label: 'Kecepatan Waktu (30%)', nilai: avgWaktu, color: '#0F172A' },
        { label: 'Knowledge SOP (20%)', nilai: avgKnowledge, color: '#D97706' },
      ],
    };
  }, [practiceAssessments]);

  const openTnaCount = useMemo(
    () => tnaList.filter((t) => t.status !== 'Selesai').length,
    [tnaList]
  );

  return (
    <div className="space-y-5">
      {/* Row 1: Komparasi per Outlet + Tren Skor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
                <BarChart3 size={16} className="text-[#96171B] shrink-0" />
                <span>Skor Kompetensi per Outlet</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedOutletCode === 'ALL'
                  ? `Cakupan semua cabang · ${practiceAssessments.length} praktik & ${examResults.length} ujian kru`
                  : `Outlet terpilih: ${resolveRealOutletName(selectedOutletCode)}`}
              </p>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              KKM 70 · {openTnaCount} TNA aktif
            </span>
          </div>

          <div className="mt-4 flex-1 min-h-[250px] w-full">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={outletPerformanceData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 20px -4px rgba(15, 23, 42, 0.1)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <ReferenceLine y={70} stroke="#B91C1C" strokeDasharray="4 4" />
                <Bar dataKey="Praktik" name="Rata-rata Praktik" fill="#96171B" radius={[4, 4, 0, 0]} maxBarSize={26} />
                <Bar dataKey="Ujian" name="Rata-rata Ujian Kru" fill="#0F172A" radius={[4, 4, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
              <TrendingUp size={16} className="text-[#96171B] shrink-0" />
              <span>Tren Nilai per Tanggal</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Perkembangan skor praktik dan ujian mandiri pada sesi terbaru
            </p>
          </div>

          <div className="mt-4 flex-1 min-h-[250px] w-full">
            {trendData.length >= 2 ? (
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashGradPraktik" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#96171B" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#96171B" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="dashGradUjian" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F172A" stopOpacity={0.16} />
                      <stop offset="95%" stopColor="#0F172A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 8px 20px -4px rgba(15, 23, 42, 0.1)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <ReferenceLine y={70} stroke="#94A3B8" strokeDasharray="3 3" />
                  <Area
                    type="monotone"
                    dataKey="Praktik"
                    name="Praktik SOP"
                    stroke="#96171B"
                    strokeWidth={2}
                    fill="url(#dashGradPraktik)"
                    connectNulls
                  />
                  <Area
                    type="monotone"
                    dataKey="Ujian"
                    name="Ujian Kru"
                    stroke="#0F172A"
                    strokeWidth={2}
                    fill="url(#dashGradUjian)"
                    connectNulls
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[240px] rounded-xl border border-dashed border-slate-200 bg-slate-50/70 flex flex-col items-center justify-center text-center px-4">
                <p className="text-sm font-semibold text-slate-700">Menunggu minimal 2 tanggal evaluasi</p>
                <p className="text-xs text-slate-500 mt-1">
                  Grafik tren akan tampil otomatis saat data sesi bertambah.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Performa Produk + Ringkasan Kelulusan & Bobot 50/30/20 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
                <UtensilsCrossed size={16} className="text-[#96171B] shrink-0" />
                <span>Rata-Rata Skor per Produk Praktik</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Menu paling sering diuji berdasarkan nilai akhir dan ketepatan waktu
              </p>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              {productScoreData.length} menu aktif
            </span>
          </div>

          <div className="mt-4 flex-1 min-h-[240px] w-full">
            {productScoreData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={productScoreData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#475569' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 8px 20px -4px rgba(15, 23, 42, 0.1)',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine y={70} stroke="#B91C1C" strokeDasharray="4 4" />
                  <Bar dataKey="Skor" name="Skor Rata-rata" radius={[4, 4, 0, 0]} maxBarSize={30}>
                    {productScoreData.map((entry, idx) => (
                      <Cell
                        key={`prod-${idx}`}
                        fill={entry.Skor >= 85 ? '#059669' : entry.Skor >= 70 ? '#96171B' : '#DC2626'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[230px] rounded-xl border border-dashed border-slate-200 bg-slate-50/70 flex flex-col items-center justify-center text-center px-4">
                <p className="text-sm font-semibold text-slate-700">Belum ada data praktik produk</p>
                <p className="text-xs text-slate-500 mt-1">
                  Mulai penilaian praktik agar grafik performa produk muncul otomatis.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-['Outfit'] font-bold text-base text-slate-900 flex items-center gap-2">
              <PieChartIcon size={16} className="text-[#96171B] shrink-0" />
              <span>Distribusi Kelulusan &amp; Bobot 50/30/20</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ringkasan hasil dari {breakdownStats.total} sesi praktik (KKM 70)
            </p>
          </div>

          {/* Stacked Progress Bar Kelulusan */}
          <div className="space-y-2">
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
              {breakdownStats.mahirPct > 0 && (
                <div
                  className="h-full bg-emerald-600 transition-all"
                  style={{ width: `${breakdownStats.mahirPct}%` }}
                />
              )}
              {breakdownStats.lulusPct > 0 && (
                <div
                  className="h-full bg-amber-500 transition-all"
                  style={{ width: `${breakdownStats.lulusPct}%` }}
                />
              )}
              {breakdownStats.remedialPct > 0 && (
                <div
                  className="h-full bg-rose-600 transition-all"
                  style={{ width: `${breakdownStats.remedialPct}%` }}
                />
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                  <span>Mahir (≥85)</span>
                </div>
                <div className="font-['Outfit'] text-lg font-extrabold text-slate-900 tabular-nums mt-1">
                  {breakdownStats.mahir}
                  <span className="text-[11px] font-medium text-slate-500 ml-1">({breakdownStats.mahirPct}%)</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span>Lulus (70–84)</span>
                </div>
                <div className="font-['Outfit'] text-lg font-extrabold text-slate-900 tabular-nums mt-1">
                  {breakdownStats.lulus}
                  <span className="text-[11px] font-medium text-slate-500 ml-1">({breakdownStats.lulusPct}%)</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                  <span>Remedial (&lt;70)</span>
                </div>
                <div className="font-['Outfit'] text-lg font-extrabold text-slate-900 tabular-nums mt-1">
                  {breakdownStats.remedial}
                  <span className="text-[11px] font-medium text-slate-500 ml-1">({breakdownStats.remedialPct}%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Rata-Rata Komponen 50/30/20 */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Rata-Rata Komponen Penilaian Praktik
            </div>
            {breakdownStats.components.map((comp) => (
              <div key={comp.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{comp.label}</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{comp.nilai} / 100</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, comp.nilai)}%`, backgroundColor: comp.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
