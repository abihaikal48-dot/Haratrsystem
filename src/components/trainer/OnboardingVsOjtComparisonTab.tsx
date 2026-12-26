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
  CheckCircle2,
  AlertTriangle,
  ClipboardCheck,
  Mic,
  Store,
  Clock,
  Download,
  UserCheck,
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

type ReadinessStatus = 'Siap Mandiri' | 'Perlu Pendampingan' | 'Menunggu Evaluasi Outlet';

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
  lisanPenilai: string | null;
  praktikPersen: number | null;
  praktikKeputusan: string | null;
  praktikPenilai: string | null;
  praktikVerified: boolean;
  ojtAverage: number | null;
  selisih: number | null;
  readiness: ReadinessStatus;
  missingItemLabel: string;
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
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReadinessStatus>('ALL');
  const [outletFilter, setOutletFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'pending_first' | 'score_asc' | 'score_desc' | 'name_asc'>('pending_first');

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

      let ojtAverage: number | null = null;
      if (lisanPersen !== null && praktikPersen !== null) {
        ojtAverage = Math.round(((lisanPersen + praktikPersen) / 2) * 10) / 10;
      } else if (lisanPersen !== null) {
        ojtAverage = lisanPersen;
      } else if (praktikPersen !== null) {
        ojtAverage = praktikPersen;
      }

      const selisih = tcAvg !== null && ojtAverage !== null ? Math.round((ojtAverage - tcAvg) * 10) / 10 : null;

      let readiness: ReadinessStatus = 'Menunggu Evaluasi Outlet';
      let missingItemLabel = 'Belum Uji Lisan & Praktik Outlet';

      if (lisanPersen === null && praktikPersen !== null) {
        missingItemLabel = 'Belum Uji Lisan';
      } else if (lisanPersen !== null && praktikPersen === null) {
        missingItemLabel = 'Belum Praktik Outlet';
      } else if (lisanPersen !== null && praktikPersen !== null) {
        missingItemLabel = 'Evaluasi Lengkap';
      }

      if (lisanPersen !== null && praktikPersen !== null) {
        if (lisanPersen >= 75 && praktikPersen >= 75) {
          readiness = 'Siap Mandiri';
        } else {
          readiness = 'Perlu Pendampingan';
        }
      } else if (
        (lisanPersen !== null && lisanPersen < 75) ||
        (praktikPersen !== null && praktikPersen < 75) ||
        (tcAvg !== null && tcAvg < 70)
      ) {
        readiness = 'Perlu Pendampingan';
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
        lisanPenilai: item.latestLisan?.penguji || null,
        praktikPersen,
        praktikKeputusan: item.latestPraktik?.keputusan || null,
        praktikPenilai: item.latestPraktik?.penilai_nama || null,
        praktikVerified: Boolean(item.latestPraktik?.verifikasi_status === 'Terverifikasi'),
        ojtAverage,
        selisih,
        readiness,
        missingItemLabel,
      };
    });

    // Outlet-level summary & chart
    const outletMap = new Map<
      string,
      {
        kode: string;
        outletName: string;
        crewCount: number;
        tcSum: number;
        tcCnt: number;
        lisanSum: number;
        lisanCnt: number;
        praktikSum: number;
        praktikCnt: number;
        readyCount: number;
        pendingCount: number;
      }
    >();

    rows.forEach((r) => {
      const cur = outletMap.get(r.outletCode) || {
        kode: r.outletCode,
        outletName: stripHaraPrefix(r.outletName),
        crewCount: 0,
        tcSum: 0,
        tcCnt: 0,
        lisanSum: 0,
        lisanCnt: 0,
        praktikSum: 0,
        praktikCnt: 0,
        readyCount: 0,
        pendingCount: 0,
      };
      cur.crewCount += 1;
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
      if (r.readiness === 'Siap Mandiri') cur.readyCount += 1;
      if (r.lisanPersen === null || r.praktikPersen === null) cur.pendingCount += 1;
      outletMap.set(r.outletCode, cur);
    });

    const outletSummaries = Array.from(outletMap.values())
      .map((st) => ({
        kode: st.kode,
        label: st.outletName.length > 16 ? `${st.outletName.slice(0, 15)}…` : st.outletName,
        fullName: st.outletName,
        crewCount: st.crewCount,
        tcAvg: st.tcCnt > 0 ? Math.round(st.tcSum / st.tcCnt) : 0,
        lisanAvg: st.lisanCnt > 0 ? Math.round(st.lisanSum / st.lisanCnt) : 0,
        praktikAvg: st.praktikCnt > 0 ? Math.round(st.praktikSum / st.praktikCnt) : 0,
        lisanCnt: st.lisanCnt,
        praktikCnt: st.praktikCnt,
        readyCount: st.readyCount,
        pendingCount: st.pendingCount,
      }))
      .sort((a, b) => b.crewCount - a.crewCount || b.tcAvg - a.tcAvg);

    const withTc = rows.filter((r) => r.tcAvg !== null);
    const withLisan = rows.filter((r) => r.lisanPersen !== null);
    const withPraktik = rows.filter((r) => r.praktikPersen !== null);
    const avgTc =
      withTc.length > 0
        ? Math.round((withTc.reduce((a, r) => a + (r.tcAvg || 0), 0) / withTc.length) * 10) / 10
        : 0;
    const avgLisan =
      withLisan.length > 0
        ? Math.round((withLisan.reduce((a, r) => a + (r.lisanPersen || 0), 0) / withLisan.length) * 10) / 10
        : 0;
    const avgPraktik =
      withPraktik.length > 0
        ? Math.round((withPraktik.reduce((a, r) => a + (r.praktikPersen || 0), 0) / withPraktik.length) * 10) / 10
        : 0;

    const readyCount = rows.filter((r) => r.readiness === 'Siap Mandiri').length;
    const needCoachingCount = rows.filter((r) => r.readiness === 'Perlu Pendampingan').length;
    const waitingCount = rows.filter((r) => r.lisanPersen === null || r.praktikPersen === null).length;

    return {
      rows,
      outletSummaries,
      kpi: {
        totalCrew: rows.length,
        avgTc,
        tcCount: withTc.length,
        avgLisan,
        lisanCount: withLisan.length,
        avgPraktik,
        praktikCount: withPraktik.length,
        readyCount,
        needCoachingCount,
        waitingCount,
      },
    };
  }, [tick, lockedOutlet]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return comparison.rows
      .filter((r) => {
        if (statusFilter !== 'ALL' && r.readiness !== statusFilter) return false;
        if (outletFilter !== 'ALL' && r.outletCode !== outletFilter) return false;
        if (
          q &&
          !r.namaKru.toLowerCase().includes(q) &&
          !r.outletName.toLowerCase().includes(q) &&
          !r.batchName.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'pending_first') {
          const aScore =
            a.readiness === 'Perlu Pendampingan' ? 0 : a.readiness === 'Menunggu Evaluasi Outlet' ? 1 : 2;
          const bScore =
            b.readiness === 'Perlu Pendampingan' ? 0 : b.readiness === 'Menunggu Evaluasi Outlet' ? 1 : 2;
          if (aScore !== bScore) return aScore - bScore;
          return a.namaKru.localeCompare(b.namaKru, 'id');
        }
        if (sortBy === 'score_asc') {
          return (a.ojtAverage ?? a.tcAvg ?? 999) - (b.ojtAverage ?? b.tcAvg ?? 999);
        }
        if (sortBy === 'score_desc') {
          return (b.ojtAverage ?? b.tcAvg ?? -1) - (a.ojtAverage ?? a.tcAvg ?? -1);
        }
        return a.namaKru.localeCompare(b.namaKru, 'id');
      });
  }, [comparison.rows, search, statusFilter, outletFilter, sortBy]);

  const handleExportCsv = () => {
    const headers = [
      'Nama Kru',
      'Outlet Penempatan',
      'Batch Onboarding',
      'Jumlah Sesi Praktik TC',
      'Rata-rata Praktik TC',
      'Nilai Uji Lisan (%)',
      'Keputusan Uji Lisan',
      'Nilai Praktik Outlet (%)',
      'Keputusan Praktik Outlet',
      'Status Kesiapan Kerja',
    ];
    const csvRows = filteredRows.map((r) => [
      `"${r.namaKru.replace(/"/g, '""')}"`,
      `"${r.outletName.replace(/"/g, '""')}"`,
      `"${r.batchName.replace(/"/g, '""')}"`,
      r.tcSessions,
      r.tcAvg ?? '-',
      r.lisanPersen ?? '-',
      `"${r.lisanKeputusan || 'Belum Uji'}"`,
      r.praktikPersen ?? '-',
      `"${r.praktikKeputusan || 'Belum Dinilai'}"`,
      `"${r.readiness}"`,
    ]);
    const csv = [headers.join(','), ...csvRows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-efektivitas-training-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* 4 Clean Operational Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">1. Nilai Praktik Onboarding (TC)</div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-2xl sm:text-3xl font-black font-mono text-[#96171B] tabular-nums">
              {comparison.kpi.avgTc}
            </span>
            <span className="text-xs text-slate-400 font-mono tabular-nums">/ 100</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Rata-rata dari {comparison.kpi.tcCount} kru peserta kelas TC
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">2. Nilai Uji Lisan SOP (Trainer)</div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-2xl sm:text-3xl font-black font-mono text-blue-700 tabular-nums">
              {comparison.kpi.lisanCount > 0 ? `${comparison.kpi.avgLisan}%` : '—'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {comparison.kpi.lisanCount} dari {comparison.kpi.totalCrew} kru sudah diuji lisan
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">3. Nilai Praktik Outlet (KO / SPV)</div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-2xl sm:text-3xl font-black font-mono text-emerald-700 tabular-nums">
              {comparison.kpi.praktikCount > 0 ? `${comparison.kpi.avgPraktik}%` : '—'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {comparison.kpi.praktikCount} dari {comparison.kpi.totalCrew} kru sudah dinilai di outlet
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">Status Kesiapan Kru</div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900 tabular-nums">
              {comparison.kpi.readyCount}
            </span>
            <span className="text-xs font-semibold text-emerald-700">Siap Mandiri</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            <strong className="text-rose-700">{comparison.kpi.needCoachingCount}</strong> perlu pendampingan ·{' '}
            <strong className="text-amber-700">{comparison.kpi.waitingCount}</strong> belum lengkap
          </div>
        </div>
      </div>

      {/* Grouped Comparison Chart + Outlet Readiness Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Store size={16} className="text-[#96171B]" />
              <div>
                <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                  Perbandingan Nilai Onboarding vs Evaluasi OJT per Outlet
                </h3>
                <p className="text-xs text-slate-500">
                  Nilai praktik saat di kelas TC dibandingkan dengan nilai Uji Lisan dan Praktik di cabang.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono text-slate-500 shrink-0">Standar Lulus: 75%</span>
          </div>

          {comparison.outletSummaries.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Belum ada data evaluasi kru pada outlet ini.
            </div>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={comparison.outletSummaries.slice(0, 12)}
                  margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <ReferenceLine y={75} stroke="#96171B" strokeDasharray="4 4" />
                  <Bar dataKey="tcAvg" name="Praktik Onboarding (TC)" fill="#96171B" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="lisanAvg" name="Uji Lisan (%)" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="praktikAvg" name="Praktik Outlet (%)" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Ringkasan Kelengkapan Evaluasi per Outlet */}
        <section className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3 flex flex-col">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div>
              <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                Kelengkapan Evaluasi per Outlet
              </h3>
              <p className="text-xs text-slate-500">
                Klik outlet untuk melihat daftar kru cabang tersebut.
              </p>
            </div>
            {outletFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setOutletFilter('ALL')}
                className="text-xs font-semibold text-[#96171B] hover:underline cursor-pointer"
              >
                Semua Outlet
              </button>
            )}
          </div>

          <div className="overflow-y-auto max-h-[250px] divide-y divide-slate-100">
            {comparison.outletSummaries.map((o) => {
              const isSelected = outletFilter === o.kode;
              return (
                <button
                  key={o.kode}
                  type="button"
                  onClick={() => setOutletFilter((prev) => (prev === o.kode ? 'ALL' : o.kode))}
                  className={`w-full text-left py-2.5 px-2.5 rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected ? 'bg-red-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-slate-900 truncate">{o.fullName}</div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {o.crewCount} kru · Lisan {o.lisanCnt}/{o.crewCount} · Praktik {o.praktikCnt}/{o.crewCount}
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <div className="text-xs font-bold text-slate-800">
                      TC {o.tcAvg}
                      {o.praktikAvg > 0 ? ` → OJT ${o.praktikAvg}%` : ''}
                    </div>
                    <div
                      className={`text-[10.5px] font-semibold ${
                        o.pendingCount === 0 ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {o.pendingCount === 0 ? 'Lengkap' : `${o.pendingCount} belum lengkap`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Crew-Level Evaluation & Action Table */}
      <section className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
              Daftar Evaluasi Kru Onboarding &amp; OJT ({filteredRows.length} Kru)
            </h3>
            <p className="text-xs text-slate-500">
              Tabel ini membandingkan nilai kru waktu kelas Onboarding dengan hasil Uji Lisan (Trainer) dan Praktik di Outlet (Kepala Outlet / SPV).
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
                { value: 'ALL', label: 'Semua Status Kru' },
                { value: 'Perlu Pendampingan', label: 'Perlu Pendampingan' },
                { value: 'Menunggu Evaluasi Outlet', label: 'Menunggu Evaluasi Outlet' },
                { value: 'Siap Mandiri', label: 'Siap Mandiri' },
              ]}
              compact
              className="w-[195px]"
            />

            <HaraSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as any)}
              options={[
                { value: 'pending_first', label: 'Urut: Prioritas Evaluasi' },
                { value: 'score_asc', label: 'Urut: Nilai Terendah' },
                { value: 'score_desc', label: 'Urut: Nilai Tertinggi' },
                { value: 'name_asc', label: 'Urut: Nama A–Z' },
              ]}
              compact
              className="w-[180px]"
            />

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRows.length === 0}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download size={13} />
              <span>Unduh CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[540px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[10.5px] font-bold sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Nama Kru &amp; Cabang</th>
                <th className="py-2.5 px-3 text-right">1. Praktik TC</th>
                <th className="py-2.5 px-3 text-right">2. Uji Lisan (Trainer)</th>
                <th className="py-2.5 px-3 text-right">3. Praktik Outlet (KO/SPV)</th>
                <th className="py-2.5 px-3">Status Kesiapan</th>
                <th className="py-2.5 px-3 text-right">Input / Perbarui</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Tidak ada kru yang sesuai dengan filter pencarian.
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

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {r.tcAvg !== null ? (
                        <div>
                          <span
                            className={`font-bold ${
                              r.tcAvg >= 85
                                ? 'text-emerald-700'
                                : r.tcAvg >= 70
                                ? 'text-slate-900'
                                : 'text-rose-700'
                            }`}
                          >
                            {r.tcAvg}
                          </span>
                          <div className="text-[10px] text-slate-400">{r.tcSessions} produk</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">Belum ada</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {r.lisanPersen !== null ? (
                        <div>
                          <span className={`font-bold ${r.lisanPersen >= 75 ? 'text-blue-700' : 'text-rose-700'}`}>
                            {r.lisanPersen}%
                          </span>
                          <div className="text-[10px] text-slate-500">
                            {r.lisanKeputusan}
                            {r.lisanPenilai ? ` · ${r.lisanPenilai}` : ''}
                          </div>
                        </div>
                      ) : (
                        <span className="text-amber-700 font-sans font-semibold text-[11px]">Belum diuji</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {r.praktikPersen !== null ? (
                        <div>
                          <span className={`font-bold ${r.praktikPersen >= 80 ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {r.praktikPersen}%
                          </span>
                          <div className="text-[10px] text-slate-500">
                            {r.praktikKeputusan}
                            {r.praktikVerified ? ' · Terverifikasi' : ''}
                          </div>
                        </div>
                      ) : (
                        <span className="text-amber-700 font-sans font-semibold text-[11px]">Belum dinilai</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="flex flex-col gap-0.5">
                        <span
                          className={`inline-flex items-center gap-1 font-bold text-xs ${
                            r.readiness === 'Siap Mandiri'
                              ? 'text-emerald-700'
                              : r.readiness === 'Perlu Pendampingan'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {r.readiness === 'Siap Mandiri' && <UserCheck size={13} />}
                          {r.readiness === 'Perlu Pendampingan' && <AlertTriangle size={13} />}
                          {r.readiness === 'Menunggu Evaluasi Outlet' && <Clock size={13} />}
                          <span>{r.readiness}</span>
                        </span>
                        <span className="text-[10.5px] text-slate-500">{r.missingItemLabel}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onJumpToUjiLisan(r.namaKru, r.outletCode)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            r.lisanPersen === null
                              ? 'bg-blue-600 hover:bg-blue-700 text-white'
                              : 'bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800'
                          }`}
                          title="Isi atau perbarui Uji Lisan kru ini"
                        >
                          <Mic size={11} />
                          <span>{r.lisanPersen === null ? 'Isi Lisan' : 'Uji Lisan'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onJumpToPraktikOjt(r.namaKru, r.outletCode)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            r.praktikPersen === null
                              ? 'bg-[#96171B] hover:bg-[#7A1216] text-white'
                              : 'bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-[#96171B]'
                          }`}
                          title="Isi atau perbarui Penilaian Praktik Outlet kru ini"
                        >
                          <ClipboardCheck size={11} />
                          <span>{r.praktikPersen === null ? 'Nilai Praktik' : 'Praktik Outlet'}</span>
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
