import React, { useMemo, useState, useEffect } from 'react';
import {
  Users, Store, GraduationCap, Award, AlertTriangle, CheckCircle2,
  ClipboardCheck, BarChart3, Search, ArrowRight, Layers, Clock,
  Target, BookOpen, Filter, GitCompareArrows, FileCheck
} from 'lucide-react';
import { db } from '../lib/storage';
import {
  Outlet, Kru, TNA, KartuKeluhan, HasilUjianKruMingguan,
  PenilaianPraktikOnboardingProduk, PenilaianPraktik, OJTCrewMonitoringRecord,
  UjiLisanV2Record, PraktikOJTV2Record, AppUser
} from '../types';
import { NavTab } from './Sidebar';
import { PageHeaderBanner } from './PageHeaderBanner';
import {
  ModernDashboardCharts, DashboardDomain, OutletUnifiedStat
} from './analytics/ModernDashboardCharts';
import { HaraSelect } from './ui/HaraSelect';
import { getReadableOutletName, stripHaraPrefix } from '../lib/outletAutoCode';
import { canAccessTab, getAllowedDashboardDomains } from '../lib/rbac';
import {
  getActiveOperationalOutlets,
  getActiveCanonicalKru,
  computePairedRetentionDelta,
} from '../lib/canonicalMaster';
import { AnimatedProgressBar } from './ui/MotionPrimitives';
import { EVALUATION_STANDARDS } from '../lib/evaluationStandards';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
  selectedOutletCode: string;
  onSelectOutletCode?: (code: string) => void;
  currentUser?: AppUser;
}

