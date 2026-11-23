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
  ReferenceLine,
  Cell,
} from 'recharts';
import { Store, UtensilsCrossed, Clock, Layers } from 'lucide-react';
import { PenilaianPraktikOnboardingProduk } from '../../types';
import { resolveRealOutletName } from '../../lib/googleSheetSync';

interface PracticeAnalyticsChartsProps {
  assessments: PenilaianPraktikOnboardingProduk[];
}

export const PracticeAnalyticsCharts: React.FC<PracticeAnalyticsChartsProps> = ({
  assessments,
}) => {
  // 1. Grafik Performa per Outlet
  const outletChartData = useMemo(() => {
    const map = new Map<string, { label: string; sum: number; count: number; passed: number }>();
    assessments.forEach((a) => {
      const label = resolveRealOutletName(a.outlet_penempatan || a.nama_outlet || a.kode_outlet || 'Kantor Lempongsari');
      const key = label.toLowerCase();
      const entry = map.get(key) || { label, sum: 0, count: 0, passed: 0 };
      entry.sum += a.skor_akhir ?? 0;
      entry.count += 1;
      if ((a.skor_akhir ?? 0) >= 70 && !a.gagal_titik_kritis) entry.passed += 1;
      map.set(key, entry);
    });

    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map((o) => ({
        name: o.label.replace(/^Hara Chicken\s+/i, '').slice(0, 15),
        fullName: o.label,
        Skor: Math.round(o.sum / o.count),
        Kelulusan: Math.round((o.passed / o.count) * 100),
        sesi: o.count,
      }));
  }, [assessments]);

  // 2. Grafik Performa per Produk (Satuan & Gabungan)
  const productChartData = useMemo(() => {
    const map = new Map<
      string,
      { name: string; sum: number; count: number; actualSecSum: number; targetSecSum: number; timedCount: number }
    >();

    assessments.forEach((a) => {
      const name = (a.produk_nama || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      const entry = map.get(key) || {
        name,
        sum: 0,
        count: 0,
        actualSecSum: 0,
        targetSecSum: 0,
        timedCount: 0,
      };
      entry.sum += a.skor_akhir ?? 0;
      entry.count += 1;
      const act = a.waktu_detik || a.durasi_detik || 0;
      const target = a.target_detik || a.standar_durasi_detik || 0;
      if (act > 0 && target > 0) {
        entry.actualSecSum += act;
        entry.targetSecSum += target;
        entry.timedCount += 1;
      }
      map.set(key, entry);
    });

    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map((p) => ({
        name: p.name.replace(/\(.*\)/, '').trim().slice(0, 18),
        fullName: p.name,
        Skor: Math.round(p.sum / p.count),
        TargetMenit: p.timedCount > 0 ? Number((p.targetSecSum / p.timedCount / 60).toFixed(1)) : 0,
        AktualMenit: p.timedCount > 0 ? Number((p.actualSecSum / p.timedCount / 60).toFixed(1)) : 0,
        sesi: p.count,
        timedCount: p.timedCount,
      }));
  }, [assessments]);

  // 3. Grafik Waktu Target vs Aktual per Produk
  const timeChartData = useMemo(
    () => productChartData.filter((p) => p.timedCount > 0).slice(0, 8),
    [productChartData]
  );

  // 4. Grafik Perbandingan Station 1 vs Station 2 (50/30/20)
  const stationChartData = useMemo(() => {
    const groups: Record<'Station 1' | 'Station 2', PenilaianPraktikOnboardingProduk[]> = {
      'Station 1': [],
      'Station 2': [],
    };
    assessments.forEach((a) => {
      const raw = `${a.station || ''} ${a.station_label || ''}`.toLowerCase();
      if (raw.includes('1')) groups['Station 1'].push(a);
      else groups['Station 2'].push(a);
    });

    return (['Station 1', 'Station 2'] as const).map((st) => {
      const list = groups[st];
      const n = list.length;
      return {
        stasiun: st,
        Prosedur: n > 0 ? Math.round(list.reduce((s, r) => s + (r.skor_prosedur ?? r.skor_langkah_sop ?? r.skor_akhir ?? 0), 0) / n) : 0,
        Waktu: n > 0 ? Math.round(list.reduce((s, r) => s + (r.skor_waktu ?? r.skor_kecepatan ?? 0), 0) / n) : 0,
        Knowledge: n > 0 ? Math.round(list.reduce((s, r) => s + (r.skor_knowledge ?? 0), 0) / n) : 0,
        sesi: n,
      };
    });
  }, [assessments]);

  if (assessments.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center space-y-1">
        <p className="text-sm font-bold text-slate-800">Belum ada data praktik untuk ditampilkan dalam grafik</p>
        <p className="text-xs text-slate-500">
          Simpan penilaian praktik di tab Praktik Produk agar grafik per outlet, produk, waktu, dan stasiun muncul otomatis.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Grafik 1: Performa per Outlet */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
          <div>
            <h4 className="font-['Outfit'] font-bold text-sm text-slate-900 flex items-center gap-2">
              <Store size={15} className="text-[#96171B]" />
              <span>Grafik Nilai per Outlet</span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan rata-rata skor praktik &amp; tingkat kelulusan (KKM 70)
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-500">
            {outletChartData.length} outlet
          </span>
        </div>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={outletChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
              <ReferenceLine y={70} stroke="#B91C1C" strokeDasharray="4 4" />
              <Bar dataKey="Skor" name="Rata-rata Skor" fill="#96171B" radius={[4, 4, 0, 0]} maxBarSize={26} />
              <Bar dataKey="Kelulusan" name="% Lulus KKM 70" fill="#0F172A" radius={[4, 4, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grafik 2: Performa per Produk */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
          <div>
            <h4 className="font-['Outfit'] font-bold text-sm text-slate-900 flex items-center gap-2">
              <UtensilsCrossed size={15} className="text-[#96171B]" />
              <span>Grafik Nilai per Produk</span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Rata-rata nilai setiap produk satuan maupun gabungan yang sudah diuji
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-500">
            {productChartData.length} produk
          </span>
        </div>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={productChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
              />
              <ReferenceLine y={70} stroke="#B91C1C" strokeDasharray="4 4" />
              <Bar dataKey="Skor" name="Rata-rata Skor" radius={[4, 4, 0, 0]} maxBarSize={28}>
                {productChartData.map((entry, idx) => (
                  <Cell
                    key={`p-bar-${idx}`}
                    fill={entry.Skor >= 85 ? '#059669' : entry.Skor >= 70 ? '#96171B' : '#DC2626'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grafik 3: Waktu Target vs Aktual per Produk */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
          <div>
            <h4 className="font-['Outfit'] font-bold text-sm text-slate-900 flex items-center gap-2">
              <Clock size={15} className="text-[#96171B]" />
              <span>Grafik Waktu Praktik (Target vs Aktual)</span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan durasi standar SOP dan waktu nyata stopwatch (dalam menit)
            </p>
          </div>
        </div>
        <div className="h-[240px] w-full">
          {timeChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="m" />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Bar dataKey="TargetMenit" name="Target SOP (Menit)" fill="#94A3B8" radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="AktualMenit" name="Aktual Stopwatch (Menit)" fill="#96171B" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
              Belum ada rekaman durasi stopwatch pada filter ini.
            </div>
          )}
        </div>
      </div>

      {/* Grafik 4: Station 1 vs Station 2 (Bobot 50/30/20) */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
          <div>
            <h4 className="font-['Outfit'] font-bold text-sm text-slate-900 flex items-center gap-2">
              <Layers size={15} className="text-[#96171B]" />
              <span>Grafik Station 1 vs Station 2 (50/30/20)</span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan rata-rata Prosedur (50%), Waktu (30%), dan Knowledge (20%)
            </p>
          </div>
        </div>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stationChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="stasiun" tick={{ fontSize: 11, fill: '#475569' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
              <ReferenceLine y={70} stroke="#B91C1C" strokeDasharray="4 4" />
              <Bar dataKey="Prosedur" name="Prosedur (50%)" fill="#96171B" radius={[4, 4, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Waktu" name="Waktu (30%)" fill="#0F172A" radius={[4, 4, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Knowledge" name="Knowledge (20%)" fill="#D97706" radius={[4, 4, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
