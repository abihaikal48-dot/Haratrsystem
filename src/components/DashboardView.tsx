import React, { useState, useEffect, useMemo } from 'react';
import {
  Store,
  Users,
  Award,
  AlertTriangle,
  ClipboardCheck,
  Clock,
  Link2,
  Copy,
  Check,
  X,
  ArrowRight,
  BookOpen,
  FileWarning,
  GraduationCap,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import { db } from '../lib/storage';
import {
  CoachingLog,
  HasilUjianKruMingguan,
  KartuKeluhan,
  Kru,
  OJTCrewMonitoringRecord,
  Outlet,
  PenilaianPraktikOnboardingProduk,
  TNA,
} from '../types';
import { NavTab } from './Sidebar';
import { ModernDashboardCharts } from './analytics/ModernDashboardCharts';
import { resolveRealOutletName } from '../lib/googleSheetSync';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
  selectedOutletCode: string;
  onOpenAICoach?: () => void;
  onSelectOutletCode: (code: string) => void;
}

type ExecDashTab = 'outlets' | 'ujian' | 'ojt' | 'keluhan_tna';

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  selectedOutletCode,
  onOpenAICoach,
  onSelectOutletCode,
}) => {
  const [outlets, setOutlets] = useState<Outlet[]>(() => db.getTable<Outlet>('outlets'));
  const [kruList, setKruList] = useState<Kru[]>(() => db.getTable<Kru>('kru'));
  const [practiceAssessments, setPracticeAssessments] = useState<PenilaianPraktikOnboardingProduk[]>(
    () => db.getPenilaianPraktikProduk()
  );
  const [examResults, setExamResults] = useState<HasilUjianKruMingguan[]>(
    () => db.getTable<HasilUjianKruMingguan>('hasil_ujian_mingguan')
  );
  const [ojtList, setOjtList] = useState<OJTCrewMonitoringRecord[]>(() => db.getOJTMonitoring());
  const [coachingList, setCoachingList] = useState<CoachingLog[]>(
    () => db.getTable<CoachingLog>('coaching')
  );
  const [keluhanList, setKeluhanList] = useState<KartuKeluhan[]>(
    () => db.getTable<KartuKeluhan>('kartu_keluhan')
  );
  const [tnaList, setTnaList] = useState<TNA[]>(() => db.getTable<TNA>('tna'));

  const [activeTab, setActiveTab] = useState<ExecDashTab>('outlets');

  // Share Portal Ujian Modal
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareOutletCode, setShareOutletCode] = useState('');
  const [shareNamaKru, setShareNamaKru] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const reloadData = () => {
    setOutlets(db.getTable<Outlet>('outlets'));
    setKruList(db.getTable<Kru>('kru'));
    setPracticeAssessments(db.getPenilaianPraktikProduk());
    setExamResults(db.getTable<HasilUjianKruMingguan>('hasil_ujian_mingguan'));
    setOjtList(db.getOJTMonitoring());
    setCoachingList(db.getTable<CoachingLog>('coaching'));
    setKeluhanList(db.getTable<KartuKeluhan>('kartu_keluhan'));
    setTnaList(db.getTable<TNA>('tna'));
  };

  useEffect(() => {
    reloadData();
    const unsub = db.subscribe('*', reloadData);
    return () => unsub();
  }, []);

  const matchesOutletScope = (rawCodeOrName?: string): boolean => {
    if (selectedOutletCode === 'ALL') return true;
    if (!rawCodeOrName) return false;
    const selectedObj = outlets.find((o) => o.kode_outlet === selectedOutletCode);
    const targetName = (selectedObj?.nama_outlet || resolveRealOutletName(selectedOutletCode))
      .toLowerCase()
      .trim();
    const candidateName = resolveRealOutletName(rawCodeOrName).toLowerCase().trim();
    return (
      rawCodeOrName.toLowerCase().trim() === selectedOutletCode.toLowerCase().trim() ||
      candidateName === targetName
    );
  };

  const activeOutlets = useMemo(
    () => outlets.filter((o) => o.status_aktif !== 'Nonaktif'),
    [outlets]
  );

  const scopedKru = useMemo(
    () =>
      kruList.filter(
        (k) => k.status_aktif !== 'Nonaktif' && matchesOutletScope(k.kode_outlet)
      ),
    [kruList, selectedOutletCode, outlets]
  );

  const scopedPractices = useMemo(
    () =>
      practiceAssessments.filter((p) =>
        matchesOutletScope(p.outlet_penempatan || p.nama_outlet || p.kode_outlet)
      ),
    [practiceAssessments, selectedOutletCode, outlets]
  );

  const scopedExams = useMemo(
    () => examResults.filter((ex) => matchesOutletScope(ex.kode_outlet)),
    [examResults, selectedOutletCode, outlets]
  );

  const scopedOjt = useMemo(
    () => ojtList.filter((o) => matchesOutletScope(o.kode_outlet)),
    [ojtList, selectedOutletCode, outlets]
  );

  const scopedKeluhan = useMemo(
    () => keluhanList.filter((k) => matchesOutletScope(k.kode_outlet)),
    [keluhanList, selectedOutletCode, outlets]
  );

  const scopedTna = useMemo(
    () => tnaList.filter((t) => matchesOutletScope(t.kode_outlet)),
    [tnaList, selectedOutletCode, outlets]
  );

  const avgCompetency = useMemo(() => {
    const scores: number[] = [];
    scopedPractices.forEach((p) => {
      if (typeof p.skor_akhir === 'number') scores.push(p.skor_akhir);
    });
    scopedExams.forEach((ex) => {
      if (typeof ex.skor_akhir_komposit === 'number') scores.push(ex.skor_akhir_komposit);
    });
    if (scores.length === 0) return null;
    return Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1));
  }, [scopedPractices, scopedExams]);

  const practicePassRate = useMemo(() => {
    if (scopedPractices.length === 0) return 0;
    const passed = scopedPractices.filter((p) => (p.skor_akhir ?? 0) >= 70 && !p.gagal_titik_kritis).length;
    return Math.round((passed / scopedPractices.length) * 100);
  }, [scopedPractices]);

  const onTimeRate = useMemo(() => {
    const timed = scopedPractices.filter((p) => (p.waktu_detik || p.durasi_detik || 0) > 0 && (p.target_detik || p.standar_durasi_detik || 0) > 0);
    if (timed.length === 0) return 0;
    const onTime = timed.filter((p) => (p.waktu_detik || p.durasi_detik || 0) <= (p.target_detik || p.standar_durasi_detik || 0)).length;
    return Math.round((onTime / timed.length) * 100);
  }, [scopedPractices]);

  const avgOjtProgress = useMemo(() => {
    if (scopedOjt.length === 0) return 0;
    return Math.round(
      scopedOjt.reduce((sum, o) => sum + (o.progres_persen ?? 0), 0) / scopedOjt.length
    );
  }, [scopedOjt]);

  const openKeluhanCount = useMemo(
    () => scopedKeluhan.filter((k) => k.status !== 'Selesai').length,
    [scopedKeluhan]
  );

  const openTnaCount = useMemo(
    () => scopedTna.filter((t) => t.status !== 'Selesai').length,
    [scopedTna]
  );

  // Outlet Scorecard Rows (urutkan yang paling banyak evaluasi dulu)
  const outletScorecards = useMemo(() => {
    return activeOutlets
      .map((o) => {
        const targetName = resolveRealOutletName(o.nama_outlet || o.kode_outlet).toLowerCase();
        const kruCount = kruList.filter(
          (k) =>
            k.status_aktif !== 'Nonaktif' &&
            (k.kode_outlet === o.kode_outlet ||
              resolveRealOutletName(k.kode_outlet).toLowerCase() === targetName)
        ).length;
        const oPractices = practiceAssessments.filter(
          (p) =>
            p.kode_outlet === o.kode_outlet ||
            resolveRealOutletName(p.outlet_penempatan || p.nama_outlet || p.kode_outlet).toLowerCase() ===
              targetName
        );
        const oExams = examResults.filter(
          (ex) =>
            ex.kode_outlet === o.kode_outlet ||
            resolveRealOutletName(ex.kode_outlet).toLowerCase() === targetName
        );
        const allScores = [
          ...oPractices.map((p) => p.skor_akhir ?? 0),
          ...oExams.map((ex) => ex.skor_akhir_komposit ?? 0),
        ];
        const avgSkor =
          allScores.length > 0
            ? Number((allScores.reduce((a, b) => a + b, 0) / allScores.length).toFixed(1))
            : null;
        const passCount = oPractices.filter((p) => (p.skor_akhir ?? 0) >= 70 && !p.gagal_titik_kritis).length;
        const passRate = oPractices.length > 0 ? Math.round((passCount / oPractices.length) * 100) : null;
        const openIssues =
          keluhanList.filter(
            (k) =>
              k.status !== 'Selesai' &&
              (k.kode_outlet === o.kode_outlet ||
                resolveRealOutletName(k.kode_outlet).toLowerCase() === targetName)
          ).length +
          tnaList.filter(
            (t) =>
              t.status !== 'Selesai' &&
              (t.kode_outlet === o.kode_outlet ||
                resolveRealOutletName(t.kode_outlet).toLowerCase() === targetName)
          ).length;

        return {
          outlet: o,
          kruCount,
          sessionCount: oPractices.length + oExams.length,
          avgSkor,
          passRate,
          openIssues,
        };
      })
      .sort((a, b) => b.sessionCount - a.sessionCount);
  }, [activeOutlets, kruList, practiceAssessments, examResults, keluhanList, tnaList]);

  // Share Portal Exam Link
  const effectiveShareOutlet =
    shareOutletCode ||
    (selectedOutletCode !== 'ALL' ? selectedOutletCode : outlets[0]?.kode_outlet || 'Kantor Lempongsari');

  const generatedExamLink = useMemo(() => {
    const base = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
    const params = new URLSearchParams();
    if (effectiveShareOutlet) params.set('outlet', effectiveShareOutlet);
    if (shareNamaKru.trim()) params.set('nama', shareNamaKru.trim());
    return `${base}#ujian?${params.toString()}`;
  }, [effectiveShareOutlet, shareNamaKru]);

  const handleCopyExamLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(generatedExamLink).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Executive Command Header */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#96171B]">
              HARA Chicken · Ringkasan Operasional &amp; Pelatihan Kru
            </div>
            <h1 className="font-['Outfit'] text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Dashboard Eksekutif HARA
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-3xl">
              Pantau kesiapan cabang, hasil praktik SOP (Prosedur 50% · Waktu 30% · Knowledge 20%), ujian kru, progres OJT, dan tindak lanjut TNA secara langsung.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('kurikulum-onboarding')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ClipboardCheck size={14} />
              <span>Penilaian Praktik</span>
            </button>

            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Link2 size={14} className="text-[#96171B]" />
              <span>Link Ujian Kru</span>
            </button>

            {onOpenAICoach && (
              <button
                type="button"
                onClick={onOpenAICoach}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles size={14} />
                <span>AI Coach</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4 Executive KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Outlet &amp; Kru Aktif</span>
            <Store size={17} className="text-slate-400" />
          </div>
          <div>
            <div className="font-['Outfit'] text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
              {scopedKru.length}
            </div>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              {activeOutlets.length} cabang aktif · {coachingList.length} sesi coaching
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Rata-Rata Kompetensi</span>
            <Award size={17} className="text-[#96171B]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-['Outfit'] text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
                {avgCompetency !== null ? avgCompetency : '—'}
              </span>
              {scopedPractices.length > 0 && (
                <span className="text-xs font-bold text-emerald-700 tabular-nums">
                  {practicePassRate}% lulus
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              {scopedPractices.length} praktik SOP · {scopedExams.length} ujian kru (KKM 70)
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Ketepatan Waktu &amp; OJT</span>
            <Clock size={17} className="text-emerald-600" />
          </div>
          <div>
            <div className="font-['Outfit'] text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
              {onTimeRate}%
            </div>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              Praktik tepat waktu · OJT rata-rata {avgOjtProgress}% ({scopedOjt.length} kru)
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Tindak Lanjut Terbuka</span>
            <AlertTriangle
              size={17}
              className={openKeluhanCount + openTnaCount > 0 ? 'text-amber-600' : 'text-slate-400'}
            />
          </div>
          <div>
            <div className="font-['Outfit'] text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
              {openKeluhanCount + openTnaCount}
            </div>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              {openKeluhanCount} keluhan terbuka · {openTnaCount} TNA aktif
            </p>
          </div>
        </div>
      </section>

      {/* Operational & Competency Charts */}
      <ModernDashboardCharts
        outlets={activeOutlets}
        practiceAssessments={scopedPractices}
        examResults={scopedExams}
        tnaList={scopedTna}
        selectedOutletCode={selectedOutletCode}
      />

      {/* Quick Navigation Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('kurikulum-onboarding')}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#96171B]/50 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#96171B] flex items-center justify-center shrink-0">
              <ClipboardCheck size={18} />
            </div>
            <div className="min-w-0">
              <div className="font-['Outfit'] font-bold text-sm text-slate-900 truncate">
                Praktik Produk SOP
              </div>
              <div className="text-xs text-slate-500 truncate">Stopwatch, Batch &amp; Catatan</div>
            </div>
          </div>
          <ArrowRight size={15} className="text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('laporan-diagnostik')}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#96171B]/50 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <BarChart3 size={18} />
            </div>
            <div className="min-w-0">
              <div className="font-['Outfit'] font-bold text-sm text-slate-900 truncate">
                Analitik Onboarding
              </div>
              <div className="text-xs text-slate-500 truncate">Grafik Outlet, Produk &amp; Waktu</div>
            </div>
          </div>
          <ArrowRight size={15} className="text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('monitoring-training')}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#96171B]/50 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Users size={18} />
            </div>
            <div className="min-w-0">
              <div className="font-['Outfit'] font-bold text-sm text-slate-900 truncate">
                Monitoring OJT 30 Hari
              </div>
              <div className="text-xs text-slate-500 truncate">Progres evaluasi &amp; kesiapan kru</div>
            </div>
          </div>
          <ArrowRight size={15} className="text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tna-rencana')}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#96171B]/50 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <FileWarning size={18} />
            </div>
            <div className="min-w-0">
              <div className="font-['Outfit'] font-bold text-sm text-slate-900 truncate">
                TNA &amp; Rencana Training
              </div>
              <div className="text-xs text-slate-500 truncate">{openTnaCount} temuan butuh tindak lanjut</div>
            </div>
          </div>
          <ArrowRight size={15} className="text-slate-400 shrink-0" />
        </button>
      </section>

      {/* Detail Tabs */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-6 pt-3 border-b border-slate-200 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'outlets' as ExecDashTab, label: `Skor Outlet (${activeOutlets.length})`, icon: Store },
            { id: 'ujian' as ExecDashTab, label: `Ujian Kru (${scopedExams.length})`, icon: BookOpen },
            { id: 'ojt' as ExecDashTab, label: `OJT 30 Hari (${scopedOjt.length})`, icon: GraduationCap },
            { id: 'keluhan_tna' as ExecDashTab, label: `Keluhan & TNA (${openKeluhanCount + openTnaCount})`, icon: AlertTriangle },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-3.5 py-2.5 text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-[#96171B] text-[#96171B]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-6">
          {activeTab === 'outlets' && (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Cabang Outlet</th>
                    <th className="p-3">Kepala Outlet</th>
                    <th className="p-3 text-center">Kru Aktif</th>
                    <th className="p-3 text-center">Total Evaluasi</th>
                    <th className="p-3 text-center">Rata-Rata Skor</th>
                    <th className="p-3 text-center">Kelulusan</th>
                    <th className="p-3 text-center">Isu Terbuka</th>
                    <th className="p-3 text-right">Cakupan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {outletScorecards.slice(0, 15).map(({ outlet, kruCount, sessionCount, avgSkor, passRate, openIssues }) => (
                    <tr key={outlet.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{outlet.nama_outlet}</div>
                        <div className="text-[11px] font-mono text-slate-500">{outlet.kode_outlet}</div>
                      </td>
                      <td className="p-3 text-slate-700">{outlet.kepala_outlet || '-'}</td>
                      <td className="p-3 text-center font-mono tabular-nums font-semibold text-slate-800">
                        {kruCount}
                      </td>
                      <td className="p-3 text-center font-mono tabular-nums text-slate-700">
                        {sessionCount}
                      </td>
                      <td className="p-3 text-center font-mono tabular-nums font-bold">
                        <span className={avgSkor === null ? 'text-slate-400' : avgSkor >= 85 ? 'text-emerald-700' : avgSkor >= 70 ? 'text-slate-900' : 'text-rose-700'}>
                          {avgSkor !== null ? avgSkor : '—'}
                        </span>
                      </td>
                      <td className="p-3 text-center font-mono tabular-nums text-slate-700">
                        {passRate !== null ? `${passRate}%` : '—'}
                      </td>
                      <td className="p-3 text-center font-mono tabular-nums text-slate-700">
                        {openIssues}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectOutletCode(
                              selectedOutletCode === outlet.kode_outlet ? 'ALL' : outlet.kode_outlet
                            )
                          }
                          className="text-xs font-semibold text-[#96171B] hover:underline cursor-pointer"
                        >
                          {selectedOutletCode === outlet.kode_outlet ? 'Reset' : 'Filter'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'ujian' && (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              {scopedExams.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Belum ada hasil ujian mandiri untuk cakupan outlet ini.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3">Tanggal</th>
                      <th className="p-3">Nama Kru</th>
                      <th className="p-3">Outlet</th>
                      <th className="p-3">Divisi</th>
                      <th className="p-3 text-center">Skor</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {scopedExams.slice(0, 15).map((ex) => {
                      const passed = (ex.skor_akhir_komposit ?? 0) >= 70;
                      return (
                        <tr key={ex.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono tabular-nums text-slate-600">{ex.tanggal}</td>
                          <td className="p-3 font-bold text-slate-900">{ex.nama_kru}</td>
                          <td className="p-3 text-slate-700">{resolveRealOutletName(ex.kode_outlet)}</td>
                          <td className="p-3 text-slate-600">{ex.divisi}</td>
                          <td className="p-3 text-center font-mono tabular-nums font-bold text-slate-900">
                            {ex.skor_akhir_komposit ?? 0}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`text-xs font-semibold ${passed ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {ex.status_kelulusan || (passed ? 'Lulus' : 'Remedial')}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === 'ojt' && (
            <div className="space-y-2.5">
              {scopedOjt.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Belum ada data monitoring OJT 30 Hari pada cakupan ini.
                </div>
              ) : (
                scopedOjt.slice(0, 10).map((ojt) => (
                  <div
                    key={ojt.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 truncate">{ojt.nama_kru}</div>
                      <div className="text-[11px] text-slate-500">
                        {resolveRealOutletName(ojt.nama_outlet || ojt.kode_outlet)} · {ojt.divisi} · {ojt.status_keseluruhan}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden hidden sm:block">
                        <div
                          className="h-full bg-[#96171B] rounded-full"
                          style={{ width: `${Math.min(100, ojt.progres_persen ?? 0)}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-xs font-bold text-slate-900">
                        {ojt.progres_persen ?? 0}%
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'keluhan_tna' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                  Keluhan Pelanggan Aktif ({openKeluhanCount})
                </h4>
                {scopedKeluhan.filter((k) => k.status !== 'Selesai').length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 rounded-xl border border-dashed border-slate-200">
                    Tidak ada keluhan aktif saat ini.
                  </p>
                ) : (
                  scopedKeluhan
                    .filter((k) => k.status !== 'Selesai')
                    .slice(0, 6)
                    .map((k) => (
                      <div key={k.id} className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-900">
                            {resolveRealOutletName(k.kode_outlet)} · {k.kategori}
                          </span>
                          <span className="text-[11px] font-semibold text-rose-700">{k.status}</span>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2">{k.deskripsi_keluhan}</p>
                      </div>
                    ))
                )}
              </div>

              <div className="space-y-2.5">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                  Temuan TNA Terbuka ({openTnaCount})
                </h4>
                {scopedTna.filter((t) => t.status !== 'Selesai').length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 rounded-xl border border-dashed border-slate-200">
                    Tidak ada temuan TNA terbuka saat ini.
                  </p>
                ) : (
                  scopedTna
                    .filter((t) => t.status !== 'Selesai')
                    .slice(0, 6)
                    .map((t) => (
                      <div key={t.id} className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-900">
                            {resolveRealOutletName(t.kode_outlet)} · {t.divisi}
                          </span>
                          <span className="text-[11px] font-semibold text-amber-800">{t.prioritas}</span>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2">{t.deskripsi_gap}</p>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Modal: Bagikan Link Portal Ujian Kru */}
      {shareModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
                Bagikan Tautan Portal Ujian Kru
              </h3>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Outlet Penempatan</label>
                <select
                  value={effectiveShareOutlet}
                  onChange={(e) => setShareOutletCode(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-medium focus:border-[#96171B] outline-none"
                >
                  {outlets.map((o) => (
                    <option key={o.id} value={o.kode_outlet}>
                      {o.nama_outlet} ({o.kode_outlet})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nama Kru (Opsional)</label>
                <input
                  type="text"
                  value={shareNamaKru}
                  onChange={(e) => setShareNamaKru(e.target.value)}
                  placeholder="Kosongkan agar kru mengisi nama sendiri..."
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-slate-800 focus:border-[#96171B] outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tautan Siap Bagikan</label>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-700 break-all">
                  {generatedExamLink}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleCopyExamLink}
                className="min-h-[44px] px-4 rounded-xl bg-[#96171B] hover:bg-[#7A1216] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedLink ? 'Tautan Disalin' : 'Salin Tautan'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
