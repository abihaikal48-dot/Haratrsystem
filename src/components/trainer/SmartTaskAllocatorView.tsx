import React, { useState, useEffect, useMemo } from 'react';
import {
  Scale,
  ArrowLeftRight,
  Save,
  Copy,
  Check,
  Printer,
  RotateCcw,
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  FlaskConical,
  Users,
  CheckCircle2,
  ClipboardCheck,
} from 'lucide-react';
import type { OnboardingBatch, PenilaianPraktikOnboardingProduk } from '../../types';
import { db } from '../../lib/storage';
import { matchesSelectedBatch } from '../../lib/batchFilter';
import {
  type AllocatorDay,
  type AllocatorParticipantState,
  type EquipmentCapacityConfig,
  type ParticipantAllocationResult,
  type AssignedTaskItem,
  type PracticeLaunchIntent,
  DEFAULT_EQUIPMENT_CAPACITY,
  DAY1_BAG2_IDS,
  DAY2_DRINK_IDS,
  PRODUCT_BY_ID,
  buildInitialParticipantStates,
  autoBalanceSK,
  toggleParticipantPresence,
  swapParticipantSK,
  allocateOnboardingTasks,
  buildAllocationSnapshot,
  formatAllocationForWhatsApp,
  resolveSopProductName,
  buildSopQueueForParticipant,
} from '../../lib/smartTaskAllocator';
import { exportSmartTaskAllocatorPdf } from '../../lib/smartTaskAllocatorPdf';
import { BatchSearchDropdown } from '../ui/BatchSearchDropdown';

interface SmartTaskAllocatorViewProps {
  batches: OnboardingBatch[];
  selectedBatchId: string;
  onSelectBatch: (id: string) => void;
  onBatchSaved?: (batch: OnboardingBatch) => void;
  onLaunchPractice?: (intent: PracticeLaunchIntent) => void;
  onOpenBatchesTab?: () => void;
}

type AllocatorSubView = 'tugas' | 'peserta' | 'alat';

const SIMULATION_PARTICIPANTS: AllocatorParticipantState[] = [
  { kru_id: 'sim-1', nama_kru: 'Budi Santoso', kode_outlet: 'Jogja Pusat', hadir: true, sk: 'SK I' },
  { kru_id: 'sim-2', nama_kru: 'Rina Marlina', kode_outlet: 'Sleman Barat', hadir: true, sk: 'SK I' },
  { kru_id: 'sim-3', nama_kru: 'Dimas Pratama', kode_outlet: 'Bantul Kota', hadir: true, sk: 'SK I' },
  { kru_id: 'sim-4', nama_kru: 'Siti Rahma', kode_outlet: 'Magelang', hadir: true, sk: 'SK I' },
  { kru_id: 'sim-5', nama_kru: 'Fajar Nugroho', kode_outlet: 'Klaten', hadir: true, sk: 'SK II' },
  { kru_id: 'sim-6', nama_kru: 'Nadia Putri', kode_outlet: 'Solo Baru', hadir: true, sk: 'SK II' },
  { kru_id: 'sim-7', nama_kru: 'Rizky Hidayat', kode_outlet: 'Wonosari', hadir: true, sk: 'SK II' },
  { kru_id: 'sim-8', nama_kru: 'Dewi Lestari', kode_outlet: 'Kulon Progo', hadir: true, sk: 'SK II' },
];

const EQUIPMENT_FIELDS: { key: keyof EquipmentCapacityConfig; label: string; unit: string }[] = [
  { key: 'deep_fryer', label: 'Deep Fryer', unit: 'unit' },
  { key: 'kompor_dua_tungku', label: 'Kompor 2 Tungku', unit: 'unit' },
  { key: 'rice_cooker_gas', label: 'Rice Cooker Miyako', unit: 'unit' },
  { key: 'meja_preparasi', label: 'Meja Preparasi', unit: 'meja' },
  { key: 'wastafel', label: 'Wastafel', unit: 'kotak' },
  { key: 'blender', label: 'Blender', unit: 'unit' },
];