const normalizeOutletKey = (val: string | undefined, outlets: Outlet[]): string => {
  const raw = (val || '').trim();
  if (!raw) return 'Kantor Lempongsari';
  const low = raw.toLowerCase();
  const matched = outlets.find(
    (o) =>
      o.kode_outlet.toLowerCase() === low ||
      o.nama_outlet.toLowerCase() === low ||
      stripHaraPrefix(o.nama_outlet).toLowerCase() === low
  );
  return matched ? matched.kode_outlet : raw;
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  selectedOutletCode,
  onSelectOutletCode,
  currentUser,
}) => {
  const allowedDomains = useMemo(
    () => getAllowedDashboardDomains(currentUser?.role),
    [currentUser?.role]
  );
  const [tick, setTick] = useState(0);
  const [domain, setDomain] = useState<DashboardDomain>(() => allowedDomains[0] || 'semua');
  const [tableSearch, setTableSearch] = useState('');
  const [tableStatusFilter, setTableStatusFilter] = useState<'ALL' | 'Unggul' | 'Lulus' | 'Perlu Pembinaan' | 'Belum Ada Data'>('ALL');
  const [tableSort, setTableSort] = useState<'score_desc' | 'score_asc' | 'sessions_desc' | 'name_asc'>('score_desc');

  useEffect(() => {
    if (!allowedDomains.includes(domain)) {
      setDomain(allowedDomains[0] || 'semua');
    }
  }, [allowedDomains, domain]);

  useEffect(() => {
    const unsub = db.subscribe('*', () => setTick((t) => t + 1));
    return unsub;
  }, []);

  const data = useMemo(() => {
    void tick;
    const rawOutlets = db.getTable<Outlet>('outlets');
    const outlets = getActiveOperationalOutlets(rawOutlets);
    const allKru = getActiveCanonicalKru(db.getTable<Kru>('kru'));
    const allExams = db.getTable<HasilUjianKruMingguan>('hasil_ujian_mingguan');
    const allPractice = db.getTable<PenilaianPraktikOnboardingProduk>('penilaian_praktik_onboarding_produk');
    const allLegacyPractice = db.getTable<PenilaianPraktik>('penilaian_praktik');
    const allBatches = db.getOnboardingBatches();
    const allTna = db.getTable<TNA>('tna');
    const allKeluhan = db.getTable<KartuKeluhan>('kartu_keluhan');
    const allOjt = db.getTable<OJTCrewMonitoringRecord>('ojt_monitoring');
    const allUjiLisanV2 = db.getTable<UjiLisanV2Record>('uji_lisan_v2');
    const allPraktikOjtV2 = db.getTable<PraktikOJTV2Record>('praktik_ojt_v2');

    const matchesOutlet = (code?: string, altName?: string) => {
      if (selectedOutletCode === 'ALL') return true;
      const target = selectedOutletCode.toLowerCase();
      const c = (code || '').toLowerCase();
      const a = (altName || '').toLowerCase();
      const resolved = normalizeOutletKey(code || altName, rawOutlets).toLowerCase();
      return c === target || a === target || resolved === target;
    };

    const kru = allKru.filter((k) => matchesOutlet(k.kode_outlet));
    const exams = allExams.filter((e) => matchesOutlet(e.kode_outlet));
    const practice = allPractice.filter((p) =>
      matchesOutlet(p.outlet_penempatan || p.kode_outlet, p.nama_outlet)
    );
    const legacyPractice = allLegacyPractice.filter((p) => matchesOutlet(p.kode_outlet));
    const tna = allTna.filter((t) => matchesOutlet(t.kode_outlet));
    const keluhan = allKeluhan.filter((k) => matchesOutlet(k.kode_outlet));
    const ojt = allOjt.filter((o) => matchesOutlet(o.kode_outlet));
    const ujiLisanV2 = allUjiLisanV2.filter((u) => matchesOutlet(u.kode_outlet, u.nama_outlet));
    const praktikOjtV2 = allPraktikOjtV2.filter((p) => matchesOutlet(p.kode_outlet, p.nama_outlet));

    // Single source of truth: hanya outlet operasional aktif (bebas duplikat, office, pooling, event, dan dummy)
    const outletMap = new Map<string, { kode: string; nama: string }>();
    outlets.forEach((o) => {
      outletMap.set(o.kode_outlet, { kode: o.kode_outlet, nama: o.nama_outlet });
    });

    const outletUnifiedStats: OutletUnifiedStat[] = Array.from(outletMap.values()).map((o) => {
      const codeLow = o.kode.toLowerCase();

      const onbItems = allPractice.filter(
        (p) => normalizeOutletKey(p.outlet_penempatan || p.nama_outlet || p.kode_outlet, outlets).toLowerCase() === codeLow
      );
      const legItems = allLegacyPractice.filter(
        (p) => normalizeOutletKey(p.kode_outlet, outlets).toLowerCase() === codeLow
      );
      const onbScores = [
        ...onbItems.map((p) => ({ sc: Number(p.skor_akhir || 0), pass: Number(p.skor_akhir || 0) >= 70 && !p.gagal_titik_kritis })),
        ...legItems.map((p) => ({ sc: Number(p.skor_akhir || 0), pass: Number(p.skor_akhir || 0) >= 70 })),
      ];

      const trnItems = allExams.filter(
        (e) => normalizeOutletKey(e.kode_outlet, outlets).toLowerCase() === codeLow
      );
      const trnScores = trnItems.map((e) => ({
        sc: Number(e.skor_akhir_komposit || 0),
        pass: Number(e.skor_akhir_komposit || 0) >= 70,
      }));

      const onboardingCount = onbScores.length;
      const onboardingAvg = onboardingCount > 0
        ? Math.round(onbScores.reduce((a, x) => a + x.sc, 0) / onboardingCount)
        : 0;
      const onboardingPassPct = onboardingCount > 0
        ? Math.round((onbScores.filter((x) => x.pass).length / onboardingCount) * 100)
        : 0;

      const trainingCount = trnScores.length;
      const trainingAvg = trainingCount > 0
        ? Math.round(trnScores.reduce((a, x) => a + x.sc, 0) / trainingCount)
        : 0;
      const trainingPassPct = trainingCount > 0
        ? Math.round((trnScores.filter((x) => x.pass).length / trainingCount) * 100)
        : 0;

      const allCombined = [...onbScores, ...trnScores];
      const totalSesi = allCombined.length;
      const compositeAvg = totalSesi > 0
        ? Math.round(allCombined.reduce((a, x) => a + x.sc, 0) / totalSesi)
        : 0;
      const kelulusanPct = totalSesi > 0
        ? Math.round((allCombined.filter((x) => x.pass).length / totalSesi) * 100)
        : 0;

      const status: OutletUnifiedStat['status'] =
        totalSesi === 0
          ? 'Belum Ada Data'
          : compositeAvg >= 85
          ? 'Unggul'
          : compositeAvg >= 70
          ? 'Lulus'
          : 'Perlu Pembinaan';

      return {
        kode: o.kode,
        nama: o.nama,
        shortName: stripHaraPrefix(o.nama),
        onboardingAvg,
        onboardingCount,
        onboardingPassPct,
        trainingAvg,
        trainingCount,
        trainingPassPct,
        compositeAvg,
        totalSesi,
        kelulusanPct,
        status,
      };
    });

    const onboardingTotalSesi = practice.length + legacyPractice.length;
    const onboardingAvgScore = onboardingTotalSesi > 0
      ? Math.round(
          (practice.reduce((a, p) => a + Number(p.skor_akhir || 0), 0) +
            legacyPractice.reduce((a, p) => a + Number(p.skor_akhir || 0), 0)) /
            onboardingTotalSesi
        )
      : 0;
    const onboardingPassCount =
      practice.filter((p) => Number(p.skor_akhir || 0) >= 70 && !p.gagal_titik_kritis).length +
      legacyPractice.filter((p) => Number(p.skor_akhir || 0) >= 70).length;
    const onboardingPassRate = onboardingTotalSesi > 0 ? Math.round((onboardingPassCount / onboardingTotalSesi) * 100) : 0;
    const activeBatchesCount = allBatches.filter((b) => b.status === 'Berjalan').length;
    const totalBatchParticipants = allBatches.reduce((a, b) => a + (b.peserta?.length || 0), 0);
    const stopwatchOnTimeCount = practice.filter(
      (p) => (p.waktu_detik ?? p.durasi_detik ?? 0) <= (p.target_detik ?? p.standar_durasi_detik ?? 99999)
    ).length;
    const stopwatchRate = practice.length > 0 ? Math.round((stopwatchOnTimeCount / practice.length) * 100) : 0;

    const trainingTotalExams = exams.length;
    const trainingAvgScore = trainingTotalExams > 0
      ? Math.round(exams.reduce((a, e) => a + Number(e.skor_akhir_komposit || 0), 0) / trainingTotalExams)
      : 0;
    const trainingPassRate = trainingTotalExams > 0
      ? Math.round((exams.filter((e) => Number(e.skor_akhir_komposit || 0) >= 70).length / trainingTotalExams) * 100)
      : 0;
    const openTnaCount = tna.filter((t) => t.status !== 'Selesai').length;
    const resolvedTnaCount = tna.length - openTnaCount;
    const openKeluhanCount = keluhan.filter((k) => k.status !== 'Selesai').length;
    const activeOjtCount = ojt.filter((o) => o.status_keseluruhan !== 'Lulus Bersertifikat').length;
    const completedOjtCount = ojt.length - activeOjtCount;

    const evaluatedOutletsCount = outletUnifiedStats.filter((o) => o.totalSesi > 0).length;
    const remedialOutletsCount = outletUnifiedStats.filter((o) => o.status === 'Perlu Pembinaan').length;
    const lulusOutletsCount = outletUnifiedStats.filter((o) => o.status === 'Lulus').length;
    const unggulOutletsCount = outletUnifiedStats.filter((o) => o.status === 'Unggul').length;
    const unassessedOutletsCount = outletUnifiedStats.filter((o) => o.status === 'Belum Ada Data').length;

    const lisanV2Count = ujiLisanV2.length;
    const lisanV2Avg = lisanV2Count > 0
      ? Math.round(ujiLisanV2.reduce((a, u) => a + Number(u.nilai_persen || 0), 0) / lisanV2Count)
      : 0;
    const lisanV2Pass = ujiLisanV2.filter((u) => u.keputusan === 'LULUS').length;

    const praktikV2Count = praktikOjtV2.length;
    const praktikV2Avg = praktikV2Count > 0
      ? Math.round(praktikOjtV2.reduce((a, p) => a + Number(p.capaian_persen || 0), 0) / praktikV2Count)
      : 0;
    const praktikV2Verified = praktikOjtV2.filter((p) => p.verifikasi_status === 'Terverifikasi').length;
    const praktikV2PendingVerify = praktikV2Count - praktikV2Verified;

    const ojtV2CombinedAvg =
      lisanV2Count > 0 && praktikV2Count > 0
        ? Math.round(lisanV2Avg * 0.4 + praktikV2Avg * 0.6)
        : lisanV2Count > 0
        ? lisanV2Avg
        : praktikV2Avg;
    const retentionInfo = computePairedRetentionDelta(practice, praktikOjtV2, ujiLisanV2, allKru);
    const deltaTcToOjt = retentionInfo.delta;

    const crewOnbMap = new Map<
      string,
      { nama: string; outlet: string; sesi: number; sum: number; criticalFails: number }
    >();
    practice.forEach((p) => {
      const nama = (p.nama_kru || '').trim();
      if (!nama) return;
      const key = nama.toLowerCase();
      const outletKey = normalizeOutletKey(p.outlet_penempatan || p.nama_outlet || p.kode_outlet, outlets);
      const cur = crewOnbMap.get(key) || {
        nama,
        outlet: getReadableOutletName(outletKey, outlets),
        sesi: 0,
        sum: 0,
        criticalFails: 0,
      };
      cur.sesi += 1;
      cur.sum += Number(p.skor_akhir || 0);
      if (p.gagal_titik_kritis) cur.criticalFails += 1;
      crewOnbMap.set(key, cur);
    });

    const remedialOnboardingCrew = Array.from(crewOnbMap.values())
      .map((c) => ({
        ...c,
        avgScore: Math.round((c.sum / c.sesi) * 10) / 10,
      }))
      .filter((c) => c.avgScore < 70 || c.criticalFails > 0)
      .sort((a, b) => a.avgScore - b.avgScore)
      .slice(0, 6);

    const lisanCrewSet = new Set(ujiLisanV2.map((u) => (u.nama_kru || '').trim().toLowerCase()));
    const praktikOjtCrewSet = new Set(praktikOjtV2.map((p) => (p.nama_kru || '').trim().toLowerCase()));
    const allPendingOjtEvalCrew = Array.from(crewOnbMap.values())
      .map((c) => {
        const key = c.nama.toLowerCase();
        return {
          nama: c.nama,
          outlet: c.outlet,
          hasLisan: lisanCrewSet.has(key),
          hasPraktik: praktikOjtCrewSet.has(key),
        };
      })
      .filter((c) => !c.hasLisan || !c.hasPraktik);
    const pendingOjtEvalTotal = allPendingOjtEvalCrew.length;
    const pendingOjtEvalCrew = allPendingOjtEvalCrew.slice(0, 6);

    const priorityOutlets = outletUnifiedStats
      .filter((o) => o.status === 'Perlu Pembinaan' || o.status === 'Belum Ada Data')
      .sort((a, b) => {
        if (a.status === 'Perlu Pembinaan' && b.status !== 'Perlu Pembinaan') return -1;
        if (b.status === 'Perlu Pembinaan' && a.status !== 'Perlu Pembinaan') return 1;
        return a.compositeAvg - b.compositeAvg;
      })
      .slice(0, 6);

    return {
      outlets,
      kru,
      exams,
      practice,
      legacyPractice,
      allBatches,
      tna,
      keluhan,
      ojt,
      outletUnifiedStats,
      actionQueues: {
        remedialOnboardingCrew,
        pendingOjtEvalCrew,
        priorityOutlets,
      },
      kpi: {
        onboardingTotalSesi,
        onboardingAvgScore,
        onboardingPassRate,
        activeBatchesCount,
        totalBatchParticipants,
        stopwatchRate,
        trainingTotalExams,
        trainingAvgScore,
        trainingPassRate,
        openTnaCount,
        resolvedTnaCount,
        openKeluhanCount,
        activeOjtCount,
        completedOjtCount,
        totalOutlets: outletUnifiedStats.length,
        evaluatedOutletsCount,
        remedialOutletsCount,
        lulusOutletsCount,
        unggulOutletsCount,
        unassessedOutletsCount,
        lisanV2Count,
        lisanV2Avg,
        lisanV2Pass,
        praktikV2Count,
        praktikV2Avg,
        praktikV2Verified,
        praktikV2PendingVerify,
        pendingOjtEvalTotal,
        ojtV2CombinedAvg,
        deltaTcToOjt,
        retentionInfo,
      },
    };
  }, [tick, selectedOutletCode]);

  const filteredTableOutlets = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    const list = data.outletUnifiedStats.filter((o) => {
      if (tableStatusFilter !== 'ALL' && o.status !== tableStatusFilter) return false;
      if (q && !o.nama.toLowerCase().includes(q) && !o.kode.toLowerCase().includes(q)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (tableSort === 'score_desc') return b.compositeAvg - a.compositeAvg || b.totalSesi - a.totalSesi;
      if (tableSort === 'score_asc') {
        if (a.totalSesi === 0 && b.totalSesi > 0) return 1;
        if (b.totalSesi === 0 && a.totalSesi > 0) return -1;
        return a.compositeAvg - b.compositeAvg;
      }
      if (tableSort === 'sessions_desc') return b.totalSesi - a.totalSesi;
      return a.nama.localeCompare(b.nama, 'id');
    });
  }, [data.outletUnifiedStats, tableSearch, tableStatusFilter, tableSort]);

  const scopeLabel =
    selectedOutletCode === 'ALL'
      ? `Seluruh Jaringan (${data.kpi.totalOutlets} Outlet)`
      : getReadableOutletName(selectedOutletCode, data.outlets);

  const ojtCompletionPct = data.ojt.length > 0 ? Math.round((data.kpi.completedOjtCount / data.ojt.length) * 100) : 0;
  const tnaResolutionPct = data.tna.length > 0 ? Math.round((data.kpi.resolvedTnaCount / data.tna.length) * 100) : 0;
  const totalOutletSafe = Math.max(data.kpi.totalOutlets, 1);

  return (
    <div className="w-full max-w-full space-y-6 overflow-x-clip">
      <PageHeaderBanner
        category="Ringkasan Operasional"
        title="Dashboard Operasional & Training"
        description={`Cakupan aktif: ${scopeLabel} · Pantau praktik onboarding, efektivitas OJT cabang, dan performa seluruh outlet.`}
        icon={<BarChart3 size={20} />}
        tabs={[
          { id: 'semua' as DashboardDomain, label: 'Ringkasan Utama', icon: Layers },
          { id: 'onboarding' as DashboardDomain, label: 'Praktik Onboarding', icon: GraduationCap, count: data.kpi.onboardingTotalSesi },
          { id: 'training' as DashboardDomain, label: 'Evaluasi & OJT', icon: Target, count: data.kpi.trainingTotalExams },
          { id: 'outlet' as DashboardDomain, label: 'Performa Cabang', icon: Store, count: data.kpi.totalOutlets },
        ].filter((t) => allowedDomains.includes(t.id))}
        activeTab={domain}
        onSelectTab={(id) => setDomain(id as DashboardDomain)}
      />

      {/* =====================================================================
          ROW 1: RINGKASAN UTAMA — 4 KPI FLAT SINGLE-ELEVATION
          ===================================================================== */}
      {domain === 'semua' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* KPI 1: Praktik Onboarding */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">Praktik Onboarding (TC)</span>
              <GraduationCap size={16} className="text-[#96171B] shrink-0" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold font-mono text-[#96171B] tabular-nums">
                  {data.kpi.onboardingAvgScore}
                </span>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {data.kpi.onboardingPassRate}% lulus
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {data.kpi.onboardingTotalSesi} sesi uji · {data.allBatches.length} batch ({data.kpi.totalBatchParticipants} kru)
              </p>
            </div>
            {canAccessTab(currentUser?.role, 'kurikulum-onboarding') && (
              <button
                type="button"
                onClick={() => onNavigate('kurikulum-onboarding')}
                className="pt-2.5 border-t border-slate-100 text-xs font-semibold text-slate-700 hover:text-[#96171B] inline-flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>Buka Praktik Onboarding</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>

          {/* KPI 2: Evaluasi OJT Cabang */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">Evaluasi OJT Cabang</span>
              <GitCompareArrows size={16} className="text-emerald-700 shrink-0" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold font-mono text-slate-900 tabular-nums">
                  {data.kpi.lisanV2Count + data.kpi.praktikV2Count > 0 ? `${data.kpi.ojtV2CombinedAvg}%` : '—'}
                </span>
                {data.kpi.deltaTcToOjt !== null ? (
                  <span
                    className={`text-xs font-semibold font-mono tabular-nums ${
                      data.kpi.deltaTcToOjt >= 0 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {data.kpi.deltaTcToOjt > 0 ? `+${data.kpi.deltaTcToOjt}` : data.kpi.deltaTcToOjt} vs TC
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-slate-500">
                    {data.kpi.retentionInfo.label}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {data.kpi.lisanV2Count} uji lisan · {data.kpi.praktikV2Count} praktik KO/SPV
                {data.kpi.praktikV2PendingVerify > 0 && (
                  <span className="text-amber-700 font-semibold">
                    {' '}· {data.kpi.praktikV2PendingVerify} menunggu verifikasi
                  </span>
                )}
              </p>
            </div>
            {canAccessTab(currentUser?.role, 'efektivitas-training') && (
              <button
                type="button"
                onClick={() => onNavigate('efektivitas-training')}
                className="pt-2.5 border-t border-slate-100 text-xs font-semibold text-slate-700 hover:text-[#96171B] inline-flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>Buka Efektivitas Training</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>

          {/* KPI 3: Ujian & Pembinaan */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">Ujian Kru &amp; Pembinaan</span>
              <Target size={16} className="text-blue-700 shrink-0" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold font-mono text-blue-700 tabular-nums">
                  {data.kpi.trainingAvgScore}
                </span>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {data.kpi.trainingPassRate}% lulus
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {data.kpi.trainingTotalExams} ujian · {data.kpi.activeOjtCount} OJT · {data.kpi.openTnaCount} TNA aktif
              </p>
            </div>
            {canAccessTab(currentUser?.role, 'evaluasi-kompetensi') && (
              <button
                type="button"
                onClick={() => onNavigate('evaluasi-kompetensi')}
                className="pt-2.5 border-t border-slate-100 text-xs font-semibold text-slate-700 hover:text-[#96171B] inline-flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>Buka Evaluasi &amp; Ujian</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>

          {/* KPI 4: Cakupan & Kualitas Cabang */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">Cakupan Outlet Aktif</span>
              <Store size={16} className="text-slate-700 shrink-0" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-bold font-mono text-slate-900 tabular-nums">
                  {data.kpi.evaluatedOutletsCount}
                </span>
                <span className="text-sm font-mono text-slate-400 tabular-nums">
                  / {data.kpi.totalOutlets} cabang
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {data.kpi.unggulOutletsCount} unggul · {data.kpi.remedialOutletsCount} perlu pembinaan
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDomain('outlet')}
              className="pt-2.5 border-t border-slate-100 text-xs font-semibold text-slate-700 hover:text-[#96171B] inline-flex items-center justify-between cursor-pointer transition-colors"
            >
              <span>Lihat Semua Cabang</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          ROW 2: OVERVIEW PROGRES & PERBANDINGAN TC vs OJT OUTLET
          ===================================================================== */}
      {domain === 'semua' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: Progres Pelatihan & Sebaran Cabang */}
          <section className="xl:col-span-7 rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
                    Progres Pelatihan &amp; Sebaran Cabang
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ringkasan tingkat kelulusan program training dan kategori performa seluruh outlet.
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums shrink-0">
                  {data.kpi.stopwatchRate}% tepat waktu SOP
                </span>
              </div>

              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">Kelulusan Praktik Onboarding (KKM 70)</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {data.kpi.onboardingPassRate}% <span className="font-normal text-slate-400">({data.kpi.onboardingTotalSesi} sesi)</span>
                    </span>
                  </div>
                  <AnimatedProgressBar
                    value={data.kpi.onboardingPassRate}
                    tone="brand"
                    heightClass="h-2"
                    label="Kelulusan Praktik Onboarding"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">Kelulusan Ujian Teori Kru</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {data.kpi.trainingPassRate}% <span className="font-normal text-slate-400">({data.kpi.trainingTotalExams} ujian)</span>
                    </span>
                  </div>
                  <AnimatedProgressBar
                    value={data.kpi.trainingPassRate}
                    tone="slate"
                    heightClass="h-2"
                    label="Kelulusan Ujian Teori Kru"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-700">Penyelesaian OJT 30 Hari</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {data.kpi.completedOjtCount}/{data.ojt.length}
                      </span>
                    </div>
                    <AnimatedProgressBar
                      value={ojtCompletionPct}
                      tone="emerald"
                      heightClass="h-1.5"
                      label="Penyelesaian OJT 30 Hari"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-700">Penyelesaian TNA Cabang</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {data.kpi.resolvedTnaCount}/{data.tna.length}
                      </span>
                    </div>
                    <AnimatedProgressBar
                      value={tnaResolutionPct}
                      tone="amber"
                      heightClass="h-1.5"
                      label="Penyelesaian TNA Cabang"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Stacked distribution bar for Outlets */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Sebaran Status {data.kpi.totalOutlets} Outlet</span>
                <button
                  type="button"
                  onClick={() => setDomain('outlet')}
                  className="text-xs font-semibold text-[#96171B] hover:underline cursor-pointer"
                >
                  Rincian Outlet
                </button>
              </div>

              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                {data.kpi.unggulOutletsCount > 0 && (
                  <div
                    className="h-full bg-emerald-600"
                    style={{ width: `${(data.kpi.unggulOutletsCount / totalOutletSafe) * 100}%` }}
                    title={`Unggul: ${data.kpi.unggulOutletsCount}`}
                  />
                )}
                {data.kpi.lulusOutletsCount > 0 && (
                  <div
                    className="h-full bg-amber-500"
                    style={{ width: `${(data.kpi.lulusOutletsCount / totalOutletSafe) * 100}%` }}
                    title={`Lulus: ${data.kpi.lulusOutletsCount}`}
                  />
                )}
                {data.kpi.remedialOutletsCount > 0 && (
                  <div
                    className="h-full bg-rose-600"
                    style={{ width: `${(data.kpi.remedialOutletsCount / totalOutletSafe) * 100}%` }}
                    title={`Perlu Pembinaan: ${data.kpi.remedialOutletsCount}`}
                  />
                )}
                {data.kpi.unassessedOutletsCount > 0 && (
                  <div
                    className="h-full bg-slate-200"
                    style={{ width: `${(data.kpi.unassessedOutletsCount / totalOutletSafe) * 100}%` }}
                    title={`Belum Ada Data: ${data.kpi.unassessedOutletsCount}`}
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 shrink-0" />
                  Mahir (≥85): <strong className="text-slate-900">{data.kpi.unggulOutletsCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 shrink-0" />
                  Lulus (70–84): <strong className="text-slate-900">{data.kpi.lulusOutletsCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-600 shrink-0" />
                  Remedial (&lt;70): <strong className="text-slate-900">{data.kpi.remedialOutletsCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 shrink-0" />
                  Belum Dinilai: <strong className="text-slate-900">{data.kpi.unassessedOutletsCount}</strong>
                </span>
              </div>
            </div>
          </section>

          {/* Right: Perbandingan Hasil TC vs OJT Outlet */}
          <section className="xl:col-span-5 rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
                Efektivitas Training (TC ke Outlet)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan nilai praktik kelas Training Center dengan evaluasi langsung di outlet.
              </p>

              <div className="mt-4 divide-y divide-slate-100">
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">1. Praktik Onboarding (TC)</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {data.kpi.onboardingTotalSesi} sesi · {data.kpi.onboardingPassRate}% lulus
                    </div>
                  </div>
                  <span className="text-lg font-bold font-mono text-[#96171B] tabular-nums">
                    {data.kpi.onboardingAvgScore}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">2. Uji Lisan Kru (Trainer)</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {data.kpi.lisanV2Count} kru dinilai · {data.kpi.lisanV2Pass} lulus (≥{EVALUATION_STANDARDS.ujiLisanV2.passingPercent}%)
                    </div>
                  </div>
                  <span className="text-lg font-bold font-mono text-blue-700 tabular-nums">
                    {data.kpi.lisanV2Count > 0 ? `${data.kpi.lisanV2Avg}%` : '—'}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">3. Praktik Outlet (KO / SPV)</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {data.kpi.praktikV2Count} kru dinilai · {data.kpi.praktikV2Verified} terverifikasi
                      {data.kpi.praktikV2PendingVerify > 0 && (
                        <span className="text-amber-700 font-semibold">
                          {' '}· {data.kpi.praktikV2PendingVerify} tunggu verifikasi
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-lg font-bold font-mono text-emerald-700 tabular-nums">
                    {data.kpi.praktikV2Count > 0 ? `${data.kpi.praktikV2Avg}%` : '—'}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">Selisih Skor (Outlet − TC)</div>
                    <div className="text-[11px] text-slate-500">
                      {data.kpi.deltaTcToOjt === null
                        ? data.kpi.retentionInfo.label
                        : data.kpi.deltaTcToOjt >= 0
                        ? `Kompetensi stabil & meningkat (${data.kpi.retentionInfo.pairedEmployeeCount} kru)`
                        : `Perlu pendampingan lanjutan (${data.kpi.retentionInfo.pairedEmployeeCount} kru)`}
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold font-mono tabular-nums ${
                      data.kpi.deltaTcToOjt === null
                        ? 'text-slate-500'
                        : data.kpi.deltaTcToOjt >= 0
                        ? 'text-emerald-700'
                        : data.kpi.deltaTcToOjt >= -8
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {data.kpi.deltaTcToOjt === null
                      ? data.kpi.retentionInfo.status === 'waiting_ojt'
                        ? 'Menunggu Data OJT'
                        : '—'
                      : `${data.kpi.deltaTcToOjt > 0 ? '+' : ''}${data.kpi.deltaTcToOjt}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              {canAccessTab(currentUser?.role, 'efektivitas-training') && (
                <button
                  type="button"
                  onClick={() => onNavigate('efektivitas-training')}
                  className="flex-1 min-h-[38px] px-3.5 py-2 rounded-lg bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <span>Efektivitas Training</span>
                  <ArrowRight size={13} />
                </button>
              )}
              {canAccessTab(currentUser?.role, 'laporan-resmi') && (
                <button
                  type="button"
                  onClick={() => onNavigate('laporan-resmi')}
                  className="flex-1 min-h-[38px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <FileCheck size={13} />
                  <span>Unduh Rapor</span>
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* =====================================================================
          ROW 3: ANTREAN TINDAK LANJUT OPERASIONAL
          ===================================================================== */}
      {domain === 'semua' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 1. Kru Perlu Remedial Praktik Onboarding */}
          <section className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle size={15} className="text-rose-600 shrink-0" />
                <h4 className="font-['Outfit'] font-bold text-sm text-slate-900 truncate">
                  Perlu Remedial Praktik TC
                </h4>
              </div>
              {canAccessTab(currentUser?.role, 'kurikulum-onboarding') && (
                <button
                  type="button"
                  onClick={() => onNavigate('kurikulum-onboarding')}
                  className="text-xs font-semibold text-[#96171B] hover:underline cursor-pointer shrink-0"
                >
                  Nilai Ulang
                </button>
              )}
            </div>
            {data.actionQueues.remedialOnboardingCrew.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Seluruh peserta praktik onboarding telah lulus KKM 70.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[240px] overflow-y-auto mt-1">
                {data.actionQueues.remedialOnboardingCrew.map((c) => (
                  <div
                    key={c.nama}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{c.nama}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {c.outlet} · {c.sesi} produk{c.criticalFails > 0 ? ` · ${c.criticalFails} gagal kritis` : ''}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-rose-700 tabular-nums shrink-0">
                      {c.avgScore}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2. Kru Belum Lengkap Evaluasi OJT Outlet */}
          <section className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <ClipboardCheck size={15} className="text-blue-700 shrink-0" />
                <h4 className="font-['Outfit'] font-bold text-sm text-slate-900 truncate">
                  Belum Lengkap Evaluasi OJT{' '}
                  {data.kpi.pendingOjtEvalTotal > 0 && (
                    <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                      ({data.kpi.pendingOjtEvalTotal})
                    </span>
                  )}
                </h4>
              </div>
              {canAccessTab(currentUser?.role, 'efektivitas-training') && (
                <button
                  type="button"
                  onClick={() => onNavigate('efektivitas-training')}
                  className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer shrink-0"
                >
                  Isi Evaluasi
                </button>
              )}
            </div>
            {data.actionQueues.pendingOjtEvalCrew.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Seluruh peserta onboarding sudah memiliki evaluasi Uji Lisan &amp; Praktik Outlet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[240px] overflow-y-auto mt-1">
                {data.actionQueues.pendingOjtEvalCrew.map((c) => (
                  <div
                    key={c.nama}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{c.nama}</div>
                      <div className="text-[11px] text-slate-500 truncate">{c.outlet}</div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 text-[11px] font-medium">
                      <span className={c.hasLisan ? 'text-emerald-700' : 'text-amber-700'}>
                        Lisan: {c.hasLisan ? 'Selesai' : 'Belum'}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className={c.hasPraktik ? 'text-emerald-700' : 'text-amber-700'}>
                        Praktik: {c.hasPraktik ? 'Selesai' : 'Belum'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Cabang Prioritas Pembinaan */}
          <section className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <Store size={15} className="text-amber-700 shrink-0" />
                <h4 className="font-['Outfit'] font-bold text-sm text-slate-900 truncate">
                  Cabang Prioritas Pembinaan
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDomain('outlet')}
                className="text-xs font-semibold text-slate-600 hover:text-[#96171B] hover:underline cursor-pointer shrink-0"
              >
                Lihat Tabel
              </button>
            </div>
            {data.actionQueues.priorityOutlets.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Seluruh cabang telah dievaluasi dan mencapai skor rata-rata ≥ 70.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[240px] overflow-y-auto mt-1">
                {data.actionQueues.priorityOutlets.map((o) => (
                  <button
                    key={o.kode}
                    type="button"
                    onClick={() => onSelectOutletCode && onSelectOutletCode(o.kode)}
                    className="w-full text-left py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{o.nama}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {o.totalSesi > 0 ? `${o.totalSesi} sesi dievaluasi` : 'Belum ada sesi evaluasi'}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-amber-700 tabular-nums shrink-0">
                      {o.totalSesi > 0 ? o.compositeAvg : '0 Sesi'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =====================================================================
          DOMAIN-SPECIFIC KPI STRIPS
          ===================================================================== */}
      {domain === 'onboarding' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span>Rata-rata Praktik SOP</span>
              <Award size={15} className="text-[#96171B]" />
            </div>
            <div className="text-3xl font-bold font-mono text-[#96171B] mt-2 tabular-nums">{data.kpi.onboardingAvgScore}</div>
            <div className="text-xs text-slate-500 mt-1">Skala 0–100 · KKM 70</div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span>Tingkat Kelulusan</span>
              <CheckCircle2 size={15} className="text-emerald-600" />
            </div>
            <div className="text-3xl font-bold font-mono text-emerald-700 mt-2 tabular-nums">{data.kpi.onboardingPassRate}%</div>
            <div className="text-xs text-slate-500 mt-1">Dari {data.kpi.onboardingTotalSesi} sesi uji praktik</div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span>Kepatuhan Stopwatch</span>
              <Clock size={15} className="text-amber-600" />
            </div>
            <div className="text-3xl font-bold font-mono text-amber-700 mt-2 tabular-nums">{data.kpi.stopwatchRate}%</div>
            <div className="text-xs text-slate-500 mt-1">Sesuai target durasi baku</div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span>Batch &amp; Peserta</span>
              <Users size={15} className="text-slate-600" />
            </div>
            <div className="text-3xl font-bold font-mono text-slate-900 mt-2 tabular-nums">{data.allBatches.length}</div>
            <div className="text-xs text-slate-500 mt-1">{data.kpi.activeBatchesCount} berjalan · {data.kpi.totalBatchParticipants} kru</div>
          </div>
        </div>
      )}

      {domain === 'training' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span>Rata-rata Ujian Kru</span>
              <BookOpen size={15} className="text-blue-600" />
            </div>
            <div className="text-3xl font-bold font-mono text-blue-700 mt-2 tabular-nums">{data.kpi.trainingAvgScore}</div>
            <div className="text-xs text-slate-500 mt-1">{data.kpi.trainingTotalExams} lembar ujian dinilai</div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span>Kelulusan Ujian</span>
              <CheckCircle2 size={15} className="text-emerald-600" />
            </div>
            <div className="text-3xl font-bold font-mono text-emerald-700 mt-2 tabular-nums">{data.kpi.trainingPassRate}%</div>
            <div className="text-xs text-slate-500 mt-1">Ambang batas KKM 70</div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span>Program OJT 30 Hari</span>
              <ClipboardCheck size={15} className="text-amber-600" />
            </div>
            <div className="text-3xl font-bold font-mono text-slate-900 mt-2 tabular-nums">{data.ojt.length}</div>
            <div className="text-xs text-slate-500 mt-1">{data.kpi.activeOjtCount} masih berjalan</div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span>TNA &amp; Keluhan Terbuka</span>
              <AlertTriangle size={15} className="text-rose-600" />
            </div>
            <div className="text-3xl font-bold font-mono text-rose-700 mt-2 tabular-nums">
              {data.kpi.openTnaCount + data.kpi.openKeluhanCount}
            </div>
            <div className="text-xs text-slate-500 mt-1">{data.kpi.openTnaCount} TNA · {data.kpi.openKeluhanCount} keluhan</div>
          </div>
        </div>
      )}

      {domain === 'outlet' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="text-xs text-slate-600 font-semibold">Total Outlet Terdaftar</div>
            <div className="text-3xl font-bold font-mono text-slate-900 mt-2 tabular-nums">{data.kpi.totalOutlets}</div>
            <div className="text-xs text-slate-500 mt-1">Seluruh jaringan outlet</div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="text-xs text-slate-600 font-semibold">Sudah Dievaluasi</div>
            <div className="text-3xl font-bold font-mono text-blue-700 mt-2 tabular-nums">{data.kpi.evaluatedOutletsCount}</div>
            <div className="text-xs text-slate-500 mt-1">
              {data.kpi.totalOutlets > 0 ? Math.round((data.kpi.evaluatedOutletsCount / data.kpi.totalOutlets) * 100) : 0}% cakupan jaringan
            </div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="text-xs text-slate-600 font-semibold">Outlet Unggul (≥85)</div>
            <div className="text-3xl font-bold font-mono text-emerald-700 mt-2 tabular-nums">{data.kpi.unggulOutletsCount}</div>
            <div className="text-xs text-slate-500 mt-1">Siap operasional optimal</div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="text-xs text-slate-600 font-semibold">Perlu Pembinaan (&lt;70)</div>
            <div className="text-3xl font-bold font-mono text-rose-700 mt-2 tabular-nums">{data.kpi.remedialOutletsCount}</div>
            <div className="text-xs text-slate-500 mt-1">Prioritas kunjungan &amp; coaching</div>
          </div>
        </div>
      )}

      {/* =====================================================================
          GRAFIK ANALITIK INTERAKTIF
          ===================================================================== */}
      <ModernDashboardCharts
        domain={domain}
        outlets={data.outlets}
        outletUnifiedStats={data.outletUnifiedStats}
        examHistory={data.exams}
        practiceHistory={data.practice}
        legacyPractice={data.legacyPractice}
        selectedOutletCode={selectedOutletCode}
        onSelectOutletCode={onSelectOutletCode}
      />

      {/* =====================================================================
          TABEL PERFORMA SELURUH OUTLET
          ===================================================================== */}
      {(domain === 'semua' || domain === 'outlet') && (
        <section className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
                Performa Seluruh Outlet ({filteredTableOutlets.length} Cabang)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan skor Praktik Onboarding dan Ujian Kru per cabang. Klik baris untuk memfokuskan cakupan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Cari nama atau kode outlet..."
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-white border border-slate-200 text-base sm:text-xs outline-none focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/10 w-48"
                />
              </div>

              <HaraSelect
                value={tableStatusFilter}
                onChange={(val) => setTableStatusFilter(val as any)}
                options={[
                  { value: 'ALL', label: 'Semua Status' },
                  { value: 'Unggul', label: 'Unggul (≥85)' },
                  { value: 'Lulus', label: 'Lulus (70–84)' },
                  { value: 'Perlu Pembinaan', label: 'Perlu Pembinaan (<70)' },
                  { value: 'Belum Ada Data', label: 'Belum Ada Data' },
                ]}
                icon={<Filter size={12} />}
                compact
                className="w-[175px]"
              />

              <HaraSelect
                value={tableSort}
                onChange={(val) => setTableSort(val as any)}
                options={[
                  { value: 'score_desc', label: 'Urut: Skor Tertinggi' },
                  { value: 'score_asc', label: 'Urut: Skor Terendah' },
                  { value: 'sessions_desc', label: 'Urut: Sesi Terbanyak' },
                  { value: 'name_asc', label: 'Urut: Nama A–Z' },
                ]}
                compact
                className="w-[175px]"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-[460px] overflow-y-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold sticky top-0 z-10 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3">Nama Outlet</th>
                  <th className="py-2.5 px-3 text-center">Praktik Onboarding</th>
                  <th className="py-2.5 px-3 text-center">Ujian Kru</th>
                  <th className="py-2.5 px-3 text-center">Total Sesi</th>
                  <th className="py-2.5 px-3 text-center">Skor Gabungan</th>
                  <th className="py-2.5 px-3 text-center">Kelulusan</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTableOutlets.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      Tidak ada outlet yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredTableOutlets.map((o, idx) => (
                    <tr
                      key={o.kode}
                      onClick={() => onSelectOutletCode && onSelectOutletCode(o.kode)}
                      className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                        selectedOutletCode === o.kode ? 'bg-red-50/50' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono text-slate-400 tabular-nums">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{o.nama}</div>
                        <div className="text-[11px] font-mono text-slate-400">{o.kode}</div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                        {o.onboardingCount > 0 ? (
                          <span className="font-semibold text-slate-800">
                            {o.onboardingAvg} <span className="text-[11px] text-slate-400 font-normal">({o.onboardingCount}x)</span>
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                        {o.trainingCount > 0 ? (
                          <span className="font-semibold text-blue-700">
                            {o.trainingAvg} <span className="text-[11px] text-slate-400 font-normal">({o.trainingCount}x)</span>
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-medium text-slate-700 tabular-nums">
                        {o.totalSesi}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums">
                        <span
                          className={
                            o.totalSesi === 0
                              ? 'text-slate-300'
                              : o.compositeAvg >= 85
                              ? 'text-emerald-700'
                              : o.compositeAvg >= 70
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }
                        >
                          {o.totalSesi > 0 ? o.compositeAvg : '—'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-700">
                        {o.totalSesi > 0 ? `${o.kelulusanPct}%` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-xs font-semibold ${
                            o.status === 'Unggul'
                              ? 'text-emerald-700'
                              : o.status === 'Lulus'
                              ? 'text-amber-700'
                              : o.status === 'Perlu Pembinaan'
                              ? 'text-rose-700'
                              : 'text-slate-400'
                          }`}
                        >
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
