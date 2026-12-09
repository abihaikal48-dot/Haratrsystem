import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';
import {
  ArrowRight,
  Search,
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ClipboardCheck,
  Mic,
  Store,
} from 'lucide-react';
import { db } from '../../lib/storage';
import {
  Outlet,
  PenilaianPraktikOnboardingProduk,
  UjiLisanV2Record,
  PraktikOJTV2Record,
  AppUser,
} from '../../types';
import { getReadableOutletName, stripHaraPrefix } from '../../lib/outletAutoCode';
import { getRolePermission } from '../../lib/rbac';
import { HaraSelect } from '../ui/HaraSelect';

interface OnboardingVsOjtComparisonTabProps {
  selectedOutletCode?: string;
  currentUser: AppUser;
  onJumpToUjiLisan: (crewName: string, outletCode: string) => void;
  onJumpToPraktikOjt: (crewName: string, outletCode: string) => void;
}

type RetentionStatus = 'Retensi Kuat' | 'Stabil' | 'Perlu Coaching' | 'Menunggu OJT' | 'Hanya OJT';

interface CrewComparisonRow {
  key: string;
  namaKru: string;
  outletCode: string;
  outletName: string;
  batchName: string;
  tcSessions: number;
  tcAvg: number | null;
  lisanPersen: number | null;
  lisanKeputusan: string | null;
  praktikPersen: number | null;
  praktikKeputusan: string | null;
  ojtComposite: number | null;
  delta: number | null;
  status: RetentionStatus;
}

const normalizeOutletKey = (raw: string | undefined, outlets: Outlet[]): string => {
  const clean = (raw || '').trim();
  if (!clean) return 'Kantor Lempongsari';
  const low = clean.toLowerCase();
  const match = outlets.find(
    (o) =>
      o.kode_outlet.toLowerCase() === low ||
      o.nama_outlet.toLowerCase() === low ||
      stripHaraPrefix(o.nama_outlet).toLowerCase() === low
  );
  return match ? match.kode_outlet : clean;
};

