import React, { useMemo, useState, useEffect } from 'react';
import {
  Store,
  AlertTriangle,
  ClipboardCheck,
  Search,
  ArrowRight,
  Filter,
  FileCheck,
  Copy,
  Check,
} from 'lucide-react';
import { db } from '../lib/storage';
import {
  Outlet,
  Kru,
  TNA,
  KartuKeluhan,
  HasilUjianKruMingguan,
  PenilaianPraktikOnboardingProduk,
  PenilaianPraktik,
  OJTCrewMonitoringRecord,
  UjiLisanV2Record,
  PraktikOJTV2Record,
  AppUser,
} from '../types';
import { NavTab } from './Sidebar';
import {
  ModernDashboardCharts,
  DashboardDomain,
  OutletUnifiedStat,
} from './analytics/ModernDashboardCharts';
import {
  OutletHealthMapCard,
  MappedOutletNode,
} from './dashboard/OutletHealthMapCard';
import { DetailDrawer } from './ui/DetailDrawer';
import { OFFICIAL_HARA_LOGO_SRC } from './HaraLogo';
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

type CommandLens = 'jaringan' | 'tc' | 'ojt';

interface CrewPipelineRow {
  key: string;
  nama: string;
  kodeOutlet: string;
  namaOutlet: string;
  tcAvg: number | null;
  tcSessions: number;
  criticalFails: number;
  oralPct: number | null;
  oralDecision: string | null;
  praktikOjtPct: number | null;
  praktikOjtVerified: boolean;
  statusLabel: string;
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral';
}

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

const TONE_BADGE_CLASS: Record<'success' | 'info' | 'warning' | 'danger' | 'neutral', string> = {
  success: 'bg-emerald-50 text-[#047857] border-emerald-200',
  info: 'bg-[#f4eee6] text-[#1f1a17] border-black/10',
  warning: 'bg-amber-50 text-[#b45309] border-amber-200',
  danger: 'bg-red-50 text-[#dc2626] border-red-200',
  neutral: 'bg-black/5 text-black/70 border-black/10',
};

