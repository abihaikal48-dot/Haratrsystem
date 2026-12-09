import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Users,
  Search,
  Download,
  Plus,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Clock,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  FileText,
  X,
  RefreshCw,
  ArrowUpRight,
  ArrowRight,
  ClipboardCheck,
  Target,
  BarChart3,
  BookOpen,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  LineChart,
  Line,
} from 'recharts';
import { db } from '../../lib/storage';
import {
  Kru,
  Outlet,
  Division,
  ObservasiLapangan,
  AuditAttitudeHara,
  KartuKeluhan,
  TraineeRecord,
  StatusOJT,
  UjiLisanV2Record,
  PraktikOJTV2Record,
  AppUser,
} from '../../types';
import {
  computeNewCrewEffectiveness,
  summarizeEffectiveness,
  buildDivisionBreakdown,
  buildGateProgression,
  CrewEffectivenessProfile,
  EffectivenessStatus,
} from '../../lib/trainingEffectivenessEngine';
import { UjiLisanV2Tab } from './UjiLisanV2Tab';
import { PraktikOJTV2Tab } from './PraktikOJTV2Tab';
import { HaraSelect } from '../ui/HaraSelect';

interface NewCrewTrainingEffectivenessViewProps {
  selectedOutletCode?: string;
  onOpenRaporKru?: (kruName: string) => void;
  hideV2Tabs?: boolean;
}

type EffectivenessSubTab = 'ringkasan' | 'uji_lisan_v2' | 'praktik_ojt_v2';
type CrewSegment = 'new_only' | 'all_training';
type ChartViewTab = 'kirkpatrick' | 'divisi' | 'gates';
type SortOption = 'priority' | 'iet_desc' | 'delta_desc' | 'tenure_asc' | 'name_asc';

interface MeasurementFormState {
  kruKey: string;
  namaKru: string;
  divisi: Division;
  kodeOutlet: string;
  savedRecordId: string | null;
  sopFokus: string;
  skorAwal: string;
  skorAkhir: string;
  l1Reaksi: number;
  l2Kompetensi: number;
  l3Perilaku: number;
  l4Dampak: number;
  catatanKekuatan: string;
  catatanKelemahan: string;
  catatanActionPlan: string;
}

function getStatusVisual(status: EffectivenessStatus): {
  textColor: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  barColor: string;
  dotColor: string;
} {
  switch (status) {
    case 'Sangat Efektif':
      return {
        textColor: 'text-emerald-700',
        icon: CheckCircle2,
        barColor: 'bg-emerald-600',
        dotColor: 'bg-emerald-600',
      };
    case 'Efektif':
      return {
        textColor: 'text-teal-700',
        icon: CheckCircle2,
        barColor: 'bg-teal-600',
        dotColor: 'bg-teal-600',
      };
    case 'Perlu Penguatan':
      return {
        textColor: 'text-amber-700',
        icon: AlertTriangle,
        barColor: 'bg-amber-500',
        dotColor: 'bg-amber-500',
      };
    case 'Remedial':
      return {
        textColor: 'text-rose-700',
        icon: ShieldAlert,
        barColor: 'bg-rose-600',
        dotColor: 'bg-rose-600',
      };
    default:
      return {
        textColor: 'text-slate-500',
        icon: Clock,
        barColor: 'bg-slate-300',
        dotColor: 'bg-slate-300',
      };
  }
}