export const SmartTaskAllocatorView: React.FC<SmartTaskAllocatorViewProps> = ({
  batches,
  selectedBatchId,
  onSelectBatch,
  onBatchSaved,
  onLaunchPractice,
  onOpenBatchesTab,
}) => {
  const activeBatch = useMemo(
    () => batches.find((b) => b.id === selectedBatchId) || batches[0] || null,
    [batches, selectedBatchId]
  );

  const [subView, setSubView] = useState<AllocatorSubView>('tugas');
  const [isSimulationMode, setIsSimulationMode] = useState(false);
  const [dayActive, setDayActive] = useState<AllocatorDay>('Day I');
  const [participants, setParticipants] = useState<AllocatorParticipantState[]>([]);
  const [full18Day1Bag2, setFull18Day1Bag2] = useState(false);
  const [manualOverrides, setManualOverrides] = useState<Record<string, number>>({});
  const [equipmentCapacity, setEquipmentCapacity] = useState<EquipmentCapacityConfig>({
    ...DEFAULT_EQUIPMENT_CAPACITY,
  });
  const [practiceRecords, setPracticeRecords] = useState<PenilaianPraktikOnboardingProduk[]>(() =>
    db.getPenilaianPraktikProduk()
  );

  const [copiedWA, setCopiedWA] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Keep practice records synced when returning from Penilaian Praktik or localStorage updates
  useEffect(() => {
    const refresh = () => setPracticeRecords(db.getPenilaianPraktikProduk());
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [activeBatch?.id]);

  // Sync allocator state when active batch changes
  useEffect(() => {
    setIsSimulationMode(false);
    if (!activeBatch) {
      setParticipants([]);
      setFull18Day1Bag2(false);
      setManualOverrides({});
      setEquipmentCapacity({ ...DEFAULT_EQUIPMENT_CAPACITY });
      setHasUnsavedChanges(false);
      return;
    }
    const snap = activeBatch.task_allocation_snapshot;
    setParticipants(buildInitialParticipantStates(activeBatch));
    setDayActive(snap?.day_active || 'Day I');
    setFull18Day1Bag2(!!snap?.full_18_day1_bag2);
    setManualOverrides(snap?.manual_overrides ? { ...snap.manual_overrides } : {});
    setEquipmentCapacity(
      snap?.equipment_capacity
        ? { ...DEFAULT_EQUIPMENT_CAPACITY, ...snap.equipment_capacity }
        : { ...DEFAULT_EQUIPMENT_CAPACITY }
    );
    setHasUnsavedChanges(false);
  }, [activeBatch?.id]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2800);
    return () => clearTimeout(t);
  }, [notice]);

  const plan = useMemo(
    () =>
      allocateOnboardingTasks({
        participants,
        full18Day1Bag2,
        manualOverrides,
        equipmentCapacity,
      }),
    [participants, full18Day1Bag2, manualOverrides, equipmentCapacity]
  );

  const baselinePlan = useMemo(
    () =>
      allocateOnboardingTasks({
        participants,
        full18Day1Bag2,
        manualOverrides: {},
        equipmentCapacity,
      }),
    [participants, full18Day1Bag2, equipmentCapacity]
  );

  // Build lookup of latest saved Penilaian Praktik score per (crew, SOP product name) for this batch
  const scoreMap = useMemo(() => {
    const map = new Map<string, { skor: number; lulus: boolean }>();
    if (!activeBatch || isSimulationMode) return map;

    const batchRecords = practiceRecords
      .filter((r) => matchesSelectedBatch(r, activeBatch.id, activeBatch))
      .sort((a, b) => String(b.created_at || b.tanggal || '').localeCompare(String(a.created_at || a.tanggal || '')));

    batchRecords.forEach((r) => {
      const prodKey = (r.produk_nama || '').trim().toLowerCase();
      if (!prodKey) return;
      const kruKey = (r.kru_id || '').trim();
      const nameKey = (r.nama_kru || '').trim().toLowerCase();
      const val = { skor: Number(r.skor_akhir || 0), lulus: r.status === 'Lulus' || Number(r.skor_akhir || 0) >= 70 };
      if (kruKey && !map.has(`id::${kruKey}::${prodKey}`)) {
        map.set(`id::${kruKey}::${prodKey}`, val);
      }
      if (nameKey && !map.has(`nm::${nameKey}::${prodKey}`)) {
        map.set(`nm::${nameKey}::${prodKey}`, val);
      }
    });
    return map;
  }, [practiceRecords, activeBatch, isSimulationMode]);

  const getScoreForTask = (
    p: ParticipantAllocationResult,
    allocatorProductId: string
  ): { skor: number; lulus: boolean } | null => {
    const sopName = resolveSopProductName(allocatorProductId);
    if (!sopName) return null;
    const prodKey = sopName.trim().toLowerCase();
    return (
      scoreMap.get(`id::${p.kru_id}::${prodKey}`) ||
      scoreMap.get(`nm::${p.nama_kru.trim().toLowerCase()}::${prodKey}`) ||
      null
    );
  };

  // Progress summary for active day
  const dayProgress = useMemo(() => {
    let total = 0;
    let graded = 0;
    plan.participants.forEach((p) => {
      const queue = buildSopQueueForParticipant(p, dayActive);
      total += queue.length;
      queue.forEach((sopName) => {
        const prodKey = sopName.trim().toLowerCase();
        if (
          scoreMap.has(`id::${p.kru_id}::${prodKey}`) ||
          scoreMap.has(`nm::${p.nama_kru.trim().toLowerCase()}::${prodKey}`)
        ) {
          graded += 1;
        }
      });
    });
    return { total, graded };
  }, [plan.participants, dayActive, scoreMap]);

  const sk1List = useMemo(
    () =>
      plan.isMergedSingleSK
        ? plan.participants
        : plan.participants.filter((p) => p.sk === 'SK I'),
    [plan.participants, plan.isMergedSingleSK]
  );
  const sk2List = useMemo(
    () =>
      plan.isMergedSingleSK
        ? []
        : plan.participants.filter((p) => p.sk === 'SK II'),
    [plan.participants, plan.isMergedSingleSK]
  );

  const hasManualOverrides = Object.keys(manualOverrides).length > 0;

  const persistSnapshotToBatch = (silent = false): OnboardingBatch | null => {
    if (!activeBatch || isSimulationMode) return null;
    const snapshot = buildAllocationSnapshot({
      dayActive,
      full18Day1Bag2,
      manualOverrides,
      equipmentCapacity,
      allStates: participants,
      plan,
    });
    const updatedBatch: OnboardingBatch = {
      ...activeBatch,
      task_allocation_snapshot: snapshot,
    };
    db.saveOnboardingBatch(updatedBatch);
    onBatchSaved?.(updatedBatch);
    setHasUnsavedChanges(false);
    if (!silent) {
      setNotice(`Tersimpan ke batch ${activeBatch.nomor_batch}.`);
    }
    return updatedBatch;
  };

  const handleLaunchAssessment = (
    p: ParticipantAllocationResult,
    specificProductId?: string
  ) => {
    if (!onLaunchPractice) return;
    if (isSimulationMode || !activeBatch) {
      setNotice('Simpan peserta ke batch terlebih dahulu untuk menilai.');
      return;
    }

    // Auto-save snapshot before jumping so Penilaian Praktik reads the latest SK assignments
    persistSnapshotToBatch(true);

    const queue = buildSopQueueForParticipant(p, dayActive);
    let targetSopName = specificProductId ? resolveSopProductName(specificProductId) : null;

    if (!targetSopName) {
      // Pick the first ungraded assigned product for this crew member
      targetSopName =
        queue.find((sopName) => {
          const prodKey = sopName.trim().toLowerCase();
          return (
            !scoreMap.has(`id::${p.kru_id}::${prodKey}`) &&
            !scoreMap.has(`nm::${p.nama_kru.trim().toLowerCase()}::${prodKey}`)
          );
        }) ||
        queue[0] ||
        null;
    }

    if (!targetSopName) {
      setNotice('Tidak ada produk SOP yang cocok untuk tugas ini.');
      return;
    }

    onLaunchPractice({
      key: `${p.kru_id}-${targetSopName}-${Date.now()}`,
      batchId: activeBatch.id,
      kruId: p.kru_id,
      namaKru: p.nama_kru,
      kodeOutlet: p.kode_outlet || 'Kantor Lempongsari',
      day: dayActive === 'Day I' ? 'Day 1' : 'Day 2',
      station: p.effectiveSK === 'SK II' ? 'Station 2' : 'Station 1',
      productName: targetSopName,
      productQueue: queue.length > 0 ? queue : [targetSopName],
      skLabel: plan.isMergedSingleSK ? '1 SK' : p.effectiveSK,
    });
  };

  const handleTogglePresence = (kruId: string) => {
    setParticipants((prev) => toggleParticipantPresence(prev, kruId));
    setHasUnsavedChanges(true);
  };

  const handleSwapSK = (kruId: string) => {
    setParticipants((prev) => swapParticipantSK(prev, kruId));
    setHasUnsavedChanges(true);
  };

  const handleAutoBalance = () => {
    setParticipants((prev) => autoBalanceSK(prev));
    setHasUnsavedChanges(true);
    setNotice('SK I dan SK II diseimbangkan.');
  };

  const handleAdjustOverride = (productId: string, delta: number) => {
    const current = plan.quantities[productId] ?? 0;
    setManualOverrides((prev) => ({
      ...prev,
      [productId]: Math.max(0, current + delta),
    }));
    setHasUnsavedChanges(true);
  };

  const handleResetAutoScale = () => {
    setManualOverrides({});
    setFull18Day1Bag2(false);
    setHasUnsavedChanges(true);
    setNotice('Porsi dikembalikan ke perhitungan otomatis.');
  };

  const handleEquipmentChange = (key: keyof EquipmentCapacityConfig, raw: string) => {
    const parsed = Math.max(1, Math.min(12, parseInt(raw || '1', 10) || 1));
    setEquipmentCapacity((prev) => ({ ...prev, [key]: parsed }));
    setHasUnsavedChanges(true);
  };

  const handleEnableSimulation = () => {
    setIsSimulationMode(true);
    setParticipants(autoBalanceSK(SIMULATION_PARTICIPANTS.map((p) => ({ ...p }))));
    setFull18Day1Bag2(false);
    setManualOverrides({});
    setSubView('tugas');
    setHasUnsavedChanges(false);
    setNotice('Mode simulasi 8 kru aktif (data batch tidak berubah).');
  };

  const handleCopyWhatsApp = async () => {
    const text = formatAllocationForWhatsApp({
      batchName: isSimulationMode ? 'Simulasi Dapur Training' : activeBatch?.nama_batch || 'Batch Onboarding',
      batchNumber: isSimulationMode ? 'SIM-8' : activeBatch?.nomor_batch,
      day: dayActive,
      plan,
    });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedWA(true);
    setNotice('Format WhatsApp disalin.');
    setTimeout(() => setCopiedWA(false), 2000);
  };

  const handleExportPdf = () => {
    exportSmartTaskAllocatorPdf({
      batchName: isSimulationMode ? 'Simulasi Dapur Training' : activeBatch?.nama_batch || 'Batch Onboarding',
      batchNumber: isSimulationMode ? 'SIM-8' : activeBatch?.nomor_batch,
      day: dayActive,
      plan,
      equipmentCapacity,
    });
    setNotice(`PDF ${dayActive} diunduh.`);
  };

  const activeScaleIds = dayActive === 'Day I' ? DAY1_BAG2_IDS : DAY2_DRINK_IDS;
  const activeFryerTimeline = dayActive === 'Day I' ? plan.fryerTimelineDay1 : plan.fryerTimelineDay2;
  const activeStoveSink = dayActive === 'Day I' ? plan.stoveAndSinkDay1 : plan.stoveAndSinkDay2;
  const activeKillSwitches = dayActive === 'Day I' ? plan.killSwitchesDay1 : plan.killSwitchesDay2;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Top Toolbar */}
      <div className="px-4 sm:px-5 py-4 border-b border-slate-200 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
            <BatchSearchDropdown
              batches={batches}
              selectedBatchId={selectedBatchId}
              onSelectBatch={onSelectBatch}
              className="w-full sm:max-w-sm"
            />

            {/* Simple Day Toggle */}
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 self-start">
              {(['Day I', 'Day II'] as AllocatorDay[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDayActive(d)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    dayActive === d
                      ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            {isSimulationMode && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                <FlaskConical size={13} />
                <span>Simulasi</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAutoBalance}
              disabled={plan.presentCount === 0}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Scale size={14} className="text-slate-500" />
              <span>Auto-Balance</span>
            </button>
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              disabled={plan.presentCount === 0}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedWA ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} className="text-slate-500" />}
              <span>{copiedWA ? 'Tersalin' : 'Salin WA'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={plan.presentCount === 0}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer size={14} className="text-slate-500" />
              <span>Cetak PDF</span>
            </button>
            <button
              type="button"
              onClick={() => persistSnapshotToBatch(false)}
              disabled={plan.presentCount === 0 || isSimulationMode}
              className="h-9 px-3.5 rounded-lg bg-[#96171B] hover:bg-[#7A1115] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} />
              <span>{hasUnsavedChanges ? 'Simpan*' : 'Simpan'}</span>
            </button>
          </div>
        </div>

        {/* Plain Single-Line Operational Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              Hadir: <strong className="text-slate-900 font-mono tabular-nums">{plan.presentCount}/{plan.totalCount}</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              Formasi: <strong className="text-slate-900 font-mono tabular-nums">{plan.ratioLabel}</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              {dayActive === 'Day I' ? (
                <>
                  Bag. II: <strong className="text-slate-900 font-mono tabular-nums">{plan.day1Bag2Total} porsi</strong>
                </>
              ) : (
                <>
                  Minuman: <strong className="text-slate-900 font-mono tabular-nums">{plan.day2DrinksTotal} gelas</strong>
                </>
              )}
              {hasManualOverrides && <span className="text-amber-700 ml-1">(Manual)</span>}
            </span>
            {!isSimulationMode && dayProgress.total > 0 && (
              <>
                <span className="text-slate-300">|</span>
                <span className="inline-flex items-center gap-1">
                  <ClipboardCheck size={13} className="text-emerald-600" />
                  Dinilai:{' '}
                  <strong className="text-slate-900 font-mono tabular-nums">
                    {dayProgress.graded}/{dayProgress.total}
                  </strong>
                </span>
              </>
            )}
          </div>

          {notice && (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <CheckCircle2 size={13} />
              <span>{notice}</span>
            </span>
          )}
        </div>
      </div>

      {/* Warning if manual swap introduces forbidden pair */}
      {plan.forbiddenWarnings.length > 0 && (
        <div className="px-4 sm:px-5 py-2.5 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle size={14} className="text-amber-600 shrink-0" />
            <span>
              Pasangan tugas berat terdeteksi: <strong>{plan.forbiddenWarnings.join(', ')}</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={handleAutoBalance}
            className="font-semibold underline cursor-pointer"
          >
            Rapikan dengan Auto-Balance
          </button>
        </div>
      )}

      {/* Clean Underline Sub-Navigation */}
      <div className="px-4 sm:px-5 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-5">
          {(
            [
              { id: 'tugas', label: 'Pembagian Tugas' },
              { id: 'peserta', label: `Peserta & Porsi (${participants.length})` },
              { id: 'alat', label: 'Urutan Alat & SOP' },
            ] as const
          ).map((tab) => {
            const active = subView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubView(tab.id)}
                className={`py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#96171B] text-[#96171B]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-mono text-slate-400 hidden sm:inline shrink-0">
          HC-SOP-11-PKP
        </span>
      </div>

      {/* Empty State */}
      {participants.length === 0 ? (
        <div className="px-6 py-14 text-center space-y-3">
          <Users size={24} className="text-slate-400 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">Batch belum memiliki peserta</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Tambahkan peserta di tab Batch &amp; Peserta agar pembagian SK dan daftar penilaian terbentuk otomatis.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {onOpenBatchesTab && (
              <button
                type="button"
                onClick={onOpenBatchesTab}
                className="h-9 px-4 rounded-lg bg-[#96171B] hover:bg-[#7A1115] text-white text-xs font-semibold cursor-pointer"
              >
                Buka Batch &amp; Peserta
              </button>
            )}
            <button
              type="button"
              onClick={handleEnableSimulation}
              className="h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              Simulasi 8 Kru
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* ================= VIEW 1: PEMBAGIAN TUGAS (TERINTEGRASI PENILAIAN) ================= */}
          {subView === 'tugas' && (
            <div className="divide-y divide-slate-200">
              {plan.presentCount === 0 ? (
                <div className="px-5 py-12 text-center text-xs text-slate-500">
                  Belum ada peserta berstatus Hadir. Atur kehadiran di tab{' '}
                  <button
                    type="button"
                    onClick={() => setSubView('peserta')}
                    className="text-[#96171B] font-semibold underline cursor-pointer"
                  >
                    Peserta &amp; Porsi
                  </button>
                  .
                </div>
              ) : (
                <>
                  <StationTable
                    title={plan.isMergedSingleSK ? '1 SK Aktif (Auto-Merge)' : 'Station Kerja I (SK I)'}
                    subtitle={
                      plan.isMergedSingleSK
                        ? '≤ 4 peserta digabung 1 SK. Teh, Sambal Bawang & Sambal Daun Jeruk tetap wajib.'
                        : dayActive === 'Day I'
                        ? 'Fokus: Nasi Putih, Sup Sayur, Gorengan & Rakitan'
                        : 'Fokus: Nasi Putih, Sambal Matah, All Crew & Minuman'
                    }
                    participants={sk1List}
                    dayActive={dayActive}
                    isMerged={plan.isMergedSingleSK}
                    isSimulationMode={isSimulationMode}
                    getScoreForTask={getScoreForTask}
                    onLaunch={handleLaunchAssessment}
                    onSwapSK={handleSwapSK}
                  />

                  {!plan.isMergedSingleSK && (
                    <StationTable
                      title="Station Kerja II (SK II)"
                      subtitle={
                        dayActive === 'Day I'
                          ? 'Fokus: Teh Racikan, Sambal Bawang, Gorengan & Rakitan'
                          : 'Fokus: Teh Racikan, Sambal Daun Jeruk, All Crew & Minuman'
                      }
                      participants={sk2List}
                      dayActive={dayActive}
                      isMerged={false}
                      isSimulationMode={isSimulationMode}
                      getScoreForTask={getScoreForTask}
                      onLaunch={handleLaunchAssessment}
                      onSwapSK={handleSwapSK}
                    />
                  )}
                </>
              )}
            </div>
          )}

          {/* ================= VIEW 2: PESERTA, OVERRIDE PORSI & KAPASITAS ALAT ================= */}
          {subView === 'peserta' && (
            <div className="divide-y divide-slate-200">
              {/* Attendance & SK table */}
              <div>
                <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">Daftar Hadir &amp; Penempatan SK</h3>
                    <p className="text-[11px] text-slate-500">Perubahan langsung menghitung ulang pembagian tugas dan porsi.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoBalance}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Auto-Balance
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 bg-white">
                        <th className="py-2.5 px-4 sm:px-5">Nama Kru</th>
                        <th className="py-2.5 px-3">Outlet</th>
                        <th className="py-2.5 px-3 text-center">Kehadiran</th>
                        <th className="py-2.5 px-4 sm:px-5 text-right">Station</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {participants.map((p) => (
                        <tr key={p.kru_id} className={p.hadir ? 'bg-white' : 'bg-slate-50/60 text-slate-400'}>
                          <td className="py-2.5 px-4 sm:px-5 font-semibold text-slate-900 whitespace-nowrap">
                            {p.nama_kru}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {p.kode_outlet}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleTogglePresence(p.kru_id)}
                              className={`h-7 px-2.5 rounded-md text-[11px] font-semibold border cursor-pointer ${
                                p.hadir
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {p.hadir ? 'Hadir' : 'Absen'}
                            </button>
                          </td>
                          <td className="py-2.5 px-4 sm:px-5 text-right">
                            <button
                              type="button"
                              onClick={() => handleSwapSK(p.kru_id)}
                              disabled={!p.hadir || plan.isMergedSingleSK}
                              className="h-7 px-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-[11px] font-mono font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>{plan.isMergedSingleSK && p.hadir ? '1 SK' : p.sk}</span>
                              <ArrowLeftRight size={11} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Category 3 Override table */}
              <div>
                <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">
                      Override Porsi {dayActive === 'Day I' ? 'Day I Bag. II (12 Menu)' : 'Day II Minuman (5 Menu)'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Tier saat ini: {plan.autoScaleTierLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {dayActive === 'Day I' && (plan.presentCount === 7 || plan.presentCount === 8) && (
                      <button
                        type="button"
                        onClick={() => {
                          setFull18Day1Bag2((v) => !v);
                          setHasUnsavedChanges(true);
                        }}
                        className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          full18Day1Bag2
                            ? 'bg-[#96171B] text-white border-[#96171B]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {full18Day1Bag2 ? 'Full 18 Aktif' : 'Mode Full 18'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleResetAutoScale}
                      disabled={!hasManualOverrides && !full18Day1Bag2}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>Reset Auto</span>
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 bg-white">
                        <th className="py-2.5 px-4 sm:px-5">Menu</th>
                        <th className="py-2.5 px-3 text-center">Rumus Auto</th>
                        <th className="py-2.5 px-4 sm:px-5 text-right">Target Aktif</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeScaleIds.map((id) => {
                        const meta = PRODUCT_BY_ID[id];
                        const qty = plan.quantities[id] ?? 0;
                        const baseQty = baselinePlan.quantities[id] ?? 0;
                        const modified = manualOverrides[id] !== undefined && qty !== baseQty;
                        return (
                          <tr key={id} className={modified ? 'bg-amber-50/40' : 'bg-white'}>
                            <td className="py-2 px-4 sm:px-5 font-medium text-slate-900">
                              {meta.name}
                              {modified && <span className="text-[11px] text-amber-700 ml-2">(manual)</span>}
                            </td>
                            <td className="py-2 px-3 text-center font-mono tabular-nums text-slate-500">
                              {baseQty}
                            </td>
                            <td className="py-2 px-4 sm:px-5">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleAdjustOverride(id, -1)}
                                  disabled={qty <= 0}
                                  className="w-7 h-7 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 flex items-center justify-center text-slate-700 cursor-pointer"
                                  aria-label={`Kurangi ${meta.name}`}
                                >
                                  <Minus size={12} />
                                </button>
                                <span className="w-7 text-center font-mono tabular-nums font-bold text-slate-900">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleAdjustOverride(id, 1)}
                                  className="w-7 h-7 rounded border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
                                  aria-label={`Tambah ${meta.name}`}
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Equipment Capacity */}
              <div>
                <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-200">
                  <h3 className="text-xs font-bold text-slate-900">Kapasitas Alat Dapur Training</h3>
                  <p className="text-[11px] text-slate-500">Menyesuaikan jumlah kloter Deep Fryer dan tungku aktif.</p>
                </div>
                <div className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {EQUIPMENT_FIELDS.map((field) => (
                    <label key={field.key} className="space-y-1">
                      <span className="block text-[11px] font-medium text-slate-600">{field.label}</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={equipmentCapacity[field.key]}
                          onChange={(e) => handleEquipmentChange(field.key, e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 font-mono tabular-nums text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#96171B]"
                        />
                        <span className="text-[11px] text-slate-500 shrink-0">{field.unit}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= VIEW 3: URUTAN ALAT & KILL-SWITCH SOP ================= */}
          {subView === 'alat' && (
            <div className="divide-y divide-slate-200">
              {/* Deep Fryer sequence */}
              <div>
                <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-200">
                  <h3 className="text-xs font-bold text-slate-900">
                    Urutan Deep Fryer ({dayActive}) · {equipmentCapacity.deep_fryer} Unit Aktif
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                        <th className="py-2.5 px-4 sm:px-5 w-12">Urut</th>
                        <th className="py-2.5 px-3">Menu / Kloter</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Suhu / Zona</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Durasi</th>
                        <th className="py-2.5 px-4 sm:px-5">Catatan Teknis</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeFryerTimeline.map((s) => (
                        <tr key={s.order} className={s.isCritical ? 'bg-red-50/30' : 'bg-white'}>
                          <td className="py-2.5 px-4 sm:px-5 font-mono font-bold text-slate-700">{s.order}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{s.title}</td>
                          <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{s.tempOrZone}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">{s.duration}</td>
                          <td className="py-2.5 px-4 sm:px-5 text-slate-600">{s.detail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Day II Blender waves */}
              {dayActive === 'Day II' && (
                <div>
                  <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-200">
                    <h3 className="text-xs font-bold text-slate-900">
                      Antrean {equipmentCapacity.blender} Blender (3 Gelombang · 2× Bilas)
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                          <th className="py-2.5 px-4 sm:px-5 w-28">Gelombang</th>
                          <th className="py-2.5 px-3 w-28">Rasa</th>
                          <th className="py-2.5 px-3">Peserta</th>
                          <th className="py-2.5 px-4 sm:px-5 w-32 text-right">Langkah Berikut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {plan.blenderWaves.map((w) => (
                          <tr key={w.wave} className="bg-white">
                            <td className="py-2.5 px-4 sm:px-5 font-mono font-semibold text-slate-700">
                              Gelombang {w.wave}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{w.flavor}</td>
                            <td className="py-2.5 px-3 text-slate-700">
                              {w.assignments.length > 0
                                ? w.assignments.map((a) => `${a.nama_kru} (${a.sk}, ${a.qty}×)`).join(', ')
                                : '—'}
                            </td>
                            <td className="py-2.5 px-4 sm:px-5 text-right font-medium text-slate-600">
                              {w.rizeAfterLabel || 'Selesai'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Stove, Rice Cooker Miyako & Sink */}
              <div>
                <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-200">
                  <h3 className="text-xs font-bold text-slate-900">Alur Kompor, Rice Cooker Miyako &amp; Wastafel</h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {activeStoveSink.map((s) => (
                    <div key={s.order} className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 text-xs">
                      <div className="sm:w-56 shrink-0 font-semibold text-slate-900">{s.title}</div>
                      <div className="sm:w-40 shrink-0 text-slate-600 font-mono text-[11px]">{s.tempOrZone} · {s.duration}</div>
                      <div className="text-slate-600">{s.detail}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Kill-Switch Checklist */}
              <div>
                <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-200">
                  <h3 className="text-xs font-bold text-slate-900">Kill-Switch SOP {dayActive} (HC-SOP-11-PKP)</h3>
                </div>
                <ol className="px-4 sm:px-5 py-3.5 space-y-2 list-decimal list-inside text-xs text-slate-700 leading-relaxed">
                  {activeKillSwitches.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

interface StationTableProps {
  title: string;
  subtitle: string;
  participants: ParticipantAllocationResult[];
  dayActive: AllocatorDay;
  isMerged: boolean;
  isSimulationMode: boolean;
  getScoreForTask: (
    p: ParticipantAllocationResult,
    allocatorProductId: string
  ) => { skor: number; lulus: boolean } | null;
  onLaunch: (p: ParticipantAllocationResult, productId?: string) => void;
  onSwapSK: (kruId: string) => void;
}

const StationTable: React.FC<StationTableProps> = ({
  title,
  subtitle,
  participants,
  dayActive,
  isMerged,
  isSimulationMode,
  getScoreForTask,
  onLaunch,
  onSwapSK,
}) => {
  return (
    <div>
      <div className="px-4 sm:px-5 py-3 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className="text-xs font-mono tabular-nums font-semibold text-slate-600">
          {participants.length} kru
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 bg-white">
              <th className="py-2.5 px-4 sm:px-5 w-52">Peserta</th>
              <th className="py-2.5 px-3">Tugas {dayActive} (klik nama menu untuk langsung menilai)</th>
              <th className="py-2.5 px-4 sm:px-5 w-36 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80">
            {participants.map((p) => {
              const allItems: AssignedTaskItem[] =
                dayActive === 'Day I'
                  ? [...p.day1Bag1, ...p.day1Bag2]
                  : [...p.day2AllCrew, ...p.day2Main, ...p.day2Drinks];
              const activeMinutes = dayActive === 'Day I' ? p.activeMinutesDay1 : p.activeMinutesDay2;
              const queue = buildSopQueueForParticipant(p, dayActive);
              const gradedCount = queue.filter((sopName) =>
                allItems.some(
                  (it) => resolveSopProductName(it.productId) === sopName && getScoreForTask(p, it.productId) !== null
                )
              ).length;

              return (
                <tr key={p.kru_id} className="align-top bg-white hover:bg-slate-50/40">
                  {/* Crew Identity & Progress */}
                  <td className="py-3.5 px-4 sm:px-5">
                    <div className="font-bold text-sm text-slate-900 leading-snug">{p.nama_kru}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{p.kode_outlet}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono tabular-nums text-slate-600">
                      <span>{activeMinutes} mnt</span>
                      {!isSimulationMode && queue.length > 0 && (
                        <span className={gradedCount === queue.length ? 'text-emerald-700 font-semibold' : 'text-slate-600'}>
                          {gradedCount}/{queue.length} dinilai
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Clean Clickable Task List (No Card Soup / Micro-Pills) */}
                  <td className="py-3 px-3">
                    <div className="space-y-2">
                      <TaskLineGroup
                        label={dayActive === 'Day I' ? 'Bag. I' : 'All Crew'}
                        items={dayActive === 'Day I' ? p.day1Bag1 : p.day2AllCrew}
                        participant={p}
                        isSimulationMode={isSimulationMode}
                        getScoreForTask={getScoreForTask}
                        onClickTask={(id) => onLaunch(p, id)}
                      />
                      {(dayActive === 'Day I' ? p.day1Bag2 : p.day2Main).length > 0 && (
                        <TaskLineGroup
                          label={dayActive === 'Day I' ? 'Bag. II' : 'Utama'}
                          items={dayActive === 'Day I' ? p.day1Bag2 : p.day2Main}
                          participant={p}
                          isSimulationMode={isSimulationMode}
                          getScoreForTask={getScoreForTask}
                          onClickTask={(id) => onLaunch(p, id)}
                        />
                      )}
                      {dayActive === 'Day II' && p.day2Drinks.length > 0 && (
                        <TaskLineGroup
                          label="Minuman"
                          items={p.day2Drinks}
                          participant={p}
                          isSimulationMode={isSimulationMode}
                          getScoreForTask={getScoreForTask}
                          onClickTask={(id) => onLaunch(p, id)}
                        />
                      )}
                    </div>
                  </td>

                  {/* Direct Actions */}
                  <td className="py-3.5 px-4 sm:px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLaunch(p)}
                        disabled={isSimulationMode}
                        title={
                          isSimulationMode
                            ? 'Tambahkan peserta ke batch untuk menilai'
                            : 'Buka Penilaian Praktik pada tugas yang belum dinilai'
                        }
                        className="h-8 px-3 rounded-lg bg-[#96171B] hover:bg-[#7A1115] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{gradedCount === queue.length && queue.length > 0 && !isSimulationMode ? 'Lihat Nilai' : 'Nilai'}</span>
                        <ArrowRight size={12} />
                      </button>
                      {!isMerged && (
                        <button
                          type="button"
                          onClick={() => onSwapSK(p.kru_id)}
                          title="Pindah ke SK sebelah"
                          className="h-8 w-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center cursor-pointer"
                        >
                          <ArrowLeftRight size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const TaskLineGroup: React.FC<{
  label: string;
  items: AssignedTaskItem[];
  participant: ParticipantAllocationResult;
  isSimulationMode: boolean;
  getScoreForTask: (
    p: ParticipantAllocationResult,
    allocatorProductId: string
  ) => { skor: number; lulus: boolean } | null;
  onClickTask: (productId: string) => void;
}> = ({ label, items, participant, isSimulationMode, getScoreForTask, onClickTask }) => {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
      <span className="text-[11px] font-semibold text-slate-500 sm:w-16 shrink-0">{label}</span>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {items.map((item) => {
          const score = isSimulationMode ? null : getScoreForTask(participant, item.productId);
          return (
            <button
              key={`${item.productId}-${item.section}`}
              type="button"
              onClick={() => onClickTask(item.productId)}
              disabled={isSimulationMode}
              title={
                isSimulationMode
                  ? item.killSwitch
                  : `Klik untuk menilai ${item.name} · ${item.killSwitch}`
              }
              className={`group inline-flex items-center gap-1.5 text-left text-xs transition-colors ${
                isSimulationMode
                  ? 'cursor-default text-slate-800'
                  : 'cursor-pointer hover:text-[#96171B] hover:underline text-slate-800'
              }`}
            >
              <span className={score ? 'font-medium text-slate-900' : 'font-medium'}>
                {item.shortName}
                {item.qty > 1 ? ` ×${item.qty}` : ''}
                {item.isFirstMandatoryDay2 ? (
                  <span className="text-[#96171B] font-semibold"> (Pertama)</span>
                ) : null}
              </span>
              {score && (
                <span
                  className={`font-mono tabular-nums text-[11px] font-bold ${
                    score.lulus ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {score.skor}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