export const OnboardingVsOjtComparisonTab: React.FC<OnboardingVsOjtComparisonTabProps> = ({
  selectedOutletCode = 'ALL',
  currentUser,
  onJumpToUjiLisan,
  onJumpToPraktikOjt,
}) => {
  const [tick, setTick] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | RetentionStatus>('ALL');
  const [sortBy, setSortBy] = useState<'delta_asc' | 'delta_desc' | 'tc_desc' | 'name_asc'>('delta_asc');

  const rolePerm = getRolePermission(currentUser?.role);
  const lockedOutlet =
    !rolePerm.canSwitchGlobalOutlet && currentUser?.kode_outlet
      ? currentUser.kode_outlet
      : selectedOutletCode;

  useEffect(() => {
    const unsub = db.subscribe('*', () => setTick((t) => t + 1));
    return unsub;
  }, []);

  const comparison = useMemo(() => {
    void tick;
    const outlets = db.getTable<Outlet>('outlets');
    const tcRecords = db.getTable<PenilaianPraktikOnboardingProduk>('penilaian_praktik_onboarding_produk');
    const lisanRecords = db.getTable<UjiLisanV2Record>('uji_lisan_v2');
    const praktikRecords = db.getTable<PraktikOJTV2Record>('praktik_ojt_v2');

    const matchesScope = (rawOutlet?: string) => {
      if (!lockedOutlet || lockedOutlet === 'ALL') return true;
      const target = normalizeOutletKey(lockedOutlet, outlets).toLowerCase();
      const val = normalizeOutletKey(rawOutlet, outlets).toLowerCase();
      return val === target || (rawOutlet || '').toLowerCase() === lockedOutlet.toLowerCase();
    };

    const crewMap = new Map<
      string,
      {
        namaKru: string;
        outletCode: string;
        batchName: string;
        tcScores: number[];
        latestLisan: UjiLisanV2Record | null;
        latestPraktik: PraktikOJTV2Record | null;
      }
    >();

    tcRecords.forEach((r) => {
      const outletCode = normalizeOutletKey(r.outlet_penempatan || r.nama_outlet || r.kode_outlet, outlets);
      if (!matchesScope(outletCode)) return;
      const nama = (r.nama_kru || '').trim();
      if (!nama) return;
      const key = nama.toLowerCase();
      const existing = crewMap.get(key) || {
        namaKru: nama,
        outletCode,
        batchName: r.nama_batch || r.batch_name || 'Onboarding TC',
        tcScores: [],
        latestLisan: null,
        latestPraktik: null,
      };
      existing.tcScores.push(Number(r.skor_akhir || 0));
      if (!existing.batchName && (r.nama_batch || r.batch_name)) {
        existing.batchName = r.nama_batch || r.batch_name || '';
      }
      crewMap.set(key, existing);
    });

    lisanRecords.forEach((r) => {
      const outletCode = normalizeOutletKey(r.kode_outlet || r.nama_outlet, outlets);
      if (!matchesScope(outletCode)) return;
      const nama = (r.nama_kru || '').trim();
      if (!nama) return;
      const key = nama.toLowerCase();
      const existing = crewMap.get(key) || {
        namaKru: nama,
        outletCode,
        batchName: 'OJT Cabang',
        tcScores: [],
        latestLisan: null,
        latestPraktik: null,
      };
      if (
        !existing.latestLisan ||
        (r.tanggal_uji || r.created_at || '') > (existing.latestLisan.tanggal_uji || existing.latestLisan.created_at || '')
      ) {
        existing.latestLisan = r;
      }
      crewMap.set(key, existing);
    });

    praktikRecords.forEach((r) => {
      const outletCode = normalizeOutletKey(r.kode_outlet || r.nama_outlet, outlets);
      if (!matchesScope(outletCode)) return;
      const nama = (r.nama_kru || '').trim();
      if (!nama) return;
      const key = nama.toLowerCase();
      const existing = crewMap.get(key) || {
        namaKru: nama,
        outletCode,
        batchName: 'OJT Cabang',
        tcScores: [],
        latestLisan: null,
        latestPraktik: null,
      };
      if (
        !existing.latestPraktik ||
        (r.updated_at || r.created_at || '') > (existing.latestPraktik.updated_at || existing.latestPraktik.created_at || '')
      ) {
        existing.latestPraktik = r;
      }
      crewMap.set(key, existing);
    });

    const rows: CrewComparisonRow[] = Array.from(crewMap.entries()).map(([key, item]) => {
      const tcAvg =
        item.tcScores.length > 0
          ? Math.round((item.tcScores.reduce((a, b) => a + b, 0) / item.tcScores.length) * 10) / 10
          : null;
      const lisanPersen = item.latestLisan ? Number(item.latestLisan.nilai_persen || 0) : null;
      const praktikPersen = item.latestPraktik ? Number(item.latestPraktik.capaian_persen || 0) : null;

      let ojtComposite: number | null = null;
      if (lisanPersen !== null && praktikPersen !== null) {
        ojtComposite = Math.round((lisanPersen * 0.4 + praktikPersen * 0.6) * 10) / 10;
      } else if (lisanPersen !== null) {
        ojtComposite = lisanPersen;
      } else if (praktikPersen !== null) {
        ojtComposite = praktikPersen;
      }

      const delta = tcAvg !== null && ojtComposite !== null ? Math.round((ojtComposite - tcAvg) * 10) / 10 : null;

      let status: RetentionStatus = 'Menunggu OJT';
      if (tcAvg === null && ojtComposite !== null) {
        status = 'Hanya OJT';
      } else if (delta !== null) {
        if (delta >= 0 && (ojtComposite ?? 0) >= 75) status = 'Retensi Kuat';
        else if (delta >= -8 && (ojtComposite ?? 0) >= 70) status = 'Stabil';
        else status = 'Perlu Coaching';
      }

      return {
        key,
        namaKru: item.namaKru,
        outletCode: item.outletCode,
        outletName: getReadableOutletName(item.outletCode, outlets),
        batchName: item.batchName,
        tcSessions: item.tcScores.length,
        tcAvg,
        lisanPersen,
        lisanKeputusan: item.latestLisan?.keputusan || null,
        praktikPersen,
        praktikKeputusan: item.latestPraktik?.keputusan || null,
        ojtComposite,
        delta,
        status,
      };
    });

    // Outlet-level grouped chart data
    const outletMap = new Map<
      string,
      { outletName: string; tcSum: number; tcCnt: number; lisanSum: number; lisanCnt: number; praktikSum: number; praktikCnt: number }
    >();
    rows.forEach((r) => {
      const cur = outletMap.get(r.outletCode) || {
        outletName: stripHaraPrefix(r.outletName),
        tcSum: 0,
        tcCnt: 0,
        lisanSum: 0,
        lisanCnt: 0,
        praktikSum: 0,
        praktikCnt: 0,
      };
      if (r.tcAvg !== null) {
        cur.tcSum += r.tcAvg;
        cur.tcCnt += 1;
      }
      if (r.lisanPersen !== null) {
        cur.lisanSum += r.lisanPersen;
        cur.lisanCnt += 1;
      }
      if (r.praktikPersen !== null) {
        cur.praktikSum += r.praktikPersen;
        cur.praktikCnt += 1;
      }
      outletMap.set(r.outletCode, cur);
    });

    const outletChart = Array.from(outletMap.entries())
      .map(([kode, st]) => ({
        kode,
        label: st.outletName.length > 16 ? `${st.outletName.slice(0, 15)}…` : st.outletName,
        fullName: st.outletName,
        tcAvg: st.tcCnt > 0 ? Math.round(st.tcSum / st.tcCnt) : 0,
        lisanAvg: st.lisanCnt > 0 ? Math.round(st.lisanSum / st.lisanCnt) : 0,
        praktikAvg: st.praktikCnt > 0 ? Math.round(st.praktikSum / st.praktikCnt) : 0,
        evaluatedOjt: st.lisanCnt + st.praktikCnt,
      }))
      .sort((a, b) => b.evaluatedOjt - a.evaluatedOjt || b.tcAvg - a.tcAvg)
      .slice(0, 12);

    // KPI summaries
    const withTc = rows.filter((r) => r.tcAvg !== null);
    const withOjt = rows.filter((r) => r.ojtComposite !== null);
    const paired = rows.filter((r) => r.delta !== null);
    const avgTc = withTc.length > 0 ? Math.round((withTc.reduce((a, r) => a + (r.tcAvg || 0), 0) / withTc.length) * 10) / 10 : 0;
    const avgOjt = withOjt.length > 0 ? Math.round((withOjt.reduce((a, r) => a + (r.ojtComposite || 0), 0) / withOjt.length) * 10) / 10 : 0;
    const avgDelta = paired.length > 0 ? Math.round((paired.reduce((a, r) => a + (r.delta || 0), 0) / paired.length) * 10) / 10 : null;
    const waitingOjtCount = rows.filter((r) => r.status === 'Menunggu OJT').length;
    const needCoachingCount = rows.filter((r) => r.status === 'Perlu Coaching').length;

    return {
      rows,
      outletChart,
      kpi: {
        totalCrew: rows.length,
        pairedCount: paired.length,
        avgTc,
        avgOjt,
        avgDelta,
        waitingOjtCount,
        needCoachingCount,
      },
    };
  }, [tick, lockedOutlet]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return comparison.rows
      .filter((r) => {
        if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
        if (q && !r.namaKru.toLowerCase().includes(q) && !r.outletName.toLowerCase().includes(q) && !r.batchName.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'delta_asc') {
          if (a.delta === null && b.delta !== null) return 1;
          if (b.delta === null && a.delta !== null) return -1;
          return (a.delta ?? 0) - (b.delta ?? 0);
        }
        if (sortBy === 'delta_desc') {
          if (a.delta === null && b.delta !== null) return 1;
          if (b.delta === null && a.delta !== null) return -1;
          return (b.delta ?? 0) - (a.delta ?? 0);
        }
        if (sortBy === 'tc_desc') return (b.tcAvg ?? -1) - (a.tcAvg ?? -1);
        return a.namaKru.localeCompare(b.namaKru, 'id');
      });
  }, [comparison.rows, search, statusFilter, sortBy]);

  return (
    <div className="space-y-5">
      {/* KPI Strip: TC Onboarding vs OJT Retention */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Rata-rata Praktik TC</div>
          <div className="text-2xl sm:text-3xl font-black font-mono text-[#96171B] tabular-nums mt-1">
            {comparison.kpi.avgTc}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Skor hasil onboarding di Training Center</div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Rata-rata OJT Cabang (v2)</div>
          <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-700 tabular-nums mt-1">
            {comparison.kpi.avgOjt}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Gabungan Uji Lisan (40%) + Praktik 97 Item (60%)</div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Delta Retensi (OJT − TC)</div>
          <div
            className={`text-2xl sm:text-3xl font-black font-mono tabular-nums mt-1 ${
              comparison.kpi.avgDelta === null
                ? 'text-slate-400'
                : comparison.kpi.avgDelta >= 0
                ? 'text-emerald-700'
                : comparison.kpi.avgDelta >= -8
                ? 'text-amber-700'
                : 'text-rose-700'
            }`}
          >
            {comparison.kpi.avgDelta === null
              ? '—'
              : `${comparison.kpi.avgDelta > 0 ? '+' : ''}${comparison.kpi.avgDelta}`}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Dari {comparison.kpi.pairedCount} kru terbandingkan langsung
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Tindak Lanjut Evaluasi</div>
          <div className="text-2xl sm:text-3xl font-black font-mono text-amber-700 tabular-nums mt-1">
            {comparison.kpi.waitingOjtCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Menunggu OJT v2 · <strong className="text-rose-700">{comparison.kpi.needCoachingCount}</strong> perlu coaching
          </div>
        </div>
      </div>

      {/* Grouped Comparison Chart per Outlet */}
      <section className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Store size={16} className="text-[#96171B]" />
            <div>
              <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                Grafik Komparasi Skor Onboarding (TC) vs OJT Cabang per Outlet
              </h3>
              <p className="text-xs text-slate-500">
                Membandingkan efektivitas transfer ilmu dari kelas Onboarding TC ke performa aktual di outlet penempatan.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-slate-400">KKM 70 · Target OJT 75%</span>
        </div>

        {comparison.outletChart.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            Belum ada data praktik onboarding maupun OJT v2 pada cakupan outlet ini.
          </div>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparison.outletChart} margin={{ top: 10, right: 16, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <ReferenceLine y={75} stroke="#96171B" strokeDasharray="4 4" />
                <Bar dataKey="tcAvg" name="Praktik Onboarding (TC)" fill="#96171B" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="lisanAvg" name="Uji Lisan SOP v2 (%)" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="praktikAvg" name="Praktik OJT 97 Item (%)" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Crew-Level Comparison Matrix */}
      <section className="rounded-2xl bg-white border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
              Matriks Retensi Onboarding → OJT per Kru ({filteredRows.length} Kru)
            </h3>
            <p className="text-xs text-slate-500">
              Lacak penurunan atau peningkatan performa setiap kru pasca penempatan. Klik tombol aksi untuk langsung mengisi Uji Lisan atau Praktik 97 Item.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kru / outlet / batch..."
                className="pl-8 pr-3 py-1.5 min-h-[38px] rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs outline-none focus:bg-white focus:border-[#96171B] w-48"
              />
            </div>

            <HaraSelect
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as any)}
              options={[
                { value: 'ALL', label: 'Semua Status Retensi' },
                { value: 'Perlu Coaching', label: 'Perlu Coaching' },
                { value: 'Menunggu OJT', label: 'Menunggu Evaluasi OJT' },
                { value: 'Retensi Kuat', label: 'Retensi Kuat' },
                { value: 'Stabil', label: 'Stabil' },
                { value: 'Hanya OJT', label: 'Hanya Data OJT' },
              ]}
              compact
              className="w-[185px]"
            />

            <HaraSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as any)}
              options={[
                { value: 'delta_asc', label: 'Urut: Penurunan Terbesar' },
                { value: 'delta_desc', label: 'Urut: Peningkatan Tertinggi' },
                { value: 'tc_desc', label: 'Urut: Skor TC Tertinggi' },
                { value: 'name_asc', label: 'Urut: Nama A–Z' },
              ]}
              compact
              className="w-[185px]"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-100 max-h-[520px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10.5px] font-bold sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Nama Kru &amp; Outlet</th>
                <th className="py-2.5 px-3 text-center">Skor TC</th>
                <th className="py-2.5 px-3 text-center">Uji Lisan v2</th>
                <th className="py-2.5 px-3 text-center">Praktik 97 Item</th>
                <th className="py-2.5 px-3 text-center">Delta (OJT−TC)</th>
                <th className="py-2.5 px-3 text-center">Status Transfer</th>
                <th className="py-2.5 px-3 text-right">Aksi Cepat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Tidak ada kru yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => (
                  <tr key={r.key} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{r.namaKru}</div>
                      <div className="text-[11px] text-slate-500">
                        {r.outletName} · <span className="text-slate-400">{r.batchName}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                      {r.tcAvg !== null ? (
                        <div>
                          <span className="font-bold text-slate-900">{r.tcAvg}</span>
                          <div className="text-[10px] text-slate-400">{r.tcSessions} sesi</div>
                        </div>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                      {r.lisanPersen !== null ? (
                        <div>
                          <span className={`font-bold ${r.lisanPersen >= 75 ? 'text-blue-700' : 'text-rose-700'}`}>
                            {r.lisanPersen}%
                          </span>
                          <div className="text-[10px] text-slate-400">{r.lisanKeputusan}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Belum uji</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                      {r.praktikPersen !== null ? (
                        <div>
                          <span className={`font-bold ${r.praktikPersen >= 80 ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {r.praktikPersen}%
                          </span>
                          <div className="text-[10px] text-slate-400">{r.praktikKeputusan}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Belum dinilai</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-black tabular-nums">
                      {r.delta !== null ? (
                        <span
                          className={`inline-flex items-center gap-0.5 ${
                            r.delta > 0 ? 'text-emerald-700' : r.delta < -8 ? 'text-rose-700' : 'text-amber-700'
                          }`}
                        >
                          {r.delta > 0 ? (
                            <TrendingUp size={12} />
                          ) : r.delta < 0 ? (
                            <TrendingDown size={12} />
                          ) : (
                            <Minus size={12} />
                          )}
                          {r.delta > 0 ? `+${r.delta}` : r.delta}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold border ${
                          r.status === 'Retensi Kuat'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : r.status === 'Stabil'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : r.status === 'Perlu Coaching'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {r.status === 'Retensi Kuat' && <CheckCircle2 size={11} />}
                        {r.status === 'Perlu Coaching' && <AlertTriangle size={11} />}
                        {r.status === 'Menunggu OJT' && <Clock size={11} />}
                        <span>{r.status}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onJumpToUjiLisan(r.namaKru, r.outletCode)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          title="Buka Lembar Uji Lisan SOP v2 untuk kru ini"
                        >
                          <Mic size={11} />
                          <span>Lisan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onJumpToPraktikOjt(r.namaKru, r.outletCode)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-[#96171B] text-[#96171B] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          title="Buka Formulir Praktik OJT 97 Item untuk kru ini"
                        >
                          <ClipboardCheck size={11} />
                          <span>Praktik</span>
                          <ArrowRight size={10} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