const mapLensToDomain = (lens: CommandLens): DashboardDomain => {
  if (lens === 'tc') return 'onboarding';
  if (lens === 'ojt') return 'training';
  return 'semua';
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
  const [lens, setLens] = useState<CommandLens>('jaringan');
  const [tableSearch, setTableSearch] = useState('');
  const [tableStatusFilter, setTableStatusFilter] = useState<
    'ALL' | 'Unggul' | 'Lulus' | 'Perlu Pembinaan' | 'Belum Ada Data'
  >('ALL');
  const [tableSort, setTableSort] = useState<
    'score_desc' | 'score_asc' | 'sessions_desc' | 'name_asc'
  >('score_desc');
  const [pipelineSearch, setPipelineSearch] = useState('');
  const [inspectedOutlet, setInspectedOutlet] = useState<MappedOutletNode | null>(null);
  const [inspectedCrew, setInspectedCrew] = useState<CrewPipelineRow | null>(null);
  const [copiedPhone, setCopiedPhone] = useState(false);

  const chartDomain: DashboardDomain = useMemo(() => {
    const mapped = mapLensToDomain(lens);
    if (allowedDomains.includes(mapped)) return mapped;
    return allowedDomains[0] || 'semua';
  }, [lens, allowedDomains]);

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
    const allPractice = db.getTable<PenilaianPraktikOnboardingProduk>(
      'penilaian_praktik_onboarding_produk'
    );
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

    const openTnaByOutlet: Record<string, number> = {};
    allTna.forEach((t) => {
      if (t.status === 'Selesai') return;
      const code = normalizeOutletKey(t.kode_outlet, outlets).toUpperCase();
      openTnaByOutlet[code] = (openTnaByOutlet[code] || 0) + 1;
    });

    const ojtCountByOutlet: Record<string, number> = {};
    allOjt.forEach((o) => {
      const code = normalizeOutletKey(o.kode_outlet, outlets).toUpperCase();
      ojtCountByOutlet[code] = (ojtCountByOutlet[code] || 0) + 1;
    });

    const outletMap = new Map<string, { kode: string; nama: string }>();
    outlets.forEach((o) => {
      outletMap.set(o.kode_outlet, { kode: o.kode_outlet, nama: o.nama_outlet });
    });

    const outletUnifiedStats: OutletUnifiedStat[] = Array.from(outletMap.values()).map((o) => {
      const codeLow = o.kode.toLowerCase();

      const onbItems = allPractice.filter(
        (p) =>
          normalizeOutletKey(p.outlet_penempatan || p.nama_outlet || p.kode_outlet, outlets).toLowerCase() ===
          codeLow
      );
      const legItems = allLegacyPractice.filter(
        (p) => normalizeOutletKey(p.kode_outlet, outlets).toLowerCase() === codeLow
      );
      const onbScores = [
        ...onbItems.map((p) => ({
          sc: Number(p.skor_akhir || 0),
          pass: Number(p.skor_akhir || 0) >= 70 && !p.gagal_titik_kritis,
        })),
        ...legItems.map((p) => ({
          sc: Number(p.skor_akhir || 0),
          pass: Number(p.skor_akhir || 0) >= 70,
        })),
      ];

      const trnItems = allExams.filter(
        (e) => normalizeOutletKey(e.kode_outlet, outlets).toLowerCase() === codeLow
      );
      const trnScores = trnItems.map((e) => ({
        sc: Number(e.skor_akhir_komposit || 0),
        pass: Number(e.skor_akhir_komposit || 0) >= 70,
      }));

      const onboardingCount = onbScores.length;
      const onboardingAvg =
        onboardingCount > 0
          ? Math.round(onbScores.reduce((a, x) => a + x.sc, 0) / onboardingCount)
          : 0;
      const onboardingPassPct =
        onboardingCount > 0
          ? Math.round((onbScores.filter((x) => x.pass).length / onboardingCount) * 100)
          : 0;

      const trainingCount = trnScores.length;
      const trainingAvg =
        trainingCount > 0
          ? Math.round(trnScores.reduce((a, x) => a + x.sc, 0) / trainingCount)
          : 0;
      const trainingPassPct =
        trainingCount > 0
          ? Math.round((trnScores.filter((x) => x.pass).length / trainingCount) * 100)
          : 0;

      const allCombined = [...onbScores, ...trnScores];
      const totalSesi = allCombined.length;
      const compositeAvg =
        totalSesi > 0
          ? Math.round(allCombined.reduce((a, x) => a + x.sc, 0) / totalSesi)
          : 0;
      const kelulusanPct =
        totalSesi > 0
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
    const onboardingAvgScore =
      onboardingTotalSesi > 0
        ? Math.round(
            (practice.reduce((a, p) => a + Number(p.skor_akhir || 0), 0) +
              legacyPractice.reduce((a, p) => a + Number(p.skor_akhir || 0), 0)) /
              onboardingTotalSesi
          )
        : 0;
    const onboardingPassCount =
      practice.filter((p) => Number(p.skor_akhir || 0) >= 70 && !p.gagal_titik_kritis).length +
      legacyPractice.filter((p) => Number(p.skor_akhir || 0) >= 70).length;
    const onboardingPassRate =
      onboardingTotalSesi > 0 ? Math.round((onboardingPassCount / onboardingTotalSesi) * 100) : 0;
    const activeBatchesCount = allBatches.filter((b) => b.status === 'Berjalan').length;
    const totalBatchParticipants = allBatches.reduce((a, b) => a + (b.peserta?.length || 0), 0);
    const stopwatchOnTimeCount = practice.filter(
      (p) => (p.waktu_detik ?? p.durasi_detik ?? 0) <= (p.target_detik ?? p.standar_durasi_detik ?? 99999)
    ).length;
    const stopwatchRate =
      practice.length > 0 ? Math.round((stopwatchOnTimeCount / practice.length) * 100) : 0;

    const trainingTotalExams = exams.length;
    const trainingAvgScore =
      trainingTotalExams > 0
        ? Math.round(
            exams.reduce((a, e) => a + Number(e.skor_akhir_komposit || 0), 0) / trainingTotalExams
          )
        : 0;
    const trainingPassRate =
      trainingTotalExams > 0
        ? Math.round(
            (exams.filter((e) => Number(e.skor_akhir_komposit || 0) >= 70).length /
              trainingTotalExams) *
              100
          )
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
    const missingPicCount = outlets.filter((o) => !(o.kepala_outlet || '').trim()).length;

    const lisanV2Count = ujiLisanV2.length;
    const lisanV2Avg =
      lisanV2Count > 0
        ? Math.round(ujiLisanV2.reduce((a, u) => a + Number(u.nilai_persen || 0), 0) / lisanV2Count)
        : 0;
    const lisanV2Pass = ujiLisanV2.filter((u) => u.keputusan === 'LULUS').length;

    const praktikV2Count = praktikOjtV2.length;
    const praktikV2Avg =
      praktikV2Count > 0
        ? Math.round(
            praktikOjtV2.reduce((a, p) => a + Number(p.capaian_persen || 0), 0) / praktikV2Count
          )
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

    // Cross-Stage Crew Pipeline (Live Data Only)
    const crewMap = new Map<
      string,
      {
        nama: string;
        kodeOutlet: string;
        tcSum: number;
        tcSessions: number;
        criticalFails: number;
        oralPct: number | null;
        oralDecision: string | null;
        praktikOjtPct: number | null;
        praktikOjtVerified: boolean;
      }
    >();

    const ensureCrew = (rawName: string, rawOutlet?: string) => {
      const nama = rawName.trim();
      const key = nama.toLowerCase();
      if (!crewMap.has(key)) {
        crewMap.set(key, {
          nama,
          kodeOutlet: normalizeOutletKey(rawOutlet, rawOutlets),
          tcSum: 0,
          tcSessions: 0,
          criticalFails: 0,
          oralPct: null,
          oralDecision: null,
          praktikOjtPct: null,
          praktikOjtVerified: false,
        });
      }
      return crewMap.get(key)!;
    };

    practice.forEach((p) => {
      if (!p.nama_kru?.trim()) return;
      const row = ensureCrew(p.nama_kru, p.outlet_penempatan || p.kode_outlet || p.nama_outlet);
      row.tcSum += Number(p.skor_akhir || 0);
      row.tcSessions += 1;
      if (p.gagal_titik_kritis) row.criticalFails += 1;
    });

    ujiLisanV2.forEach((u) => {
      if (!u.nama_kru?.trim()) return;
      const row = ensureCrew(u.nama_kru, u.kode_outlet || u.nama_outlet);
      row.oralPct = Number(u.nilai_persen || 0);
      row.oralDecision = u.keputusan || null;
    });

    praktikOjtV2.forEach((p) => {
      if (!p.nama_kru?.trim()) return;
      const row = ensureCrew(p.nama_kru, p.kode_outlet || p.nama_outlet);
      row.praktikOjtPct = Number(p.capaian_persen || 0);
      row.praktikOjtVerified = p.verifikasi_status === 'Terverifikasi';
    });

    const crewPipeline: CrewPipelineRow[] = Array.from(crewMap.entries())
      .map(([key, c]) => {
        const tcAvg = c.tcSessions > 0 ? Math.round(c.tcSum / c.tcSessions) : null;
        let statusLabel = 'Proses TC';
        let tone: CrewPipelineRow['tone'] = 'neutral';

        if (c.oralDecision && c.oralDecision !== 'LULUS') {
          statusLabel = 'Remedial Lisan';
          tone = 'danger';
        } else if (c.criticalFails > 0 || (tcAvg !== null && tcAvg < 70)) {
          statusLabel = 'Pembinaan TC';
          tone = 'warning';
        } else if (c.praktikOjtPct !== null && c.praktikOjtPct >= 75 && c.praktikOjtVerified) {
          statusLabel = 'Lulus Terverifikasi';
          tone = 'success';
        } else if (c.praktikOjtPct !== null && c.praktikOjtPct >= 75) {
          statusLabel = 'Menunggu Verifikasi';
          tone = 'info';
        } else if (c.oralPct !== null && c.oralPct >= EVALUATION_STANDARDS.ujiLisanV2.passingPercent) {
          statusLabel = 'Lanjut Praktik OJT';
          tone = 'info';
        } else if (tcAvg !== null && tcAvg >= 70) {
          statusLabel = 'Menunggu Uji Lisan';
          tone = 'warning';
        }

        return {
          key,
          nama: c.nama,
          kodeOutlet: c.kodeOutlet,
          namaOutlet: getReadableOutletName(c.kodeOutlet, outlets),
          tcAvg,
          tcSessions: c.tcSessions,
          criticalFails: c.criticalFails,
          oralPct: c.oralPct,
          oralDecision: c.oralDecision,
          praktikOjtPct: c.praktikOjtPct,
          praktikOjtVerified: c.praktikOjtVerified,
          statusLabel,
          tone,
        };
      })
      .sort((a, b) => {
        const scoreA = (a.oralPct !== null ? 2 : 0) + (a.praktikOjtPct !== null ? 3 : 0) + (a.tcAvg !== null ? 1 : 0);
        const scoreB = (b.oralPct !== null ? 2 : 0) + (b.praktikOjtPct !== null ? 3 : 0) + (b.tcAvg !== null ? 1 : 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return a.nama.localeCompare(b.nama, 'id');
      });

    // Action Queues
    const remedialOnboardingCrew = crewPipeline
      .filter((c) => c.tcSessions > 0 && ((c.tcAvg ?? 0) < 70 || c.criticalFails > 0))
      .sort((a, b) => (a.tcAvg ?? 0) - (b.tcAvg ?? 0))
      .slice(0, 6);

    const pendingOjtEvalCrew = crewPipeline
      .filter((c) => c.tcSessions > 0 && (c.oralPct === null || c.praktikOjtPct === null))
      .slice(0, 6);
    const pendingOjtEvalTotal = crewPipeline.filter(
      (c) => c.tcSessions > 0 && (c.oralPct === null || c.praktikOjtPct === null)
    ).length;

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
      openTnaByOutlet,
      ojtCountByOutlet,
      outletUnifiedStats,
      crewPipeline,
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
        missingPicCount,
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

  const filteredCrewPipeline = useMemo(() => {
    const q = pipelineSearch.trim().toLowerCase();
    const list = !q
      ? data.crewPipeline
      : data.crewPipeline.filter((c) =>
          `${c.nama} ${c.namaOutlet} ${c.kodeOutlet} ${c.statusLabel}`.toLowerCase().includes(q)
        );
    return list.slice(0, 12);
  }, [data.crewPipeline, pipelineSearch]);

  const firstName = (currentUser?.nama || 'Trainer').split(' ')[0];
  const ojtCompletionPct =
    data.ojt.length > 0 ? Math.round((data.kpi.completedOjtCount / data.ojt.length) * 100) : 0;
  const tnaResolutionPct =
    data.tna.length > 0 ? Math.round((data.kpi.resolvedTnaCount / data.tna.length) * 100) : 0;
  const totalOutletSafe = Math.max(data.kpi.totalOutlets, 1);

  const kpiCards = useMemo(() => {
    if (lens === 'tc') {
      return [
        {
          title: 'Total Sesi Uji TC',
          badge: `${data.allBatches.length} Batch`,
          tone: 'info' as const,
          val: `${data.kpi.onboardingTotalSesi}`,
          suffix: 'sesi',
          sub: `${data.kpi.activeBatchesCount} batch berjalan · ${data.kpi.totalBatchParticipants} kru`,
          actionLabel: 'Buka Praktik Onboarding',
          target: 'kurikulum-onboarding' as NavTab,
        },
        {
          title: 'Rata-rata 50/30/20',
          badge: `${data.kpi.onboardingPassRate}% Lulus`,
          tone: data.kpi.onboardingPassRate >= 80 ? ('success' as const) : ('warning' as const),
          val: `${data.kpi.onboardingAvgScore}`,
          suffix: '/100',
          sub: 'Ambang kelulusan KKM 70 tanpa gagal kritis',
          actionLabel: 'Lihat Analitik TC',
          target: 'kurikulum-onboarding' as NavTab,
        },
        {
          title: 'Ketepatan Stopwatch',
          badge: data.kpi.stopwatchRate >= 70 ? 'Terkendali' : 'Perlu Fokus',
          tone: data.kpi.stopwatchRate >= 70 ? ('success' as const) : ('warning' as const),
          val: `${data.kpi.stopwatchRate}%`,
          suffix: '',
          sub: 'Sesi selesai sesuai standar durasi SOP',
          actionLabel: 'Buka Pembagi Tugas',
          target: 'kurikulum-onboarding' as NavTab,
        },
        {
          title: 'Kru Perlu Remedial',
          badge: data.actionQueues.remedialOnboardingCrew.length > 0 ? 'Tindak Lanjut' : 'Aman',
          tone: data.actionQueues.remedialOnboardingCrew.length > 0 ? ('danger' as const) : ('success' as const),
          val: `${data.actionQueues.remedialOnboardingCrew.length}`,
          suffix: 'kru',
          sub: 'Skor < 70 atau terkena gagal titik kritis',
          actionLabel: 'Nilai Ulang di TC',
          target: 'kurikulum-onboarding' as NavTab,
        },
      ];
    }

    if (lens === 'ojt') {
      return [
        {
          title: 'Baseline Praktik TC',
          badge: `${data.kpi.onboardingTotalSesi} Sesi`,
          tone: 'success' as const,
          val: `${data.kpi.onboardingAvgScore}`,
          suffix: '/100',
          sub: 'Nilai awal lulus kelas Training Center',
          actionLabel: 'Buka Onboarding',
          target: 'kurikulum-onboarding' as NavTab,
        },
        {
          title: 'Uji Lisan SOP (Trainer)',
          badge: `${data.kpi.lisanV2Pass}/${data.kpi.lisanV2Count} Lulus`,
          tone: data.kpi.lisanV2Avg >= EVALUATION_STANDARDS.ujiLisanV2.passingPercent ? ('success' as const) : ('warning' as const),
          val: data.kpi.lisanV2Count > 0 ? `${data.kpi.lisanV2Avg}%` : '—',
          suffix: '',
          sub: `Standar lulus ≥ ${EVALUATION_STANDARDS.ujiLisanV2.passingPercent}%`,
          actionLabel: 'Buka Uji Lisan',
          target: 'efektivitas-training' as NavTab,
        },
        {
          title: 'Praktik Outlet (97 Item)',
          badge: data.kpi.praktikV2PendingVerify > 0 ? `${data.kpi.praktikV2PendingVerify} Pending` : 'Terverifikasi',
          tone: 'info' as const,
          val: data.kpi.praktikV2Count > 0 ? `${data.kpi.praktikV2Avg}%` : '—',
          suffix: '',
          sub: `${data.kpi.praktikV2Verified} dari ${data.kpi.praktikV2Count} terverifikasi KO/SPV`,
          actionLabel: 'Buka Efektivitas',
          target: 'efektivitas-training' as NavTab,
        },
        {
          title: 'TNA & Keluhan Aktif',
          badge: `${data.kpi.resolvedTnaCount}/${data.tna.length} Tuntas`,
          tone: data.kpi.openTnaCount + data.kpi.openKeluhanCount > 0 ? ('warning' as const) : ('success' as const),
          val: `${data.kpi.openTnaCount + data.kpi.openKeluhanCount}`,
          suffix: 'tiket',
          sub: `${data.kpi.openTnaCount} TNA · ${data.kpi.openKeluhanCount} keluhan terbuka`,
          actionLabel: 'Kelola TNA',
          target: 'tna-rencana' as NavTab,
        },
      ];
    }

    return [
      {
        title: 'Outlet Aktif (HC-xxx)',
        badge: data.kpi.missingPicCount > 0 ? `${data.kpi.missingPicCount} Tanpa PIC` : 'Lengkap',
        tone: data.kpi.missingPicCount > 0 ? ('warning' as const) : ('success' as const),
        val: `${data.kpi.totalOutlets}`,
        suffix: 'cabang',
        sub: `${data.kpi.evaluatedOutletsCount} sudah dievaluasi · ${data.kpi.unggulOutletsCount} unggul`,
        actionLabel: 'Kelola Master Outlet',
        target: 'master' as NavTab,
      },
      {
        title: 'Praktik Onboarding TC',
        badge: `${data.kpi.onboardingPassRate}% Lulus`,
        tone: data.kpi.onboardingPassRate >= 80 ? ('success' as const) : ('warning' as const),
        val: `${data.kpi.onboardingAvgScore}`,
        suffix: '/100',
        sub: `${data.kpi.onboardingTotalSesi} sesi uji · ${data.allBatches.length} batch aktif`,
        actionLabel: 'Buka Praktik Onboarding',
        target: 'kurikulum-onboarding' as NavTab,
      },
      {
        title: 'Efektivitas & OJT Cabang',
        badge: `${data.kpi.lisanV2Count} Lisan · ${data.kpi.praktikV2Count} OJT`,
        tone: 'info' as const,
        val: data.kpi.lisanV2Count + data.kpi.praktikV2Count > 0 ? `${data.kpi.ojtV2CombinedAvg}%` : '—',
        suffix: '',
        sub:
          data.kpi.deltaTcToOjt !== null
            ? `Delta Outlet − TC: ${data.kpi.deltaTcToOjt > 0 ? '+' : ''}${data.kpi.deltaTcToOjt} poin`
            : data.kpi.retentionInfo.label,
        actionLabel: 'Buka Efektivitas Training',
        target: 'efektivitas-training' as NavTab,
      },
      {
        title: 'Ujian Kru & Pembinaan',
        badge: `${data.kpi.trainingPassRate}% Lulus`,
        tone: data.kpi.remedialOutletsCount > 0 ? ('danger' as const) : ('success' as const),
        val: `${data.kpi.trainingAvgScore}`,
        suffix: '/100',
        sub: `${data.kpi.trainingTotalExams} ujian · ${data.kpi.openTnaCount} TNA · ${data.kpi.activeOjtCount} OJT`,
        actionLabel: 'Buka Evaluasi & Ujian',
        target: 'evaluasi-kompetensi' as NavTab,
      },
    ];
  }, [lens, data]);

  const handleCopyPhone = (phone: string) => {
    if (!phone) return;
    navigator.clipboard?.writeText(phone).then(() => {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 1800);
    });
  };

  return (
    <div className="w-full max-w-full space-y-6 overflow-x-clip">
      {/* =====================================================================
          HERO GREETING BANNER + 3-LENS SWITCHER
          ===================================================================== */}
      <div className="hara-hero-banner px-5 py-4 anim-up">
        <img
          src={OFFICIAL_HARA_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="hidden md:block absolute right-4 -bottom-4 w-24 h-24 object-contain opacity-[0.045] pointer-events-none select-none"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="hara-script text-2xl sm:text-[28px] font-bold text-[#7a2426] leading-none">
                Selamat bertugas, {firstName}!
              </h2>
              <span className="text-[11px] font-medium text-[#837971]">
                · HARA Chicken
              </span>
            </div>
            <p className="text-xs text-[#5c534c] mt-1">
              {data.kpi.totalOutlets} cabang aktif (<code className="font-mono-num text-[#7a2426]">HC-xxx</code>) ·{' '}
              {data.kru.length} kru dalam cakupan · {data.allBatches.length} batch onboarding
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[#f4eee6] border border-black/6">
            {(
              [
                { id: 'jaringan', label: `Jaringan (${data.kpi.totalOutlets})` },
                { id: 'tc', label: 'Onboarding TC' },
                { id: 'ojt', label: 'Efektivitas & OJT' },
              ] as { id: CommandLens; label: string }[]
            ).map((t) => {
              const active = lens === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLens(t.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#7a2426] font-semibold shadow-2xs border border-black/6'
                      : 'text-[#5c534c] font-medium hover:text-[#1f1a17]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* =====================================================================
          4 LENS-AWARE KPI CARDS (LIVE DATA)
          ===================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((c, idx) => (
          <div
            key={c.title}
            className={`hara-card p-5 flex flex-col justify-between gap-3 anim-up anim-d${idx + 1}`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold text-black/60 leading-snug">{c.title}</span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${TONE_BADGE_CLASS[c.tone]}`}
                >
                  {c.badge}
                </span>
              </div>
              <div
                className={`text-3xl font-bold font-mono-num mt-2 ${
                  c.tone === 'danger'
                    ? 'text-[#a63232]'
                    : c.tone === 'warning'
                    ? 'text-[#9a6318]'
                    : 'text-[#1f1a17]'
                }`}
              >
                {c.val}
                {c.suffix && (
                  <span className="text-sm font-medium text-[#837971] ml-1">{c.suffix}</span>
                )}
              </div>
              <div className="text-xs text-[#5c534c] mt-1">{c.sub}</div>
            </div>

            {canAccessTab(currentUser?.role, c.target) && (
              <button
                type="button"
                onClick={() => onNavigate(c.target)}
                className="pt-2.5 border-t border-black/8 text-xs font-semibold text-[#7a2426] hover:text-[#631c1e] inline-flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>{c.actionLabel}</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* =====================================================================
          INTERACTIVE LEAFLET OUTLET HEALTH MAP
          ===================================================================== */}
      {lens === 'jaringan' && (
        <OutletHealthMapCard
          outlets={data.outlets}
          outletUnifiedStats={data.outletUnifiedStats}
          openTnaByOutlet={data.openTnaByOutlet}
          ojtCountByOutlet={data.ojtCountByOutlet}
          selectedOutletCode={selectedOutletCode}
          onInspectOutlet={(node) => {
            setCopiedPhone(false);
            setInspectedCrew(null);
            setInspectedOutlet(node);
          }}
        />
      )}

      {/* =====================================================================
          PROGRES PELATIHAN & PERBANDINGAN TC vs OJT
          ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 hara-card p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[#837971]">
                  Kualitas &amp; Sebaran Cabang
                </div>
                <h3 className="font-black text-base sm:text-lg text-[#7a2426] mt-0.5">
                  Progres Pelatihan &amp; Sebaran {data.kpi.totalOutlets} Outlet
                </h3>
              </div>
              <span className="text-xs font-mono-num font-bold text-black/55 shrink-0">
                {data.kpi.stopwatchRate}% tepat waktu
              </span>
            </div>

            <div className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-black/75">Kelulusan Praktik Onboarding (KKM 70)</span>
                  <span className="font-mono-num font-bold text-[#1f1a17]">
                    {data.kpi.onboardingPassRate}%{' '}
                    <span className="font-normal text-black/45">({data.kpi.onboardingTotalSesi} sesi)</span>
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
                  <span className="font-semibold text-black/75">Kelulusan Ujian Teori Kru</span>
                  <span className="font-mono-num font-bold text-[#1f1a17]">
                    {data.kpi.trainingPassRate}%{' '}
                    <span className="font-normal text-black/45">({data.kpi.trainingTotalExams} ujian)</span>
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
                    <span className="font-semibold text-black/75">Penyelesaian OJT 30 Hari</span>
                    <span className="font-mono-num font-bold text-[#1f1a17]">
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
                    <span className="font-semibold text-black/75">Penyelesaian TNA Cabang</span>
                    <span className="font-mono-num font-bold text-[#1f1a17]">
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

          <div className="pt-4 border-t border-black/8 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#7a2426]">Sebaran Status Outlet</span>
              <span className="font-mono-num text-black/50">{data.kpi.evaluatedOutletsCount}/{data.kpi.totalOutlets} dinilai</span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[#faf6f1] border border-black/8 overflow-hidden flex">
              {data.kpi.unggulOutletsCount > 0 && (
                <div
                  className="h-full bg-[#047857]"
                  style={{ width: `${(data.kpi.unggulOutletsCount / totalOutletSafe) * 100}%` }}
                  title={`Mahir: ${data.kpi.unggulOutletsCount}`}
                />
              )}
              {data.kpi.lulusOutletsCount > 0 && (
                <div
                  className="h-full bg-[#b8862d]"
                  style={{ width: `${(data.kpi.lulusOutletsCount / totalOutletSafe) * 100}%` }}
                  title={`Lulus: ${data.kpi.lulusOutletsCount}`}
                />
              )}
              {data.kpi.remedialOutletsCount > 0 && (
                <div
                  className="h-full bg-[#dc2626]"
                  style={{ width: `${(data.kpi.remedialOutletsCount / totalOutletSafe) * 100}%` }}
                  title={`Perlu Pembinaan: ${data.kpi.remedialOutletsCount}`}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-black/65">
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#047857]" />
                Mahir (≥85): <strong className="text-[#1f1a17]">{data.kpi.unggulOutletsCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#b8862d]" />
                Lulus (70–84): <strong className="text-[#1f1a17]">{data.kpi.lulusOutletsCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#dc2626]" />
                Remedial (&lt;70): <strong className="text-[#1f1a17]">{data.kpi.remedialOutletsCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <span className="w-2.5 h-2.5 rounded-xs bg-black/15" />
                Belum Dinilai: <strong className="text-[#1f1a17]">{data.kpi.unassessedOutletsCount}</strong>
              </span>
            </div>
          </div>
        </section>

        <section className="xl:col-span-5 hara-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold text-[#837971]">
              Transfer Kompetensi
            </div>
            <h3 className="font-black text-base sm:text-lg text-[#7a2426] mt-0.5">
              Efektivitas Training (TC ke Outlet)
            </h3>

            <div className="mt-4 divide-y divide-black/8">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#1f1a17]">1. Praktik Onboarding (TC)</div>
                  <div className="text-[11px] text-black/55 font-mono-num">
                    {data.kpi.onboardingTotalSesi} sesi · {data.kpi.onboardingPassRate}% lulus
                  </div>
                </div>
                <span className="text-lg font-black font-mono-num text-[#7a2426]">
                  {data.kpi.onboardingAvgScore}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#1f1a17]">2. Uji Lisan Kru (Trainer)</div>
                  <div className="text-[11px] text-black/55 font-mono-num">
                    {data.kpi.lisanV2Count} dinilai · {data.kpi.lisanV2Pass} lulus (≥{EVALUATION_STANDARDS.ujiLisanV2.passingPercent}%)
                  </div>
                </div>
                <span className="text-lg font-black font-mono-num text-[#1d4ed8]">
                  {data.kpi.lisanV2Count > 0 ? `${data.kpi.lisanV2Avg}%` : '—'}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#1f1a17]">3. Praktik Outlet (KO / SPV)</div>
                  <div className="text-[11px] text-black/55 font-mono-num">
                    {data.kpi.praktikV2Count} dinilai · {data.kpi.praktikV2Verified} terverifikasi
                  </div>
                </div>
                <span className="text-lg font-black font-mono-num text-[#047857]">
                  {data.kpi.praktikV2Count > 0 ? `${data.kpi.praktikV2Avg}%` : '—'}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#1f1a17]">Selisih Skor (Outlet − TC)</div>
                  <div className="text-[11px] text-black/55">
                    {data.kpi.deltaTcToOjt === null
                      ? data.kpi.retentionInfo.label
                      : `${data.kpi.retentionInfo.pairedEmployeeCount} kru terpasang lintas tahap`}
                  </div>
                </div>
                <span
                  className={`text-sm font-black font-mono-num ${
                    data.kpi.deltaTcToOjt === null
                      ? 'text-black/45'
                      : data.kpi.deltaTcToOjt >= 0
                      ? 'text-[#047857]'
                      : 'text-[#b45309]'
                  }`}
                >
                  {data.kpi.deltaTcToOjt === null
                    ? '—'
                    : `${data.kpi.deltaTcToOjt > 0 ? '+' : ''}${data.kpi.deltaTcToOjt}`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-black/8">
            {canAccessTab(currentUser?.role, 'efektivitas-training') && (
              <button
                type="button"
                onClick={() => onNavigate('efektivitas-training')}
                className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <span>Efektivitas Training</span>
                <ArrowRight size={13} />
              </button>
            )}
            {canAccessTab(currentUser?.role, 'laporan-resmi') && (
              <button
                type="button"
                onClick={() => onNavigate('laporan-resmi')}
                className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#faf6f1] border border-black/14 text-[#7a2426] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <FileCheck size={13} />
                <span>Unduh Rapor</span>
              </button>
            )}
          </div>
        </section>
      </div>

      {/* =====================================================================
          PIPELINE KRU LINTAS TAHAP (CLICK ROW -> DETAIL DRAWER)
          ===================================================================== */}
      <section className="hara-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold text-[#837971]">
              Satu Sumber Data Kru
            </div>
            <h3 className="text-lg font-black text-[#7a2426] mt-0.5">
              Pipeline Kompetensi Kru (TC → Uji Lisan → Praktik OJT)
            </h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
            <input
              type="search"
              value={pipelineSearch}
              onChange={(e) => setPipelineSearch(e.target.value)}
              placeholder="Cari nama kru atau outlet..."
              className="w-full rounded-xl bg-[#faf6f1] border border-black/12 pl-9 pr-3 py-2 text-xs focus:bg-white focus:border-[#7a2426] outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-black/8">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#faf6f1] text-[#7a2426] font-bold border-b border-black/8">
              <tr>
                <th className="py-3 px-4">Nama Kru</th>
                <th className="py-3 px-3">Outlet</th>
                <th className="py-3 px-3 text-center">Praktik TC</th>
                <th className="py-3 px-3 text-center">Uji Lisan</th>
                <th className="py-3 px-3 text-center">Praktik OJT</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6 bg-white">
              {filteredCrewPipeline.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-black/45">
                    Belum ada data evaluasi kru untuk cakupan ini.
                  </td>
                </tr>
              ) : (
                filteredCrewPipeline.map((row) => (
                  <tr
                    key={row.key}
                    onClick={() => {
                      setInspectedOutlet(null);
                      setInspectedCrew(row);
                    }}
                    className="hover:bg-[#faf6f1] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-bold text-[#1f1a17]">{row.nama}</td>
                    <td className="py-3 px-3 text-black/65">
                      {row.namaOutlet}{' '}
                      <span className="font-mono-num text-[11px] text-[#7a2426]/70">
                        {row.kodeOutlet}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono-num font-bold text-[#1f1a17]">
                      {row.tcAvg !== null ? `${row.tcAvg} (${row.tcSessions}×)` : '—'}
                    </td>
                    <td className="py-3 px-3 text-center font-mono-num font-bold text-[#1d4ed8]">
                      {row.oralPct !== null ? `${row.oralPct}%` : '—'}
                    </td>
                    <td className="py-3 px-3 text-center font-mono-num font-bold text-[#047857]">
                      {row.praktikOjtPct !== null ? `${row.praktikOjtPct}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${TONE_BADGE_CLASS[row.tone]}`}
                      >
                        {row.statusLabel}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* =====================================================================
          ANTREAN TINDAK LANJUT OPERASIONAL
          ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="hara-card p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-black/8">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle size={15} className="text-[#dc2626] shrink-0" />
              <h4 className="font-extrabold text-sm text-[#7a2426] truncate">
                Perlu Remedial Praktik TC
              </h4>
            </div>
            {canAccessTab(currentUser?.role, 'kurikulum-onboarding') && (
              <button
                type="button"
                onClick={() => onNavigate('kurikulum-onboarding')}
                className="text-xs font-bold text-[#7a2426] hover:underline cursor-pointer shrink-0"
              >
                Nilai Ulang
              </button>
            )}
          </div>
          {data.actionQueues.remedialOnboardingCrew.length === 0 ? (
            <div className="py-8 text-center text-xs text-black/45">
              Seluruh peserta praktik onboarding lulus KKM 70.
            </div>
          ) : (
            <div className="divide-y divide-black/6 max-h-[240px] overflow-y-auto mt-1">
              {data.actionQueues.remedialOnboardingCrew.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => {
                    setInspectedOutlet(null);
                    setInspectedCrew(c);
                  }}
                  className="w-full text-left py-2.5 hover:bg-[#faf6f1] flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[#1f1a17] truncate">{c.nama}</div>
                    <div className="text-[11px] text-black/55 truncate">
                      {c.namaOutlet} · {c.tcSessions} produk
                      {c.criticalFails > 0 ? ` · ${c.criticalFails} gagal kritis` : ''}
                    </div>
                  </div>
                  <span className="font-mono-num font-black text-[#dc2626] shrink-0">
                    {c.tcAvg}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="hara-card p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-black/8">
            <div className="flex items-center gap-2 min-w-0">
              <ClipboardCheck size={15} className="text-[#1d4ed8] shrink-0" />
              <h4 className="font-extrabold text-sm text-[#7a2426] truncate">
                Belum Lengkap OJT ({data.kpi.pendingOjtEvalTotal})
              </h4>
            </div>
            {canAccessTab(currentUser?.role, 'efektivitas-training') && (
              <button
                type="button"
                onClick={() => onNavigate('efektivitas-training')}
                className="text-xs font-bold text-[#1d4ed8] hover:underline cursor-pointer shrink-0"
              >
                Isi Evaluasi
              </button>
            )}
          </div>
          {data.actionQueues.pendingOjtEvalCrew.length === 0 ? (
            <div className="py-8 text-center text-xs text-black/45">
              Seluruh peserta onboarding sudah memiliki evaluasi OJT lengkap.
            </div>
          ) : (
            <div className="divide-y divide-black/6 max-h-[240px] overflow-y-auto mt-1">
              {data.actionQueues.pendingOjtEvalCrew.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => {
                    setInspectedOutlet(null);
                    setInspectedCrew(c);
                  }}
                  className="w-full text-left py-2.5 hover:bg-[#faf6f1] flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[#1f1a17] truncate">{c.nama}</div>
                    <div className="text-[11px] text-black/55 truncate">{c.namaOutlet}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold">
                    <span className={c.oralPct !== null ? 'text-[#047857]' : 'text-[#b45309]'}>
                      Lisan: {c.oralPct !== null ? '✓' : '—'}
                    </span>
                    <span className={c.praktikOjtPct !== null ? 'text-[#047857]' : 'text-[#b45309]'}>
                      OJT: {c.praktikOjtPct !== null ? '✓' : '—'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="hara-card p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-black/8">
            <div className="flex items-center gap-2 min-w-0">
              <Store size={15} className="text-[#b45309] shrink-0" />
              <h4 className="font-extrabold text-sm text-[#7a2426] truncate">
                Cabang Prioritas Pembinaan
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setLens('jaringan')}
              className="text-xs font-bold text-[#7a2426] hover:text-[#7a2426] cursor-pointer shrink-0"
            >
              Peta
            </button>
          </div>
          {data.actionQueues.priorityOutlets.length === 0 ? (
            <div className="py-8 text-center text-xs text-black/45">
              Seluruh cabang telah dievaluasi dan mencapai skor ≥ 70.
            </div>
          ) : (
            <div className="divide-y divide-black/6 max-h-[240px] overflow-y-auto mt-1">
              {data.actionQueues.priorityOutlets.map((o) => (
                <button
                  key={o.kode}
                  type="button"
                  onClick={() => onSelectOutletCode && onSelectOutletCode(o.kode)}
                  className="w-full text-left py-2.5 hover:bg-[#faf6f1] flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[#1f1a17] truncate">{o.nama}</div>
                    <div className="text-[11px] text-black/55 font-mono-num">
                      {o.totalSesi > 0 ? `${o.totalSesi} sesi` : 'Belum dinilai'} · {o.kode}
                    </div>
                  </div>
                  <span className="font-mono-num font-black text-[#b45309] shrink-0">
                    {o.totalSesi > 0 ? o.compositeAvg : '0 Sesi'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* =====================================================================
          GRAFIK ANALITIK INTERAKTIF
          ===================================================================== */}
      <ModernDashboardCharts
        domain={chartDomain}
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
      <section className="hara-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-black/8">
          <div>
            <div className="text-[11px] font-semibold text-[#837971]">
              Ringkasan Jaringan
            </div>
            <h3 className="font-black text-base sm:text-lg text-[#7a2426]">
              Performa Seluruh Outlet ({filteredTableOutlets.length} Cabang)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Cari nama atau kode..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#faf6f1] border border-black/12 text-xs outline-none focus:bg-white focus:border-[#7a2426] w-48"
              />
            </div>

            <HaraSelect
              value={tableStatusFilter}
              onChange={(val) => setTableStatusFilter(val as typeof tableStatusFilter)}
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
              onChange={(val) => setTableSort(val as typeof tableSort)}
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

        <div className="overflow-x-auto max-h-[460px] overflow-y-auto rounded-2xl border border-black/8">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#faf6f1] text-[#7a2426] text-xs font-bold sticky top-0 z-10 border-b border-black/8">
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
            <tbody className="divide-y divide-black/6 bg-white">
              {filteredTableOutlets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-black/45">
                    Tidak ada outlet yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filteredTableOutlets.map((o, idx) => (
                  <tr
                    key={o.kode}
                    onClick={() => onSelectOutletCode && onSelectOutletCode(o.kode)}
                    className={`hover:bg-[#faf6f1] transition-colors cursor-pointer ${
                      selectedOutletCode === o.kode ? 'bg-[#faf6f1]' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3 font-mono-num text-black/45">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#1f1a17]">{o.nama}</div>
                      <div className="text-[11px] font-mono-num text-[#7a2426]/70">{o.kode}</div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono-num">
                      {o.onboardingCount > 0 ? (
                        <span className="font-semibold text-[#1f1a17]">
                          {o.onboardingAvg}{' '}
                          <span className="text-[11px] text-black/45 font-normal">
                            ({o.onboardingCount}×)
                          </span>
                        </span>
                      ) : (
                        <span className="text-black/30">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono-num">
                      {o.trainingCount > 0 ? (
                        <span className="font-semibold text-[#1d4ed8]">
                          {o.trainingAvg}{' '}
                          <span className="text-[11px] text-black/45 font-normal">
                            ({o.trainingCount}×)
                          </span>
                        </span>
                      ) : (
                        <span className="text-black/30">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono-num font-semibold text-black/75">
                      {o.totalSesi}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono-num font-black">
                      <span
                        className={
                          o.totalSesi === 0
                            ? 'text-black/30'
                            : o.compositeAvg >= 85
                            ? 'text-[#047857]'
                            : o.compositeAvg >= 70
                            ? 'text-[#b45309]'
                            : 'text-[#dc2626]'
                        }
                      >
                        {o.totalSesi > 0 ? o.compositeAvg : '—'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono-num text-black/75">
                      {o.totalSesi > 0 ? `${o.kelulusanPct}%` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`text-xs font-bold ${
                          o.status === 'Unggul'
                            ? 'text-[#047857]'
                            : o.status === 'Lulus'
                            ? 'text-[#b45309]'
                            : o.status === 'Perlu Pembinaan'
                            ? 'text-[#dc2626]'
                            : 'text-black/40'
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

      {/* =====================================================================
          SLIDE-OVER DETAIL DRAWER (OUTLET)
          ===================================================================== */}
      <DetailDrawer
        open={Boolean(inspectedOutlet)}
        onClose={() => setInspectedOutlet(null)}
        eyebrow={inspectedOutlet ? `${inspectedOutlet.code} · ${inspectedOutlet.area}` : ''}
        title={inspectedOutlet ? `Outlet ${inspectedOutlet.name}` : ''}
      >
        {inspectedOutlet && (
          <>
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-black/8">
              <span className="text-xs font-bold text-black/60">Status Kesehatan</span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  inspectedOutlet.status === 'sehat'
                    ? TONE_BADGE_CLASS.success
                    : inspectedOutlet.status === 'perlu_coaching'
                    ? TONE_BADGE_CLASS.warning
                    : inspectedOutlet.status === 'kritis'
                    ? TONE_BADGE_CLASS.danger
                    : TONE_BADGE_CLASS.neutral
                }`}
              >
                {inspectedOutlet.statusLabel}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-2xl bg-white border border-black/8">
                <div className="text-[11px] font-bold text-black/50">Skor Avg</div>
                <div className="text-xl font-black font-mono-num text-[#7a2426]">
                  {inspectedOutlet.stat && inspectedOutlet.stat.totalSesi > 0
                    ? inspectedOutlet.stat.compositeAvg
                    : '—'}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white border border-black/8">
                <div className="text-[11px] font-bold text-black/50">OJT Aktif</div>
                <div className="text-xl font-black font-mono-num text-[#047857]">
                  {inspectedOutlet.ojtCount}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white border border-black/8">
                <div className="text-[11px] font-bold text-black/50">TNA Aktif</div>
                <div className="text-xl font-black font-mono-num text-[#b45309]">
                  {inspectedOutlet.openTna}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-black/8 space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-black/55 font-semibold">Kode Sistem</span>
                <span className="font-mono-num font-bold text-[#7a2426]">
                  {inspectedOutlet.code}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-black/55 font-semibold">Kepala Outlet</span>
                <span
                  className={`font-bold text-right ${
                    inspectedOutlet.pic ? 'text-[#1f1a17]' : 'text-[#dc2626]'
                  }`}
                >
                  {inspectedOutlet.pic || 'Belum Diisi'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-black/55 font-semibold">WhatsApp PIC</span>
                {inspectedOutlet.phone ? (
                  <button
                    type="button"
                    onClick={() => handleCopyPhone(inspectedOutlet.phone)}
                    className="inline-flex items-center gap-1 font-mono-num font-bold text-[#1d4ed8] hover:underline cursor-pointer"
                  >
                    {copiedPhone ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedPhone ? 'Tersalin!' : inspectedOutlet.phone}</span>
                  </button>
                ) : (
                  <span className="font-bold text-[#dc2626]">Kosong</span>
                )}
              </div>
              <div className="pt-2 border-t border-black/8 text-black/70 leading-relaxed">
                <strong className="text-[#7a2426] block mb-0.5">Alamat:</strong>
                {inspectedOutlet.address}
              </div>
            </div>

            <div className="flex gap-2">
              {onSelectOutletCode && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectOutletCode(inspectedOutlet.code);
                    setInspectedOutlet(null);
                  }}
                  className="flex-1 px-3 py-2.5 rounded-xl text-xs font-bold text-[#7a2426] bg-white border border-black/15 hover:bg-[#faf6f1] cursor-pointer transition-colors"
                >
                  Fokus Cakupan
                </button>
              )}
              {canAccessTab(currentUser?.role, 'efektivitas-training') && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectOutletCode?.(inspectedOutlet.code);
                    setInspectedOutlet(null);
                    onNavigate('efektivitas-training');
                  }}
                  className="flex-1 px-3 py-2.5 rounded-xl text-xs font-bold text-white bg-[#7a2426] hover:bg-[#631c1e] cursor-pointer transition-colors"
                >
                  Evaluasi OJT
                </button>
              )}
            </div>
          </>
        )}
      </DetailDrawer>

      {/* =====================================================================
          SLIDE-OVER DETAIL DRAWER (CREW PIPELINE)
          ===================================================================== */}
      <DetailDrawer
        open={Boolean(inspectedCrew)}
        onClose={() => setInspectedCrew(null)}
        eyebrow={inspectedCrew ? `${inspectedCrew.kodeOutlet} · ${inspectedCrew.namaOutlet}` : ''}
        title={inspectedCrew ? inspectedCrew.nama : ''}
      >
        {inspectedCrew && (
          <>
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-black/8">
              <span className="text-xs font-bold text-black/60">Status Pipeline</span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${TONE_BADGE_CLASS[inspectedCrew.tone]}`}
              >
                {inspectedCrew.statusLabel}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-2xl bg-white border border-black/8">
                <div className="text-[11px] font-bold text-black/50">Praktik TC</div>
                <div className="text-xl font-black font-mono-num text-[#7a2426]">
                  {inspectedCrew.tcAvg ?? '—'}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white border border-black/8">
                <div className="text-[11px] font-bold text-black/50">Uji Lisan</div>
                <div className="text-xl font-black font-mono-num text-[#1d4ed8]">
                  {inspectedCrew.oralPct !== null ? `${inspectedCrew.oralPct}%` : '—'}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white border border-black/8">
                <div className="text-[11px] font-bold text-black/50">Praktik OJT</div>
                <div className="text-xl font-black font-mono-num text-[#047857]">
                  {inspectedCrew.praktikOjtPct !== null ? `${inspectedCrew.praktikOjtPct}%` : '—'}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-black/8 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-black/55 font-semibold">Jumlah Sesi Praktik TC</span>
                <span className="font-mono-num font-bold">{inspectedCrew.tcSessions}×</span>
              </div>
              <div className="flex justify-between">
                <span className="text-black/55 font-semibold">Gagal Titik Kritis</span>
                <span
                  className={`font-mono-num font-bold ${
                    inspectedCrew.criticalFails > 0 ? 'text-[#dc2626]' : 'text-[#047857]'
                  }`}
                >
                  {inspectedCrew.criticalFails}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-black/55 font-semibold">Verifikasi Praktik OJT</span>
                <span className="font-bold">
                  {inspectedCrew.praktikOjtVerified
                    ? 'Terverifikasi'
                    : inspectedCrew.praktikOjtPct !== null
                    ? 'Menunggu Verifikasi'
                    : 'Belum Dinilai'}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              {canAccessTab(currentUser?.role, 'efektivitas-training') && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectOutletCode?.(inspectedCrew.kodeOutlet);
                    setInspectedCrew(null);
                    onNavigate('efektivitas-training');
                  }}
                  className="flex-1 px-3 py-2.5 rounded-xl text-xs font-bold text-white bg-[#7a2426] hover:bg-[#631c1e] cursor-pointer transition-colors"
                >
                  Buka Efektivitas
                </button>
              )}
              {canAccessTab(currentUser?.role, 'laporan-resmi') && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectOutletCode?.(inspectedCrew.kodeOutlet);
                    setInspectedCrew(null);
                    onNavigate('laporan-resmi');
                  }}
                  className="flex-1 px-3 py-2.5 rounded-xl text-xs font-bold text-[#7a2426] bg-white border border-black/15 hover:bg-[#faf6f1] cursor-pointer transition-colors"
                >
                  Rapor Kru
                </button>
              )}
            </div>
          </>
        )}
      </DetailDrawer>
    </div>
  );
};
