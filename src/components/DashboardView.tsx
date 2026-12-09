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
import { DataAnalyticsCard } from './analytics/DataAnalyticsCard';
import { HaraSelect } from './ui/HaraSelect';
import { getReadableOutletName, stripHaraPrefix } from '../lib/outletAutoCode';
import { canAccessTab, getAllowedDashboardDomains } from '../lib/rbac';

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
    const outlets = db.getTable<Outlet>('outlets');
    const allKru = db.getTable<Kru>('kru');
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
      const resolved = normalizeOutletKey(code || altName, outlets).toLowerCase();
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

    // Build complete unified stats for EVERY outlet (master outlets + any placement outlet present in records)
    const outletMap = new Map<string, { kode: string; nama: string }>();
    outlets.forEach((o) => {
      outletMap.set(o.kode_outlet, { kode: o.kode_outlet, nama: o.nama_outlet });
    });

    // Include any outlet referenced in practice/exams/kru not yet in master outlets
    const registerExtraOutlet = (raw?: string) => {
      if (!raw || !raw.trim()) return;
      const key = normalizeOutletKey(raw, outlets);
      if (!outletMap.has(key)) {
        outletMap.set(key, { kode: key, nama: getReadableOutletName(key, outlets) });
      }
    };
    allPractice.forEach((p) => registerExtraOutlet(p.outlet_penempatan || p.nama_outlet || p.kode_outlet));
    allExams.forEach((e) => registerExtraOutlet(e.kode_outlet));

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

    // Domain KPI summaries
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
    const openKeluhanCount = keluhan.filter((k) => k.status !== 'Selesai').length;
    const activeOjtCount = ojt.filter((o) => o.status_keseluruhan !== 'Lulus Bersertifikat').length;

    const evaluatedOutletsCount = outletUnifiedStats.filter((o) => o.totalSesi > 0).length;
    const remedialOutletsCount = outletUnifiedStats.filter((o) => o.totalSesi > 0 && o.compositeAvg < 70).length;
    const unggulOutletsCount = outletUnifiedStats.filter((o) => o.status === 'Unggul').length;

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

    const ojtV2CombinedAvg =
      lisanV2Count > 0 && praktikV2Count > 0
        ? Math.round(lisanV2Avg * 0.4 + praktikV2Avg * 0.6)
        : lisanV2Count > 0
        ? lisanV2Avg
        : praktikV2Avg;
    const deltaTcToOjt =
      onboardingTotalSesi > 0 && (lisanV2Count > 0 || praktikV2Count > 0)
        ? ojtV2CombinedAvg - onboardingAvgScore
        : null;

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
        openKeluhanCount,
        activeOjtCount,
        totalOutlets: outletUnifiedStats.length,
        evaluatedOutletsCount,
        remedialOutletsCount,
        unggulOutletsCount,
        lisanV2Count,
        lisanV2Avg,
        lisanV2Pass,
        praktikV2Count,
        praktikV2Avg,
        praktikV2Verified,
        ojtV2CombinedAvg,
        deltaTcToOjt,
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

  return (
    <div className="w-full max-w-full space-y-5 sm:space-y-6 overflow-x-clip">
      {/* Unified Header Banner with Explicit Domain Separation Tabs */}
      <PageHeaderBanner
        category="PUSAT ANALITIK DATA"
        title="Dashboard Operasional, Onboarding & Training"
        description={`Cakupan aktif: ${scopeLabel} · Ringkasan metrik disesuaikan dengan hak akses peran ${currentUser?.role || 'Staf'}.`}
        icon={<BarChart3 size={20} />}
        tabs={[
          { id: 'semua' as DashboardDomain, label: 'Semua Ringkasan', icon: Layers },
          { id: 'onboarding' as DashboardDomain, label: 'Onboarding (TC)', icon: GraduationCap, count: data.kpi.onboardingTotalSesi },
          { id: 'training' as DashboardDomain, label: 'Training & OJT', icon: Target, count: data.kpi.trainingTotalExams },
          { id: 'outlet' as DashboardDomain, label: 'Seluruh Outlet', icon: Store, count: data.kpi.totalOutlets },
        ].filter((t) => allowedDomains.includes(t.id))}
        activeTab={domain}
        onSelectTab={(id) => setDomain(id as DashboardDomain)}
      />

      {/* Consolidated Visual Data Analytics Card (Training Completion, Active Batches & All Outlets) */}
      {domain === 'semua' && (
        <DataAnalyticsCard
          scopeLabel={scopeLabel}
          trainingPassRate={data.kpi.trainingPassRate}
          trainingTotalExams={data.kpi.trainingTotalExams}
          trainingAvgScore={data.kpi.trainingAvgScore}
          ojtTotal={data.ojt.length}
          ojtCompleted={data.ojt.length - data.kpi.activeOjtCount}
          tnaTotal={data.tna.length}
          tnaResolved={data.tna.length - data.kpi.openTnaCount}
          batches={data.allBatches}
          onboardingAvgScore={data.kpi.onboardingAvgScore}
          onboardingPassRate={data.kpi.onboardingPassRate}
          onboardingTotalSesi={data.kpi.onboardingTotalSesi}
          stopwatchRate={data.kpi.stopwatchRate}
          outletStats={data.outletUnifiedStats}
          onSwitchDomain={(next) => setDomain(next)}
        />
      )}

      {/* =====================================================================
          KPI CARDS — EXPLICITLY GROUPED BY DOMAIN
          ===================================================================== */}
      {domain === 'semua' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Card Group 1: Onboarding */}
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#96171B] uppercase tracking-wider">
                <GraduationCap size={14} /> Onboarding (TC)
              </span>
              {canAccessTab(currentUser?.role, 'kurikulum-onboarding') && (
                <button
                  type="button"
                  onClick={() => onNavigate('kurikulum-onboarding')}
                  className="text-[11px] font-semibold text-slate-500 hover:text-[#96171B] inline-flex items-center gap-1 cursor-pointer"
                >
                  Buka <ArrowRight size={12} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-red-50/60 border border-red-100">
                <div className="text-[11px] text-slate-500 font-medium">Rata-rata SOP</div>
                <div className="text-2xl font-black font-mono text-[#96171B] tabular-nums mt-0.5">
                  {data.kpi.onboardingAvgScore}
                </div>
                <div className="text-[10.5px] text-slate-500">KKM 70 · {data.kpi.onboardingPassRate}% lulus</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">Total Praktik</div>
                <div className="text-2xl font-black font-mono text-slate-900 tabular-nums mt-0.5">
                  {data.kpi.onboardingTotalSesi}
                </div>
                <div className="text-[10.5px] text-slate-500">{data.allBatches.length} batch · {data.kpi.totalBatchParticipants} peserta</div>
              </div>
            </div>
          </div>

          {/* Card Group 2: Training */}
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                <Target size={14} /> Training &amp; OJT
              </span>
              {canAccessTab(currentUser?.role, 'evaluasi-kompetensi') && (
                <button
                  type="button"
                  onClick={() => onNavigate('evaluasi-kompetensi')}
                  className="text-[11px] font-semibold text-slate-500 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  Buka <ArrowRight size={12} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100">
                <div className="text-[11px] text-slate-500 font-medium">Rata-rata Ujian</div>
                <div className="text-2xl font-black font-mono text-blue-700 tabular-nums mt-0.5">
                  {data.kpi.trainingAvgScore}
                </div>
                <div className="text-[10.5px] text-slate-500">{data.kpi.trainingTotalExams} ujian · {data.kpi.trainingPassRate}% lulus</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">OJT &amp; TNA Aktif</div>
                <div className="text-2xl font-black font-mono text-slate-900 tabular-nums mt-0.5">
                  {data.kpi.activeOjtCount + data.kpi.openTnaCount}
                </div>
                <div className="text-[10.5px] text-slate-500">{data.kpi.activeOjtCount} OJT · {data.kpi.openTnaCount} TNA</div>
              </div>
            </div>
          </div>

          {/* Card Group 3: Seluruh Outlet */}
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                <Store size={14} /> Cakupan Outlet
              </span>
              <button
                type="button"
                onClick={() => setDomain('outlet')}
                className="text-[11px] font-semibold text-slate-500 hover:text-emerald-700 inline-flex items-center gap-1 cursor-pointer"
              >
                Semua Outlet <ArrowRight size={12} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <div className="text-[11px] text-slate-500 font-medium">Total Outlet</div>
                <div className="text-2xl font-black font-mono text-emerald-700 tabular-nums mt-0.5">
                  {data.kpi.totalOutlets}
                </div>
                <div className="text-[10.5px] text-slate-500">{data.kpi.evaluatedOutletsCount} sudah dievaluasi</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-100">
                <div className="text-[11px] text-slate-500 font-medium">Perlu Pembinaan</div>
                <div className="text-2xl font-black font-mono text-amber-800 tabular-nums mt-0.5">
                  {data.kpi.remedialOutletsCount}
                </div>
                <div className="text-[10.5px] text-slate-500">{data.kpi.unggulOutletsCount} outlet unggul (≥85)</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          RINGKASAN EFEKTIVITAS TC → OJT V2 & AKSI CEPAT DOKUMEN
          ===================================================================== */}
      {(domain === 'semua' || domain === 'training' || domain === 'onboarding') && (
        <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-red-50 border border-red-200/70 text-[#96171B] flex items-center justify-center shrink-0">
                <GitCompareArrows size={16} />
              </div>
              <div>
                <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                  Retensi Efektivitas Training: Onboarding (TC) → OJT Cabang v2
                </h3>
                <p className="text-xs text-slate-500">
                  Perbandingan langsung skor kelas Training Center terhadap Uji Lisan 38 Topik &amp; Praktik 97 Item di outlet.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canAccessTab(currentUser?.role, 'efektivitas-training') && (
                <button
                  type="button"
                  onClick={() => onNavigate('efektivitas-training')}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <span>Efektivitas v2</span>
                  <ArrowRight size={13} />
                </button>
              )}
              {canAccessTab(currentUser?.role, 'laporan-resmi') && (
                <button
                  type="button"
                  onClick={() => onNavigate('laporan-resmi')}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <FileCheck size={13} />
                  <span>Unduh Rapor &amp; Sertifikat</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-red-50/50 border border-red-100">
              <div className="text-[11px] font-semibold text-slate-500">Praktik Onboarding (TC)</div>
              <div className="text-2xl font-black font-mono text-[#96171B] tabular-nums mt-0.5">
                {data.kpi.onboardingAvgScore}
              </div>
              <div className="text-[10.5px] text-slate-500">{data.kpi.onboardingTotalSesi} sesi · {data.kpi.onboardingPassRate}% lulus</div>
            </div>

            <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
              <div className="text-[11px] font-semibold text-slate-500">Uji Lisan SOP v2</div>
              <div className="text-2xl font-black font-mono text-blue-700 tabular-nums mt-0.5">
                {data.kpi.lisanV2Count > 0 ? `${data.kpi.lisanV2Avg}%` : '—'}
              </div>
              <div className="text-[10.5px] text-slate-500">
                {data.kpi.lisanV2Count} lembar · {data.kpi.lisanV2Pass} lulus (≥75%)
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100">
              <div className="text-[11px] font-semibold text-slate-500">Praktik OJT 97 Item</div>
              <div className="text-2xl font-black font-mono text-emerald-700 tabular-nums mt-0.5">
                {data.kpi.praktikV2Count > 0 ? `${data.kpi.praktikV2Avg}%` : '—'}
              </div>
              <div className="text-[10.5px] text-slate-500">
                {data.kpi.praktikV2Count} formulir · {data.kpi.praktikV2Verified} terverifikasi
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[11px] font-semibold text-slate-500">Delta Retensi (OJT − TC)</div>
              <div
                className={`text-2xl font-black font-mono tabular-nums mt-0.5 ${
                  data.kpi.deltaTcToOjt === null
                    ? 'text-slate-400'
                    : data.kpi.deltaTcToOjt >= 0
                    ? 'text-emerald-700'
                    : data.kpi.deltaTcToOjt >= -8
                    ? 'text-amber-700'
                    : 'text-rose-700'
                }`}
              >
                {data.kpi.deltaTcToOjt === null
                  ? '—'
                  : `${data.kpi.deltaTcToOjt > 0 ? '+' : ''}${data.kpi.deltaTcToOjt}`}
              </div>
              <div className="text-[10.5px] text-slate-500">
                {data.kpi.deltaTcToOjt === null
                  ? 'Lengkapi evaluasi OJT v2'
                  : data.kpi.deltaTcToOjt >= 0
                  ? 'Transfer ilmu meningkat'
                  : 'Pantau retensi cabang'}
              </div>
            </div>
          </div>
        </section>
      )}

      {domain === 'onboarding' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Rata-rata Praktik SOP</span>
              <Award size={15} className="text-[#96171B]" />
            </div>
            <div className="text-3xl font-black font-mono text-[#96171B] mt-1.5 tabular-nums">{data.kpi.onboardingAvgScore}</div>
            <div className="text-[11px] text-slate-500 mt-1">Skala 0–100 (50/30/20 · KKM 70)</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Tingkat Kelulusan</span>
              <CheckCircle2 size={15} className="text-emerald-600" />
            </div>
            <div className="text-3xl font-black font-mono text-emerald-700 mt-1.5 tabular-nums">{data.kpi.onboardingPassRate}%</div>
            <div className="text-[11px] text-slate-500 mt-1">Dari {data.kpi.onboardingTotalSesi} sesi uji praktik</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Kepatuhan Stopwatch</span>
              <Clock size={15} className="text-amber-600" />
            </div>
            <div className="text-3xl font-black font-mono text-amber-700 mt-1.5 tabular-nums">{data.kpi.stopwatchRate}%</div>
            <div className="text-[11px] text-slate-500 mt-1">Sesuai target durasi baku SOS</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Batch &amp; Peserta</span>
              <Users size={15} className="text-slate-600" />
            </div>
            <div className="text-3xl font-black font-mono text-slate-900 mt-1.5 tabular-nums">{data.allBatches.length}</div>
            <div className="text-[11px] text-slate-500 mt-1">{data.kpi.activeBatchesCount} berjalan · {data.kpi.totalBatchParticipants} kru</div>
          </div>
        </div>
      )}

      {domain === 'training' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Rata-rata Ujian Kru</span>
              <BookOpen size={15} className="text-blue-600" />
            </div>
            <div className="text-3xl font-black font-mono text-blue-700 mt-1.5 tabular-nums">{data.kpi.trainingAvgScore}</div>
            <div className="text-[11px] text-slate-500 mt-1">{data.kpi.trainingTotalExams} lembar ujian dinilai</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Kelulusan Ujian</span>
              <CheckCircle2 size={15} className="text-emerald-600" />
            </div>
            <div className="text-3xl font-black font-mono text-emerald-700 mt-1.5 tabular-nums">{data.kpi.trainingPassRate}%</div>
            <div className="text-[11px] text-slate-500 mt-1">Ambang batas KKM 70</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Program OJT 30 Hari</span>
              <ClipboardCheck size={15} className="text-amber-600" />
            </div>
            <div className="text-3xl font-black font-mono text-slate-900 mt-1.5 tabular-nums">{data.ojt.length}</div>
            <div className="text-[11px] text-slate-500 mt-1">{data.kpi.activeOjtCount} masih berjalan</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>TNA &amp; Keluhan Terbuka</span>
              <AlertTriangle size={15} className="text-rose-600" />
            </div>
            <div className="text-3xl font-black font-mono text-rose-700 mt-1.5 tabular-nums">
              {data.kpi.openTnaCount + data.kpi.openKeluhanCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">{data.kpi.openTnaCount} TNA · {data.kpi.openKeluhanCount} keluhan</div>
          </div>
        </div>
      )}

      {domain === 'outlet' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="text-xs text-slate-500 font-semibold">Total Outlet Terdaftar</div>
            <div className="text-3xl font-black font-mono text-slate-900 mt-1.5 tabular-nums">{data.kpi.totalOutlets}</div>
            <div className="text-[11px] text-slate-500 mt-1">Semua cabang tampil di grafik &amp; tabel</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="text-xs text-slate-500 font-semibold">Sudah Dievaluasi</div>
            <div className="text-3xl font-black font-mono text-blue-700 mt-1.5 tabular-nums">{data.kpi.evaluatedOutletsCount}</div>
            <div className="text-[11px] text-slate-500 mt-1">
              {data.kpi.totalOutlets > 0 ? Math.round((data.kpi.evaluatedOutletsCount / data.kpi.totalOutlets) * 100) : 0}% cakupan jaringan
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="text-xs text-slate-500 font-semibold">Outlet Unggul (≥85)</div>
            <div className="text-3xl font-black font-mono text-emerald-700 mt-1.5 tabular-nums">{data.kpi.unggulOutletsCount}</div>
            <div className="text-[11px] text-slate-500 mt-1">Siap operasional optimal</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="text-xs text-slate-500 font-semibold">Perlu Pembinaan (&lt;70)</div>
            <div className="text-3xl font-black font-mono text-rose-700 mt-1.5 tabular-nums">{data.kpi.remedialOutletsCount}</div>
            <div className="text-[11px] text-slate-500 mt-1">Prioritas kunjungan &amp; coaching</div>
          </div>
        </div>
      )}

      {/* =====================================================================
          INTERACTIVE DATA-ANALYST CHARTS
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
          MATRIKS SKOR SELURUH OUTLET (ZERO TRUNCATION — SUPPORTS 100+ OUTLETS)
          ===================================================================== */}
      {(domain === 'semua' || domain === 'outlet') && (
        <section className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-['Outfit'] font-bold text-sm sm:text-base text-slate-900">
                Tabel Matriks Seluruh Outlet ({filteredTableOutlets.length} Cabang)
              </h3>
              <p className="text-xs text-slate-500">
                Perbandingan langsung skor Onboarding vs Training pada setiap outlet. Klik baris outlet untuk memfokuskan seluruh dashboard.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Cari nama/kode outlet..."
                  className="pl-7 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none focus:bg-white focus:border-[#96171B] w-44"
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

          <div className="overflow-x-auto max-h-[460px] overflow-y-auto rounded-xl border border-slate-100">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10.5px] font-bold sticky top-0 z-10 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Nama Outlet</th>
                  <th className="py-2.5 px-3 text-center">Onboarding (SOP)</th>
                  <th className="py-2.5 px-3 text-center">Training (Ujian)</th>
                  <th className="py-2.5 px-3 text-center">Total Sesi</th>
                  <th className="py-2.5 px-3 text-center">Skor Gabungan</th>
                  <th className="py-2.5 px-3 text-center">Kelulusan</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTableOutlets.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      Tidak ada outlet yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredTableOutlets.map((o, idx) => (
                    <tr
                      key={o.kode}
                      onClick={() => onSelectOutletCode && onSelectOutletCode(o.kode)}
                      className={`hover:bg-red-50/40 transition-colors cursor-pointer ${
                        selectedOutletCode === o.kode ? 'bg-red-50/70' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono text-slate-400 tabular-nums">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{o.nama}</div>
                        <div className="text-[10px] font-mono text-slate-400">{o.kode}</div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                        {o.onboardingCount > 0 ? (
                          <span className="font-bold text-slate-800">
                            {o.onboardingAvg} <span className="text-[10px] text-slate-400 font-normal">({o.onboardingCount}x)</span>
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                        {o.trainingCount > 0 ? (
                          <span className="font-bold text-blue-700">
                            {o.trainingAvg} <span className="text-[10px] text-slate-400 font-normal">({o.trainingCount}x)</span>
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700 tabular-nums">
                        {o.totalSesi}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-black tabular-nums">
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
                          className={`inline-flex px-2 py-0.5 rounded-lg text-[10.5px] font-bold border ${
                            o.status === 'Unggul'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : o.status === 'Lulus'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : o.status === 'Perlu Pembinaan'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-slate-50 text-slate-400 border-slate-200'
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