function formatDateShort(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr.slice(0, 10);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const NewCrewTrainingEffectivenessView: React.FC<NewCrewTrainingEffectivenessViewProps> = ({
  selectedOutletCode = 'ALL',
  onOpenRaporKru,
  hideV2Tabs = false,
}) => {
  const [refreshTick, setRefreshTick] = useState(0);
  const [activeSubTab, setActiveSubTab] = useState<EffectivenessSubTab>('ringkasan');
  const [v2TargetCrew, setV2TargetCrew] = useState<{ name: string; outlet: string } | null>(null);

  const currentUser: AppUser = useMemo(() => {
    const u = db.getCurrentUser();
    return (
      u || {
        id: 'guest',
        nama: 'Trainer HARA',
        email: 'trainer@hara.local',
        role: 'Trainer',
        status_aktif: 'Aktif',
        created_at: new Date().toISOString(),
      }
    );
  }, [refreshTick]);

  // Filters & view state
  const [segment, setSegment] = useState<CrewSegment>('new_only');
  const [filterOutlet, setFilterOutlet] = useState<string>(selectedOutletCode || 'ALL');
  const [filterDivisi, setFilterDivisi] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('priority');
  const [chartTab, setChartTab] = useState<ChartViewTab>('kirkpatrick');
  const [showMethodGuide, setShowMethodGuide] = useState(false);

  const openCrewInV2Tab = (tab: 'uji_lisan_v2' | 'praktik_ojt_v2', namaKru: string, kodeOutlet: string) => {
    setV2TargetCrew({ name: namaKru, outlet: kodeOutlet });
    setActiveSubTab(tab);
  };

  // Modals
  const [detailCrew, setDetailCrew] = useState<CrewEffectivenessProfile | null>(null);
  const [measureModalOpen, setMeasureModalOpen] = useState(false);
  const [formState, setFormState] = useState<MeasurementFormState>({
    kruKey: '',
    namaKru: '',
    divisi: 'Kitchen',
    kodeOutlet: 'HC-PRS01',
    savedRecordId: null,
    sopFokus: 'Onboarding & SOP Stasiun Utama Kru Baru',
    skorAwal: '',
    skorAkhir: '',
    l1Reaksi: 85,
    l2Kompetensi: 80,
    l3Perilaku: 78,
    l4Dampak: 80,
    catatanKekuatan: '',
    catatanKelemahan: '',
    catatanActionPlan: '',
  });

  // Feedback toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Keep outlet filter synced with global header outlet switcher
  useEffect(() => {
    setFilterOutlet(selectedOutletCode || 'ALL');
  }, [selectedOutletCode]);

  // Subscribe to storage updates so changes reflect immediately
  useEffect(() => {
    const unsub = db.subscribe('*', () => setRefreshTick((t) => t + 1));
    return () => unsub();
  }, []);

  // Load real data across modules
  const rawData = useMemo(() => {
    void refreshTick;
    return {
      kruList: db.getTable<Kru>('kru'),
      outlets: db.getOutlets(),
      batches: db.getOnboardingBatches(),
      practices: db.getPenilaianPraktikProduk(),
      ojtRecords: db.getOJTMonitoring(),
      weeklyExams: db.getHasilUjianMingguan(),
      observasiList: db.getTable<ObservasiLapangan>('observasi_lapangan'),
      attitudes: db.getTable<AuditAttitudeHara>('attitude_hara'),
      keluhanList: db.getKartuKeluhan(),
      traineeRecords: db.getTable<TraineeRecord>('trainee_outlet'),
      ujiLisanV2List: db.getTable<UjiLisanV2Record>('uji_lisan_v2'),
      praktikOjtV2List: db.getTable<PraktikOJTV2Record>('praktik_ojt_v2'),
    };
  }, [refreshTick]);

  // Compute all profiles from real data
  const allProfiles = useMemo(() => computeNewCrewEffectiveness(rawData), [rawData]);

  // Apply segment (New Crew 1-45 Days / OJT vs All Training Crew)
  const segmentProfiles = useMemo(() => {
    if (segment === 'new_only') {
      const onlyNew = allProfiles.filter((p) => p.isNewCrew);
      return onlyNew;
    }
    return allProfiles;
  }, [allProfiles, segment]);

  // Apply Outlet, Division, Status, Search & Sort
  const filteredProfiles = useMemo(() => {
    const list = segmentProfiles.filter((p) => {
      if (filterOutlet !== 'ALL' && p.kodeOutlet !== filterOutlet) return false;
      if (filterDivisi !== 'ALL' && p.divisi !== filterDivisi) return false;
      if (filterStatus !== 'ALL' && p.status !== filterStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.namaKru.toLowerCase().includes(q) ||
          p.namaOutlet.toLowerCase().includes(q) ||
          p.kodeOutlet.toLowerCase().includes(q) ||
          p.divisi.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'priority') {
        const rank = (s: EffectivenessStatus) => {
          if (s === 'Remedial') return 0;
          if (s === 'Perlu Penguatan') return 1;
          if (s === 'Belum Diukur') return 2;
          if (s === 'Efektif') return 3;
          return 4;
        };
        const rDiff = rank(a.status) - rank(b.status);
        if (rDiff !== 0) return rDiff;
        return (a.ietScore ?? 999) - (b.ietScore ?? 999);
      }
      if (sortBy === 'iet_desc') {
        return (b.ietScore ?? -1) - (a.ietScore ?? -1);
      }
      if (sortBy === 'delta_desc') {
        return (b.deltaScore ?? -999) - (a.deltaScore ?? -999);
      }
      if (sortBy === 'tenure_asc') {
        return a.hariKerja - b.hariKerja;
      }
      return a.namaKru.localeCompare(b.namaKru);
    });
    return sorted;
  }, [segmentProfiles, filterOutlet, filterDivisi, filterStatus, searchQuery, sortBy]);

  // Aggregated Stats & Chart Series
  const summary = useMemo(() => summarizeEffectiveness(filteredProfiles), [filteredProfiles]);
  const divisionData = useMemo(() => buildDivisionBreakdown(filteredProfiles), [filteredProfiles]);
  const gateTrendData = useMemo(() => buildGateProgression(filteredProfiles), [filteredProfiles]);

  const kirkpatrickChartData = useMemo(
    () => [
      {
        level: 'L1 Reaksi',
        label: 'Kepuasan & Kehadiran (15%)',
        skor: summary.avgL1 ?? 0,
        target: 80,
      },
      {
        level: 'L2 Belajar',
        label: 'Praktik & Ujian SOP (35%)',
        skor: summary.avgL2 ?? 0,
        target: 80,
      },
      {
        level: 'L3 Lapangan',
        label: 'Transfer Shift & OJT (30%)',
        skor: summary.avgL3 ?? 0,
        target: 80,
      },
      {
        level: 'L4 Dampak',
        label: 'SOS, Zero Deviasi & Siap (20%)',
        skor: summary.avgL4 ?? 0,
        target: 80,
      },
    ],
    [summary]
  );

  // Top priority coaching list (max 4 actionable new crew)
  const priorityActionList = useMemo(() => {
    return filteredProfiles
      .filter((p) => p.status === 'Remedial' || p.status === 'Perlu Penguatan' || p.status === 'Belum Diukur')
      .slice(0, 4);
  }, [filteredProfiles]);

  const newCrewTotalCount = useMemo(() => allProfiles.filter((p) => p.isNewCrew).length, [allProfiles]);

  // Open Quick Measurement Modal pre-filled for a specific crew or first new crew
  const openMeasurementModal = (profile?: CrewEffectivenessProfile) => {
    const target = profile || filteredProfiles[0] || allProfiles[0];
    if (target) {
      setFormState({
        kruKey: target.kruId,
        namaKru: target.namaKru,
        divisi: target.divisi,
        kodeOutlet: target.kodeOutlet,
        savedRecordId: target.savedRecordId,
        sopFokus: `Onboarding & SOP Stasiun ${target.divisi}`,
        skorAwal: target.preScore !== null ? String(Math.round(target.preScore)) : '60',
        skorAkhir: target.postScore !== null ? String(Math.round(target.postScore)) : '82',
        l1Reaksi: target.l1Reaksi !== null ? Math.round(target.l1Reaksi) : 85,
        l2Kompetensi: target.l2Kompetensi !== null ? Math.round(target.l2Kompetensi) : 80,
        l3Perilaku: target.l3Perilaku !== null ? Math.round(target.l3Perilaku) : 78,
        l4Dampak: target.l4Dampak !== null ? Math.round(target.l4Dampak) : 80,
        catatanKekuatan: target.catatanKekuatan || '',
        catatanKelemahan: target.catatanKelemahan || '',
        catatanActionPlan: target.catatanActionPlan || target.rekomendasiTindakan,
      });
    } else {
      setFormState({
        kruKey: '',
        namaKru: '',
        divisi: 'Kitchen',
        kodeOutlet: rawData.outlets[0]?.kode_outlet || 'HC-PRS01',
        savedRecordId: null,
        sopFokus: 'Onboarding & SOP Stasiun Utama Kru Baru',
        skorAwal: '60',
        skorAkhir: '82',
        l1Reaksi: 85,
        l2Kompetensi: 80,
        l3Perilaku: 78,
        l4Dampak: 80,
        catatanKekuatan: '',
        catatanKelemahan: '',
        catatanActionPlan: '',
      });
    }
    setMeasureModalOpen(true);
  };

  const handleSelectCrewInModal = (kruId: string) => {
    const found = allProfiles.find((p) => p.kruId === kruId);
    if (!found) return;
    setFormState((prev) => ({
      ...prev,
      kruKey: found.kruId,
      namaKru: found.namaKru,
      divisi: found.divisi,
      kodeOutlet: found.kodeOutlet,
      savedRecordId: found.savedRecordId,
      sopFokus: `Onboarding & SOP Stasiun ${found.divisi}`,
      skorAwal: found.preScore !== null ? String(Math.round(found.preScore)) : prev.skorAwal,
      skorAkhir: found.postScore !== null ? String(Math.round(found.postScore)) : prev.skorAkhir,
      l1Reaksi: found.l1Reaksi !== null ? Math.round(found.l1Reaksi) : prev.l1Reaksi,
      l2Kompetensi: found.l2Kompetensi !== null ? Math.round(found.l2Kompetensi) : prev.l2Kompetensi,
      l3Perilaku: found.l3Perilaku !== null ? Math.round(found.l3Perilaku) : prev.l3Perilaku,
      l4Dampak: found.l4Dampak !== null ? Math.round(found.l4Dampak) : prev.l4Dampak,
      catatanKekuatan: found.catatanKekuatan || '',
      catatanKelemahan: found.catatanKelemahan || '',
      catatanActionPlan: found.catatanActionPlan || found.rekomendasiTindakan,
    }));
  };

  const handleAutoFillFromSystem = () => {
    const found = allProfiles.find((p) => p.kruId === formState.kruKey);
    if (!found) return;
    setFormState((prev) => ({
      ...prev,
      skorAwal: found.preScore !== null ? String(Math.round(found.preScore)) : prev.skorAwal,
      skorAkhir: found.postScore !== null ? String(Math.round(found.postScore)) : prev.skorAkhir,
      l1Reaksi: found.l1Reaksi !== null ? Math.round(found.l1Reaksi) : prev.l1Reaksi,
      l2Kompetensi: found.l2Kompetensi !== null ? Math.round(found.l2Kompetensi) : prev.l2Kompetensi,
      l3Perilaku: found.l3Perilaku !== null ? Math.round(found.l3Perilaku) : prev.l3Perilaku,
      l4Dampak: found.l4Dampak !== null ? Math.round(found.l4Dampak) : prev.l4Dampak,
    }));
    showToast(`Data sistem untuk ${found.namaKru} berhasil dimuat.`);
  };

  // Live preview of form IET
  const liveFormPreview = useMemo(() => {
    const pre = Number(formState.skorAwal);
    const post = Number(formState.skorAkhir);
    const hasPrePost = Number.isFinite(pre) && Number.isFinite(post) && formState.skorAwal !== '' && formState.skorAkhir !== '';
    const delta = hasPrePost ? Math.round((post - pre) * 10) / 10 : null;
    const iet = Math.round(
      (formState.l1Reaksi * 0.15 +
        formState.l2Kompetensi * 0.35 +
        formState.l3Perilaku * 0.30 +
        formState.l4Dampak * 0.20) *
        10
    ) / 10;
    const status: EffectivenessStatus =
      iet >= 85 ? 'Sangat Efektif' : iet >= 75 ? 'Efektif' : iet >= 60 ? 'Perlu Penguatan' : 'Remedial';
    return { delta, iet, status };
  }, [formState]);

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.namaKru.trim()) return;

    const currentUser = db.getCurrentUser();
    const preVal = Math.max(0, Math.min(100, Number(formState.skorAwal) || 0));
    const postVal = Math.max(0, Math.min(100, Number(formState.skorAkhir) || 0));
    const statusOjt: StatusOJT =
      liveFormPreview.iet >= 75
        ? 'Lulus / Mandiri'
        : liveFormPreview.iet >= 60
        ? 'Sedang Berjalan'
        : 'Perlu Pendampingan Lanjut';

    const payload: Partial<TraineeRecord> = {
      kode_outlet: formState.kodeOutlet,
      trainer_nama: currentUser?.nama || 'Trainer HARA',
      nama_kru: formState.namaKru.trim(),
      divisi: formState.divisi,
      tipe_bimbingan: 'Pendampingan OJT Kru Baru',
      sop_fokus: formState.sopFokus.trim() || `Onboarding & SOP ${formState.divisi}`,
      tanggal_mulai: new Date().toISOString().split('T')[0],
      tanggal_selesai: new Date().toISOString().split('T')[0],
      skor_awal: preVal,
      skor_akhir: postVal,
      skor_teori: formState.l2Kompetensi,
      skor_praktik: formState.l2Kompetensi,
      skor_attitude: formState.l3Perilaku,
      skor_behavior_change: formState.l3Perilaku,
      level_kirkpatrick: {
        l1_reaksi: formState.l1Reaksi,
        l2_kognitif: formState.l2Kompetensi,
        l3_perilaku: formState.l3Perilaku,
        l4_dampak: formState.l4Dampak,
      },
      catatan_kekuatan: formState.catatanKekuatan.trim(),
      catatan_kelemahan: formState.catatanKelemahan.trim(),
      catatan_action_plan: formState.catatanActionPlan.trim(),
      status_ojt: statusOjt,
      catatan_trainer:
        formState.catatanActionPlan.trim() ||
        `Pengukuran efektivitas training: IET ${liveFormPreview.iet} (Pre ${preVal} -> Post ${postVal}).`,
    };

    if (formState.savedRecordId) {
      db.updateRow<TraineeRecord>('trainee_outlet', formState.savedRecordId, payload);
    } else {
      db.insertRow<TraineeRecord>('trainee_outlet', payload);
    }

    setRefreshTick((t) => t + 1);
    setMeasureModalOpen(false);
    showToast(`Pengukuran efektivitas untuk ${formState.namaKru} berhasil disimpan (IET ${liveFormPreview.iet}).`);
  };

  const handleExportCSV = () => {
    const headers = [
      'Nama Kru',
      'Divisi',
      'Outlet',
      'Masa Kerja (Hari)',
      'Kategori',
      'Pre-Test',
      'Post-Test',
      'Kenaikan (Delta)',
      'L1 Reaksi (15%)',
      'L2 Belajar (35%)',
      'L3 Perilaku Shift (30%)',
      'L4 Dampak & Siap (20%)',
      'Indeks Efektivitas (IET)',
      'Status Efektivitas',
      'Rekomendasi Tindakan',
    ];
    const escapeCsv = (val: string | number | null | undefined) => {
      const str = val === null || val === undefined ? '' : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };
    const rows = filteredProfiles.map((p) =>
      [
        p.namaKru,
        p.divisi,
        p.namaOutlet,
        p.hariKerja,
        p.isNewCrew ? 'Kru Baru (1-45 Hari / OJT)' : 'Kru Reguler',
        p.preScore ?? '-',
        p.postScore ?? '-',
        p.deltaScore !== null ? (p.deltaScore > 0 ? `+${p.deltaScore}` : p.deltaScore) : '-',
        p.l1Reaksi ?? '-',
        p.l2Kompetensi ?? '-',
        p.l3Perilaku ?? '-',
        p.l4Dampak ?? '-',
        p.ietScore ?? '-',
        p.status,
        p.rekomendasiTindakan,
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Efektivitas-Training-Kru-Baru_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Laporan CSV berhasil diunduh (${filteredProfiles.length} kru).`);
  };

  const resetAllFilters = () => {
    setFilterOutlet('ALL');
    setFilterDivisi('ALL');
    setFilterStatus('ALL');
    setSearchQuery('');
  };

  return (
    <div className="space-y-5">
      {/* Feedback Toast */}
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white text-xs px-4 py-3 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2">
          <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="ml-1 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* REVISI V2 SUB-TAB NAVIGATION (hidden when embedded in EfektivitasPage) */}
      {/* ===================================================================== */}
      {!hideV2Tabs && (
        <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSubTab('ringkasan')}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
                activeSubTab === 'ringkasan'
                  ? 'bg-[#96171B] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <BarChart3 size={14} />
              <span>Ringkasan Efektivitas</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('uji_lisan_v2')}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
                activeSubTab === 'uji_lisan_v2'
                  ? 'bg-[#96171B] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <BookOpen size={14} />
              <span>Uji Lisan SOP v2 (15/38)</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  activeSubTab === 'uji_lisan_v2' ? 'text-white/90' : 'text-slate-500'
                }`}
              >
                · {rawData.ujiLisanV2List.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('praktik_ojt_v2')}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
                activeSubTab === 'praktik_ojt_v2'
                  ? 'bg-[#96171B] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ClipboardCheck size={14} />
              <span>Formulir Praktik OJT v2 (97 Item)</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  activeSubTab === 'praktik_ojt_v2' ? 'text-white/90' : 'text-slate-500'
                }`}
              >
                · {rawData.praktikOjtV2List.length}
              </span>
            </button>
          </div>

          <div className="px-3 text-[11px] text-slate-500 hidden lg:block">
            Revisi v2 · Praktik OJT: Kepala Outlet / SPV · Uji Lisan &amp; Verifikasi: Trainer
          </div>
        </div>
      )}

      {!hideV2Tabs && activeSubTab === 'uji_lisan_v2' && (
        <UjiLisanV2Tab
          currentUser={currentUser}
          preselectedCrewName={v2TargetCrew?.name}
          preselectedOutletCode={v2TargetCrew?.outlet}
          onDataChanged={() => setRefreshTick((t) => t + 1)}
        />
      )}

      {!hideV2Tabs && activeSubTab === 'praktik_ojt_v2' && (
        <PraktikOJTV2Tab
          currentUser={currentUser}
          preselectedCrewName={v2TargetCrew?.name}
          preselectedOutletCode={v2TargetCrew?.outlet}
          onDataChanged={() => setRefreshTick((t) => t + 1)}
        />
      )}

      {activeSubTab === 'ringkasan' && (
      <>
      {/* ===================================================================== */}
      {/* 1. CLEAN WORKSPACE TOOLBAR (Segment Toggle + Filters + Primary Action) */}
      {/* ===================================================================== */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold font-['Outfit'] text-slate-900 tracking-tight">
              Pengukuran Efektivitas Training Kru Baru
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Mengukur apakah pelatihan benar-benar meningkatkan penguasaan SOP, kepatuhan shift outlet, dan kesiapan kerja mandiri kru baru (1–45 hari).
            </p>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filteredProfiles.length === 0}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download size={14} className="text-slate-500" />
              <span>Ekspor CSV</span>
            </button>

            <button
              type="button"
              onClick={() => openMeasurementModal()}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#96171B] hover:bg-[#7D1216] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus size={14} />
              <span>Input Ukur Efektivitas</span>
            </button>
          </div>
        </div>

        {/* Segment Switcher + Filter Controls */}
        <div className="pt-3 border-t border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Interactive Segment Control */}
          <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80 w-fit max-w-full overflow-x-auto">
            <button
              type="button"
              onClick={() => setSegment('new_only')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                segment === 'new_only'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Khusus Kru Baru ({newCrewTotalCount})
            </button>
            <button
              type="button"
              onClick={() => setSegment('all_training')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                segment === 'all_training'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Kru Training ({allProfiles.length})
            </button>
          </div>

          {/* Filters & Live Search */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <HaraSelect
              value={filterOutlet}
              onChange={setFilterOutlet}
              ariaLabel="Filter Outlet"
              searchable
              searchPlaceholder="Cari outlet..."
              size="sm"
              className="w-44"
              options={[
                { value: 'ALL', label: 'Semua Outlet' },
                ...rawData.outlets.map((o) => ({
                  value: o.kode_outlet,
                  label: o.nama_outlet,
                  sublabel: o.kode_outlet,
                })),
              ]}
            />

            <HaraSelect
              value={filterDivisi}
              onChange={setFilterDivisi}
              ariaLabel="Filter Divisi"
              size="sm"
              className="w-36"
              options={[
                { value: 'ALL', label: 'Semua Divisi' },
                { value: 'Kitchen', label: 'Kitchen' },
                { value: 'Geprek', label: 'Geprek' },
                { value: 'Kasir', label: 'Kasir' },
                { value: 'Helper', label: 'Helper' },
              ]}
            />

            <HaraSelect
              value={filterStatus}
              onChange={setFilterStatus}
              ariaLabel="Filter Status Efektivitas"
              size="sm"
              className="w-44"
              options={[
                { value: 'ALL', label: 'Semua Status' },
                { value: 'Sangat Efektif', label: 'Sangat Efektif' },
                { value: 'Efektif', label: 'Efektif' },
                { value: 'Perlu Penguatan', label: 'Perlu Penguatan' },
                { value: 'Remedial', label: 'Remedial' },
                { value: 'Belum Diukur', label: 'Belum Diukur' },
              ]}
            />

            <div className="relative flex-1 sm:flex-none sm:w-52">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama kru..."
                className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-400"
              />
            </div>
          </div>
        </div>

        {/* Collapsible Formula Guide (Clean 1-line trigger, zero visual clutter) */}
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowMethodGuide((v) => !v)}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen size={13} className="text-[#96171B]" />
            <span>Bagaimana Indeks Efektivitas (IET) & 4 Level Kirkpatrick dihitung?</span>
            {showMethodGuide ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>

          {showMethodGuide && (
            <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-600">
              <div>
                <div className="font-bold text-slate-900">L1 · Reaksi & Kehadiran (15%)</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                  Survei kepuasan kelas onboarding, rasio kehadiran 10 sesi, atau skor reaksi trainer.
                </p>
              </div>
              <div>
                <div className="font-bold text-slate-900">L2 · Penguasaan Materi (35%)</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                  Skor praktik produk SOP, ujian mingguan, dan perbandingan Pre-Test ke Post-Test.
                </p>
              </div>
              <div>
                <div className="font-bold text-slate-900">L3 · Penerapan di Shift (30%)</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                  Evaluasi Gate OJT (H7–H30), observasi shift outlet, dan audit sikap budaya H.A.R.A.
                </p>
              </div>
              <div>
                <div className="font-bold text-slate-900">L4 · Dampak & Kesiapan (20%)</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                  Ketepatan waktu SOS, zero deviasi kritis HACCP, zero komplain, dan kelulusan mandiri.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. EXECUTIVE KPI STRIP (4 Clean Metric Cards, Tabular Figures)         */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Indeks Efektivitas Training */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="text-xs font-medium text-slate-500">Indeks Efektivitas (IET)</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
              {summary.avgIET !== null ? summary.avgIET : '—'}
            </span>
            <span className="text-xs font-mono text-slate-400">/ 100</span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span
              className={`font-semibold inline-flex items-center gap-1 ${
                summary.avgIET === null
                  ? 'text-slate-500'
                  : summary.avgIET >= 80
                  ? 'text-emerald-700'
                  : summary.avgIET >= 70
                  ? 'text-amber-700'
                  : 'text-rose-700'
              }`}
            >
              {summary.avgIET === null
                ? 'Menunggu data'
                : summary.avgIET >= 80
                ? 'Di atas target 80'
                : 'Di bawah target 80'}
            </span>
            <span className="text-slate-400 font-mono tabular-nums">{summary.measuredCrew} terukur</span>
          </div>
        </div>

        {/* KPI 2: Kenaikan Kompetensi (Pre -> Post) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="text-xs font-medium text-slate-500">Kenaikan Pre → Post Test</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
                summary.avgDelta === null
                  ? 'text-slate-900'
                  : summary.avgDelta >= 0
                  ? 'text-emerald-700'
                  : 'text-rose-700'
              }`}
            >
              {summary.avgDelta !== null
                ? `${summary.avgDelta > 0 ? '+' : ''}${summary.avgDelta}`
                : '—'}
            </span>
            <span className="text-xs text-slate-400">poin</span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-mono tabular-nums">
              {summary.avgPre !== null && summary.avgPost !== null
                ? `${summary.avgPre} → ${summary.avgPost}`
                : 'Input Pre & Post'}
            </span>
            <span className="font-mono tabular-nums text-slate-600">
              {summary.improvedPct !== null ? `${summary.improvedPct}% naik` : '-'}
            </span>
          </div>
        </div>

        {/* KPI 3: Kesiapan Mandiri */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="text-xs font-medium text-slate-500">Kru Baru Siap Mandiri</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
              {summary.readyPct}%
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              ({summary.readyCount}/{summary.measuredCrew})
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Skor IET ≥ 75 & zero kritis</span>
            <span className="font-mono tabular-nums text-slate-600">
              {summary.totalCrew} total kru
            </span>
          </div>
        </div>

        {/* KPI 4: Transfer TC ke Lapangan */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="text-xs font-medium text-slate-500">Transfer Lapangan (L3)</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
              {summary.avgL3 !== null ? summary.avgL3 : '—'}
            </span>
            {summary.tcToOutletGap !== null && (
              <span
                className={`text-xs font-mono tabular-nums font-semibold inline-flex items-center gap-0.5 ${
                  summary.tcToOutletGap >= -3 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {summary.tcToOutletGap >= 0 ? (
                  <TrendingUp size={12} />
                ) : (
                  <TrendingDown size={12} />
                )}
                {summary.tcToOutletGap > 0 ? `+${summary.tcToOutletGap}` : summary.tcToOutletGap} vs TC
              </span>
            )}
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-rose-700 font-semibold font-mono tabular-nums">
              {summary.remedialCount} remedial
            </span>
            <span className="text-amber-700 font-medium font-mono tabular-nums">
              {summary.needCoachingCount} perlu penguatan
            </span>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3. ANALYTICS + PRIORITY ACTION SPLIT (12-Col Balanced Grid)           */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 7 cols: Interactive Effectiveness Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold font-['Outfit'] text-slate-900">
                {chartTab === 'kirkpatrick'
                  ? 'Efektivitas 4 Level (Kirkpatrick)'
                  : chartTab === 'divisi'
                  ? 'Efektivitas & Transfer SOP per Divisi'
                  : 'Kurva Progres Gate OJT (H-7 s.d. H-30)'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {chartTab === 'kirkpatrick'
                  ? 'Rata-rata capaian tiap tahap efektivitas training dibanding standar minimal 80.'
                  : chartTab === 'divisi'
                  ? 'Perbandingan nilai penguasaan TC (L2) dengan penerapan lapangan outlet (L3).'
                  : 'Pertumbuhan skor evaluasi berkala kru baru selama 30 hari pertama.'}
              </p>
            </div>

            <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80 shrink-0 self-start">
              {(
                [
                  { id: 'kirkpatrick', label: '4 Level' },
                  { id: 'divisi', label: 'Per Divisi' },
                  { id: 'gates', label: 'Tren H7–H30' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartTab(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartTab === tab.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[250px] w-full pt-4">
            {summary.measuredCrew === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <BarChart3 size={24} className="text-slate-300 mb-2" />
                <div className="text-xs font-semibold text-slate-700">Belum ada data grafik untuk filter ini</div>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
                  Tambahkan pengukuran Pre-Test & Post-Test atau ubah filter outlet/divisi untuk melihat tren efektivitas.
                </p>
              </div>
            ) : chartTab === 'kirkpatrick' ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={kirkpatrickChartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="level" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    }}
                    formatter={(val: any) => [`${val} / 100`, 'Rata-rata']}
                  />
                  <ReferenceLine y={80} stroke="#96171B" strokeDasharray="4 4" label={{ value: 'Target 80', position: 'insideTopRight', fill: '#96171B', fontSize: 10 }} />
                  <Bar dataKey="skor" fill="#0F172A" radius={[8, 8, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            ) : chartTab === 'divisi' ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={divisionData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="divisi" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine y={80} stroke="#94A3B8" strokeDasharray="4 4" />
                  <Bar dataKey="avgL2" name="Penguasaan TC (L2)" fill="#0F172A" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="avgL3" name="Transfer Shift (L3)" fill="#96171B" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={gateTrendData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[50, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="target" name="Target Standar" stroke="#94A3B8" strokeDasharray="4 4" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="avgScore" name="Skor Aktual Kru" stroke="#96171B" strokeWidth={2.5} dot={{ r: 4, fill: '#96171B' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Quiet Legend Row */}
          <div className="pt-3 mt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-3">
              {chartTab === 'divisi' ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-slate-900 inline-block" />
                    Penguasaan TC (L2)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#96171B] inline-block" />
                    Transfer Shift Outlet (L3)
                  </span>
                </>
              ) : (
                <span>Standar efektivitas siap mandiri: minimal skor 75 (target unggul 80+)</span>
              )}
            </div>
            <span className="font-mono tabular-nums text-slate-400">
              Sampel: {summary.measuredCrew} kru
            </span>
          </div>
        </div>

        {/* Right 5 cols: Priority Coaching & Action Queue */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold font-['Outfit'] text-slate-900">
                  Prioritas Pendampingan Kru Baru
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Kru yang butuh coaching cepat, remedial, atau pengukuran awal.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums font-bold text-slate-600">
                {summary.remedialCount + summary.needCoachingCount + summary.unmeasuredCount} kru
              </span>
            </div>

            {priorityActionList.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <CheckCircle2 size={24} className="text-emerald-600 mx-auto" />
                <div className="text-xs font-bold text-slate-900">Semua kru baru dalam kategori Efektif</div>
                <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                  Tidak ada kru baru dengan skor di bawah standar atau deviasi kritis aktif pada filter ini.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 mt-1">
                {priorityActionList.map((crew) => {
                  const vis = getStatusVisual(crew.status);
                  const StatusIcon = vis.icon;
                  return (
                    <div key={crew.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {crew.namaKru}
                          </span>
                          <span className={`text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 ${vis.textColor}`}>
                            <StatusIcon size={12} />
                            {crew.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {crew.divisi} · {crew.hariKerja} Hari · {crew.namaOutlet}
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                          {crew.rekomendasiTindakan}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className="text-xs font-mono tabular-nums font-bold text-slate-900">
                          {crew.ietScore !== null ? `${crew.ietScore}` : '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => openMeasurementModal(crew)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-slate-400 bg-slate-50 hover:bg-white text-[11px] font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Ukur
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Diagnostic Summary Footer */}
          <div className="pt-3 mt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between gap-2">
            <span>
              {summary.tcToOutletGap !== null && summary.tcToOutletGap <= -6
                ? `Perhatian: Nilai lapangan lebih rendah ${Math.abs(summary.tcToOutletGap)} poin dari hasil TC.`
                : 'Transfer keterampilan dari kelas ke shift outlet terjaga stabil.'}
            </span>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 4. CREW EFFECTIVENESS MATRIX (Desktop Table + Mobile Cards)            */}
      {/* ===================================================================== */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold font-['Outfit'] text-slate-900">
              Daftar Efektivitas Training per Kru
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Menampilkan <span className="font-mono tabular-nums font-semibold text-slate-700">{filteredProfiles.length}</span> dari{' '}
              <span className="font-mono tabular-nums">{segmentProfiles.length}</span> kru · Klik Detail untuk melihat sumber data asli.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <HaraSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as SortOption)}
              options={[
                { value: 'priority', label: 'Urutkan: Prioritas Pendampingan' },
                { value: 'iet_desc', label: 'Urutkan: IET Tertinggi' },
                { value: 'delta_desc', label: 'Urutkan: Kenaikan Pre→Post Tertinggi' },
                { value: 'tenure_asc', label: 'Urutkan: Masa Kerja Paling Baru' },
                { value: 'name_asc', label: 'Urutkan: Nama A–Z' },
              ]}
              icon={<SlidersHorizontal size={13} />}
              compact
              className="w-[240px]"
              ariaLabel="Urutkan daftar kru"
            />
          </div>
        </div>

        {filteredProfiles.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <Users size={26} className="text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-800">Tidak ada kru yang sesuai filter</div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Coba reset filter pencarian, atau alihkan ke segmen "Semua Kru Training" untuk melihat kru di luar masa kerja 1–45 hari.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Reset Filter
              </button>
              <button
                type="button"
                onClick={() => openMeasurementModal()}
                className="px-3.5 py-2 rounded-xl bg-[#96171B] hover:bg-[#7D1216] text-xs font-bold text-white cursor-pointer"
              >
                + Input Pengukuran Baru
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-5">Nama Kru & Info Penempatan</th>
                    <th className="py-3 px-3 text-right">Pre → Post</th>
                    <th className="py-3 px-3">Instrumen Resmi v2</th>
                    <th className="py-3 px-3 text-center">L1 · L2 · L3 · L4</th>
                    <th className="py-3 px-3 text-right">Indeks IET</th>
                    <th className="py-3 px-3">Status Efektivitas</th>
                    <th className="py-3 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredProfiles.map((crew) => {
                    const vis = getStatusVisual(crew.status);
                    const StatusIcon = vis.icon;
                    return (
                      <tr key={crew.id} className="hover:bg-slate-50/75 transition-colors">
                        {/* Name & Clean Unboxed Metadata */}
                        <td className="py-3.5 px-5">
                          <div className="font-bold text-slate-900">{crew.namaKru}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{crew.divisi}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{crew.hariKerja} Hari</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[180px]">{crew.namaOutlet}</span>
                          </div>
                        </td>

                        {/* Pre -> Post Delta */}
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                          {crew.preScore !== null && crew.postScore !== null ? (
                            <div>
                              <span className="text-slate-500">{crew.preScore}</span>
                              <span className="text-slate-300 mx-1">→</span>
                              <span className="font-bold text-slate-900">{crew.postScore}</span>
                              <div
                                className={`text-[10.5px] font-semibold mt-0.5 ${
                                  (crew.deltaScore ?? 0) > 0
                                    ? 'text-emerald-700'
                                    : (crew.deltaScore ?? 0) < 0
                                    ? 'text-rose-700'
                                    : 'text-slate-500'
                                }`}
                              >
                                {crew.deltaScore !== null
                                  ? `${crew.deltaScore > 0 ? '+' : ''}${crew.deltaScore} poin`
                                  : '0 poin'}
                              </div>
                            </div>
                          ) : crew.postScore !== null ? (
                            <div>
                              <span className="font-bold text-slate-900">{crew.postScore}</span>
                              <div className="text-[10px] text-slate-400">Belum ada Pre</div>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        {/* Instrumen Resmi v2: Uji Lisan & Praktik OJT */}
                        <td className="py-3.5 px-3 font-mono tabular-nums text-[11px]">
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => openCrewInV2Tab('uji_lisan_v2', crew.namaKru, crew.kodeOutlet)}
                              className="block text-left hover:underline cursor-pointer"
                            >
                              <span className="font-sans text-slate-500">Lisan: </span>
                              {crew.ujiLisanV2 ? (
                                <span
                                  className={`font-bold ${
                                    crew.ujiLisanV2.keputusan === 'LULUS'
                                      ? 'text-emerald-700'
                                      : 'text-rose-700'
                                  }`}
                                >
                                  {crew.ujiLisanV2.skor}/75 ({crew.ujiLisanV2.keputusan})
                                </span>
                              ) : (
                                <span className="text-slate-400">Belum uji</span>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openCrewInV2Tab('praktik_ojt_v2', crew.namaKru, crew.kodeOutlet)}
                              className="block text-left hover:underline cursor-pointer"
                            >
                              <span className="font-sans text-slate-500">Praktik: </span>
                              {crew.praktikOjtV2 ? (
                                <span
                                  className={`font-bold ${
                                    crew.praktikOjtV2.keputusan === 'TUNTAS'
                                      ? 'text-emerald-700'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {crew.praktikOjtV2.capaianPersen.toFixed(0)}% ({crew.praktikOjtV2.keputusan})
                                </span>
                              ) : (
                                <span className="text-slate-400">0/97</span>
                              )}
                            </button>
                          </div>
                        </td>

                        {/* 4-Level Compact Numeric Strip */}
                        <td className="py-3.5 px-3">
                          <div className="grid grid-cols-4 gap-1.5 max-w-[200px] mx-auto text-center font-mono tabular-nums">
                            {[
                              { label: 'L1', val: crew.l1Reaksi },
                              { label: 'L2', val: crew.l2Kompetensi },
                              { label: 'L3', val: crew.l3Perilaku },
                              { label: 'L4', val: crew.l4Dampak },
                            ].map((lvl) => (
                              <div key={lvl.label} className="space-y-1">
                                <div className="text-[10px] text-slate-400">{lvl.label}</div>
                                <div
                                  className={`text-xs font-bold ${
                                    lvl.val === null
                                      ? 'text-slate-300'
                                      : lvl.val >= 80
                                      ? 'text-slate-900'
                                      : lvl.val >= 70
                                      ? 'text-amber-700'
                                      : 'text-rose-700'
                                  }`}
                                >
                                  {lvl.val !== null ? Math.round(lvl.val) : '—'}
                                </div>
                                <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      lvl.val === null
                                        ? 'bg-transparent'
                                        : lvl.val >= 80
                                        ? 'bg-emerald-500'
                                        : lvl.val >= 70
                                        ? 'bg-amber-500'
                                        : 'bg-rose-500'
                                    }`}
                                    style={{ width: `${lvl.val ?? 0}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>

                        {/* IET Score */}
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                          {crew.ietScore !== null ? (
                            <div className="inline-flex flex-col items-end">
                              <span className="text-sm font-bold text-slate-900">{crew.ietScore}</span>
                              <span className="text-[10px] text-slate-400">
                                {crew.practiceCount} praktik · {crew.examCount} ujian
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        {/* Status with explicit icon + text */}
                        <td className="py-3.5 px-3">
                          <div className={`inline-flex items-center gap-1.5 font-semibold text-xs ${vis.textColor}`}>
                            <StatusIcon size={14} />
                            <span>{crew.status}</span>
                          </div>
                          {crew.criticalFailCount > 0 && (
                            <div className="text-[10.5px] text-rose-600 mt-0.5">
                              {crew.criticalFailCount} deviasi kritis SOP
                            </div>
                          )}
                        </td>

                        {/* Row Actions */}
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailCrew(crew)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Detail
                            </button>
                            <button
                              type="button"
                              onClick={() => openMeasurementModal(crew)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Ukur
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List (Zero Horizontal Overflow, >=44px Touch Targets) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredProfiles.map((crew) => {
                const vis = getStatusVisual(crew.status);
                const StatusIcon = vis.icon;
                return (
                  <div key={crew.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 truncate">{crew.namaKru}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {crew.divisi} · {crew.hariKerja} Hari · {crew.namaOutlet}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                          {crew.ietScore !== null ? crew.ietScore : '—'}
                        </div>
                        <div className={`text-[11px] font-semibold inline-flex items-center gap-1 ${vis.textColor}`}>
                          <StatusIcon size={12} />
                          <span>{crew.status}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-center font-mono tabular-nums">
                      {[
                        { label: 'L1 Reaksi', val: crew.l1Reaksi },
                        { label: 'L2 Belajar', val: crew.l2Kompetensi },
                        { label: 'L3 Shift', val: crew.l3Perilaku },
                        { label: 'L4 Dampak', val: crew.l4Dampak },
                      ].map((lvl) => (
                        <div key={lvl.label}>
                          <div className="text-[10px] text-slate-400 font-sans">{lvl.label}</div>
                          <div className="text-xs font-bold text-slate-800 mt-0.5">
                            {lvl.val !== null ? Math.round(lvl.val) : '—'}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {crew.preScore !== null && crew.postScore !== null
                          ? `Pre ${crew.preScore} → Post ${crew.postScore} (${(crew.deltaScore ?? 0) > 0 ? '+' : ''}${crew.deltaScore})`
                          : 'Belum ada data Pre → Post'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailCrew(crew)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => openMeasurementModal(crew)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-900 text-xs font-semibold text-white cursor-pointer"
                        >
                          Ukur
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ===================================================================== */}
      {/* MODAL A: DETAIL AUDIT EFEKTIVITAS PER KRU                             */}
      {/* ===================================================================== */}
      {detailCrew && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setDetailCrew(null)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-base font-bold font-['Outfit'] text-slate-900 truncate">
                  Rincian Efektivitas Training — {detailCrew.namaKru}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {detailCrew.divisi} · {detailCrew.namaOutlet} · {detailCrew.sumberKruBaru}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailCrew(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup detail"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* Top Score Strip */}
              <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-[11px] text-slate-500">Indeks Efektivitas (IET)</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {detailCrew.ietScore !== null ? detailCrew.ietScore : '—'}
                    <span className="text-xs font-normal text-slate-400"> / 100</span>
                  </div>
                  <div className={`text-xs font-semibold mt-0.5 ${getStatusVisual(detailCrew.status).textColor}`}>
                    {detailCrew.status}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-slate-500">Progres Pre → Post</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {detailCrew.preScore ?? '—'} → {detailCrew.postScore ?? '—'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {detailCrew.deltaScore !== null
                      ? `Perubahan ${detailCrew.deltaScore > 0 ? '+' : ''}${detailCrew.deltaScore} poin`
                      : 'Belum lengkap'}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-slate-500">Evaluasi Terakhir</div>
                  <div className="text-sm font-bold text-slate-900 mt-1.5">
                    {formatDateShort(detailCrew.lastEvaluatedAt)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Masa kerja {detailCrew.hariKerja} hari
                  </div>
                </div>
              </div>

              {/* 4-Level Breakdown */}
              <div className="space-y-3">
                <div className="font-bold text-slate-900">Breakdown 4 Level Kirkpatrick</div>
                <div className="space-y-2.5">
                  {[
                    {
                      title: 'L1 · Reaksi & Kehadiran (15%)',
                      val: detailCrew.l1Reaksi,
                      meta: detailCrew.batchName
                        ? `Batch ${detailCrew.batchName} · Kehadiran ${detailCrew.attendancePct ?? '-'}%`
                        : 'Dari input survei / kehadiran onboarding',
                    },
                    {
                      title: 'L2 · Penguasaan Materi & SOP (35%)',
                      val: detailCrew.l2Kompetensi,
                      meta: `${detailCrew.practiceCount} sesi praktik (rata-rata ${detailCrew.avgPracticeScore ?? '-'}) · ${detailCrew.examCount} ujian (rata-rata ${detailCrew.avgExamScore ?? '-'})`,
                    },
                    {
                      title: 'L3 · Penerapan Perilaku di Shift (30%)',
                      val: detailCrew.l3Perilaku,
                      meta: `${detailCrew.observasiCount} observasi shift (${detailCrew.observasiSesuaiPct ?? '-'}% sesuai) · Sikap H.A.R.A ${detailCrew.attitudeScore ?? '-'}`,
                    },
                    {
                      title: 'L4 · Dampak Operasional & Kesiapan (20%)',
                      val: detailCrew.l4Dampak,
                      meta: `SOS tepat waktu ${detailCrew.sosOnTimePct ?? '-'}% · Deviasi kritis ${detailCrew.criticalFailCount} · Keluhan ${detailCrew.complaintCount}`,
                    },
                  ].map((row) => (
                    <div key={row.title} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800">{row.title}</span>
                        <span className="font-mono tabular-nums font-bold text-slate-900">
                          {row.val !== null ? `${row.val} / 100` : 'Belum ada data'}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.val === null
                              ? 'bg-transparent'
                              : row.val >= 80
                              ? 'bg-emerald-600'
                              : row.val >= 70
                              ? 'bg-amber-500'
                              : 'bg-rose-600'
                          }`}
                          style={{ width: `${row.val ?? 0}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-500">{row.meta}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Gate OJT Progression Strip */}
              <div className="pt-3 border-t border-slate-100">
                <div className="font-bold text-slate-900 mb-2">Rekam Gate Evaluation OJT 30 Hari</div>
                <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums">
                  {[
                    { label: 'Gate 1 (H-7)', val: detailCrew.gateScores.g1 },
                    { label: 'Gate 2 (H-14)', val: detailCrew.gateScores.g2 },
                    { label: 'Gate 3 (H-21)', val: detailCrew.gateScores.g3 },
                    { label: 'Gate 4 (H-30)', val: detailCrew.gateScores.g4 },
                  ].map((g) => (
                    <div key={g.label} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[10px] font-sans text-slate-500">{g.label}</div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {g.val !== null ? g.val : '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Diagnostic & Action Plan */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="font-bold text-slate-900">Analisis & Rekomendasi Tindak Lanjut</div>
                <p className="text-slate-700 leading-relaxed">{detailCrew.ringkasanDiagnostik}</p>
                <p className="text-slate-600 leading-relaxed">
                  <strong className="text-slate-900">Langkah disarankan:</strong> {detailCrew.rekomendasiTindakan}
                </p>
                {(detailCrew.catatanKekuatan || detailCrew.catatanKelemahan || detailCrew.catatanActionPlan) && (
                  <div className="pt-2 mt-2 border-t border-slate-200/80 space-y-1 text-[11px] text-slate-600">
                    {detailCrew.catatanKekuatan && (
                      <div>
                        <strong className="text-slate-800">Kekuatan:</strong> {detailCrew.catatanKekuatan}
                      </div>
                    )}
                    {detailCrew.catatanKelemahan && (
                      <div>
                        <strong className="text-slate-800">Area Perbaikan:</strong> {detailCrew.catatanKelemahan}
                      </div>
                    )}
                    {detailCrew.catatanActionPlan && (
                      <div>
                        <strong className="text-slate-800">Rencana Trainer:</strong> {detailCrew.catatanActionPlan}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
              {onOpenRaporKru ? (
                <button
                  type="button"
                  onClick={() => {
                    const name = detailCrew.namaKru;
                    setDetailCrew(null);
                    onOpenRaporKru(name);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText size={14} />
                  <span>Buka Rapor Kru</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailCrew;
                    setDetailCrew(null);
                    openCrewInV2Tab('uji_lisan_v2', target.namaKru, target.kodeOutlet);
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  Uji Lisan v2
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = detailCrew;
                    setDetailCrew(null);
                    openCrewInV2Tab('praktik_ojt_v2', target.namaKru, target.kodeOutlet);
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  Praktik 97 Item
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = detailCrew;
                    setDetailCrew(null);
                    openMeasurementModal(target);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#96171B] hover:bg-[#7D1216] text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                >
                  Perbarui Pengukuran
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL B: FORM INPUT / PERBARUI PENGUKURAN EFEKTIVITAS                 */}
      {/* ===================================================================== */}
      {measureModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setMeasureModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold font-['Outfit'] text-slate-900">
                  Input Pengukuran Efektivitas Training Kru Baru
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Catat skor Pre-Test, Post-Test, dan evaluasi 4 Level Kirkpatrick untuk melacak dampak training.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMeasureModalOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup form"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveMeasurement} className="flex flex-col flex-1 min-h-0">
              <div className="p-6 overflow-y-auto space-y-5 text-xs">
                {/* Crew Picker */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Pilih Kru</label>
                    <HaraSelect
                      value={formState.kruKey}
                      onChange={handleSelectCrewInModal}
                      options={[
                        { value: '', label: '-- Pilih dari daftar kru --' },
                        ...allProfiles.map((p) => ({
                          value: p.kruId,
                          label: p.namaKru,
                          sublabel: `${p.divisi} · ${p.hariKerja} Hari${p.isNewCrew ? ' · Kru Baru' : ''}`,
                        })),
                      ]}
                      placeholder="-- Pilih dari daftar kru --"
                      searchable
                      searchPlaceholder="Cari nama kru..."
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Fokus Modul / SOP</label>
                    <input
                      type="text"
                      value={formState.sopFokus}
                      onChange={(e) => setFormState((s) => ({ ...s, sopFokus: e.target.value }))}
                      placeholder="Contoh: Goreng Ayam RnD & Sambal Bawang"
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>

                {/* Pre-Test vs Post-Test */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">1. Perbandingan Pre-Test vs Post-Test</span>
                    {formState.kruKey && (
                      <button
                        type="button"
                        onClick={handleAutoFillFromSystem}
                        className="text-[11px] font-semibold text-[#96171B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw size={11} />
                        <span>Muat dari Data Sistem</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Skor Awal (Pre-Test)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={formState.skorAwal}
                        onChange={(e) => setFormState((s) => ({ ...s, skorAwal: e.target.value }))}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono tabular-nums font-bold text-slate-900 focus:outline-none focus:border-slate-400"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Skor Akhir (Post-Test)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={formState.skorAkhir}
                        onChange={(e) => setFormState((s) => ({ ...s, skorAkhir: e.target.value }))}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono tabular-nums font-bold text-slate-900 focus:outline-none focus:border-slate-400"
                        required
                      />
                    </div>

                    <div className="min-h-[40px] px-3 py-2 rounded-xl bg-white border border-slate-200 flex flex-col justify-center">
                      <span className="text-[10px] text-slate-400">Kenaikan (Delta)</span>
                      <span
                        className={`font-mono tabular-nums font-bold text-sm ${
                          (liveFormPreview.delta ?? 0) > 0
                            ? 'text-emerald-700'
                            : (liveFormPreview.delta ?? 0) < 0
                            ? 'text-rose-700'
                            : 'text-slate-700'
                        }`}
                      >
                        {liveFormPreview.delta !== null
                          ? `${liveFormPreview.delta > 0 ? '+' : ''}${liveFormPreview.delta} poin`
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4-Level Kirkpatrick Sliders */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">2. Penilaian 4 Level Efektivitas (0–100)</span>
                    <span className="font-mono tabular-nums text-xs font-bold text-slate-900">
                      Preview IET: {liveFormPreview.iet} ({liveFormPreview.status})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          key: 'l1Reaksi',
                          label: 'L1 · Reaksi & Antusiasme (15%)',
                          hint: 'Kepuasan materi, kehadiran, keaktifan belajar',
                        },
                        {
                          key: 'l2Kompetensi',
                          label: 'L2 · Penguasaan SOP (35%)',
                          hint: 'Hasil ujian teori & praktik produk saat training',
                        },
                        {
                          key: 'l3Perilaku',
                          label: 'L3 · Penerapan di Shift (30%)',
                          hint: 'Konsistensi menjalankan SOP saat kerja nyata',
                        },
                        {
                          key: 'l4Dampak',
                          label: 'L4 · Dampak & Kesiapan (20%)',
                          hint: 'Kecepatan SOS, kualitas produk, zero komplain',
                        },
                      ] as const
                    ).map((field) => (
                      <div key={field.key} className="p-3 rounded-xl border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="font-semibold text-slate-800">{field.label}</label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={formState[field.key]}
                            onChange={(e) =>
                              setFormState((s) => ({
                                ...s,
                                [field.key]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                              }))
                            }
                            className="w-16 px-2 py-1 rounded-lg border border-slate-200 text-right font-mono tabular-nums font-bold text-slate-900"
                          />
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={formState[field.key]}
                          onChange={(e) =>
                            setFormState((s) => ({ ...s, [field.key]: Number(e.target.value) }))
                          }
                          className="w-full accent-[#96171B] cursor-pointer"
                        />
                        <div className="text-[10.5px] text-slate-500">{field.hint}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Qualitative Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Kekuatan Utama Kru</label>
                    <textarea
                      rows={2}
                      value={formState.catatanKekuatan}
                      onChange={(e) => setFormState((s) => ({ ...s, catatanKekuatan: e.target.value }))}
                      placeholder="Contoh: Cepat menangkap urutan penepungan & rapi menjaga meja."
                      className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Hambatan / Area Perbaikan</label>
                    <textarea
                      rows={2}
                      value={formState.catatanKelemahan}
                      onChange={(e) => setFormState((s) => ({ ...s, catatanKelemahan: e.target.value }))}
                      placeholder="Contoh: Masih panik saat antrean jam makan siang."
                      className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Rencana Tindak Lanjut Trainer / Mentor</label>
                  <textarea
                    rows={2}
                    value={formState.catatanActionPlan}
                    onChange={(e) => setFormState((s) => ({ ...s, catatanActionPlan: e.target.value }))}
                    placeholder="Contoh: Shadowing 2 shift jam sibuk bersama senior kitchen sebelum evaluasi Gate 2."
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMeasureModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!formState.namaKru.trim()}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#96171B] hover:bg-[#7D1216] disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
                >
                  Simpan Pengukuran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
};

