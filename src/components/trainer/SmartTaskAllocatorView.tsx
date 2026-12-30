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
  computeSKComposition,
  formatSKCompositionLabel,
  toggleParticipantPresence,
  swapParticipantSK,
  updateParticipantGender,
  updateParticipantTenure,
  allocateOnboardingTasks,
  buildAllocationSnapshot,
  formatAllocationForWhatsApp,
  resolveSopProductName,
  buildSopQueueForParticipant,
  snapshotHasExplicitTasksForDay,
  applySnapshotTasksToPlan,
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
  { kru_id: 'sim-1', nama_kru: 'Budi Santoso', jenis_kelamin: 'L', status_kru: 'baru', kode_outlet: 'Jogja Pusat', hadir: true, sk: 'SK I' },
  { kru_id: 'sim-2', nama_kru: 'Rina Marlina', jenis_kelamin: 'P', status_kru: 'baru', kode_outlet: 'Sleman Barat', hadir: true, sk: 'SK I' },
  { kru_id: 'sim-3', nama_kru: 'Dimas Pratama', jenis_kelamin: 'L', status_kru: 'lama', kode_outlet: 'Bantul Kota', hadir: true, sk: 'SK I' },
  { kru_id: 'sim-4', nama_kru: 'Siti Rahma', jenis_kelamin: 'P', status_kru: 'lama', kode_outlet: 'Magelang', hadir: true, sk: 'SK I' },
  { kru_id: 'sim-5', nama_kru: 'Fajar Nugroho', jenis_kelamin: 'L', status_kru: 'baru', kode_outlet: 'Klaten', hadir: true, sk: 'SK II' },
  { kru_id: 'sim-6', nama_kru: 'Nadia Putri', jenis_kelamin: 'P', status_kru: 'baru', kode_outlet: 'Solo Baru', hadir: true, sk: 'SK II' },
  { kru_id: 'sim-7', nama_kru: 'Rizky Hidayat', jenis_kelamin: 'L', status_kru: 'lama', kode_outlet: 'Wonosari', hadir: true, sk: 'SK II' },
  { kru_id: 'sim-8', nama_kru: 'Dewi Lestari', jenis_kelamin: 'P', status_kru: 'lama', kode_outlet: 'Kulon Progo', hadir: true, sk: 'SK II' },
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
  const [useSavedSnapshotTasks, setUseSavedSnapshotTasks] = useState(false);
  const [day1SessionFilter, setDay1SessionFilter] = useState<'ALL' | 'BAG1' | 'BAG2'>('ALL');
  const prevBatchIdRef = React.useRef<string | null>(null);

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

  // Sync allocator state when active batch changes or its saved snapshot updates from sync/migration
  useEffect(() => {
    const batchChanged = prevBatchIdRef.current !== (activeBatch?.id ?? null);
    if (!batchChanged && hasUnsavedChanges) return;
    prevBatchIdRef.current = activeBatch?.id ?? null;

    setIsSimulationMode(false);
    if (!activeBatch) {
      setParticipants([]);
      setFull18Day1Bag2(false);
      setManualOverrides({});
      setEquipmentCapacity({ ...DEFAULT_EQUIPMENT_CAPACITY });
      setHasUnsavedChanges(false);
      setUseSavedSnapshotTasks(false);
      return;
    }
    const snap = activeBatch.task_allocation_snapshot;
    const nextDay: AllocatorDay = snap?.day_active || 'Day I';
    setParticipants(buildInitialParticipantStates(activeBatch));
    setDayActive(nextDay);
    setFull18Day1Bag2(!!snap?.full_18_day1_bag2);
    setManualOverrides(snap?.manual_overrides ? { ...snap.manual_overrides } : {});
    setEquipmentCapacity(
      snap?.equipment_capacity
        ? { ...DEFAULT_EQUIPMENT_CAPACITY, ...snap.equipment_capacity }
        : { ...DEFAULT_EQUIPMENT_CAPACITY }
    );
    setUseSavedSnapshotTasks(snapshotHasExplicitTasksForDay(snap, nextDay));
    setHasUnsavedChanges(false);
  }, [activeBatch?.id, activeBatch?.task_allocation_snapshot?.updated_at]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2800);
    return () => clearTimeout(t);
  }, [notice]);

  const rawPlan = useMemo(
    () =>
      allocateOnboardingTasks({
        participants,
        full18Day1Bag2,
        manualOverrides,
        equipmentCapacity,
      }),
    [participants, full18Day1Bag2, manualOverrides, equipmentCapacity]
  );

  const plan = useMemo(() => {
    if (!isSimulationMode && useSavedSnapshotTasks && activeBatch?.task_allocation_snapshot) {
      return applySnapshotTasksToPlan(rawPlan, activeBatch.task_allocation_snapshot, dayActive);
    }
    return rawPlan;
  }, [rawPlan, isSimulationMode, useSavedSnapshotTasks, activeBatch?.task_allocation_snapshot, dayActive]);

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
      .filter((r) => matchesSelectedBatch(r, activeBatch.id, batches))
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
  }, [practiceRecords, activeBatch, batches, isSimulationMode]);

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

  const participantStateById = useMemo(
    () => new Map(participants.map((s) => [s.kru_id, s])),
    [participants]
  );

  const sk1Composition = useMemo(() => {
    const states = sk1List
      .map((p) => participantStateById.get(p.kru_id))
      .filter((s): s is AllocatorParticipantState => Boolean(s));
    return computeSKComposition(states);
  }, [sk1List, participantStateById]);

  const sk2Composition = useMemo(() => {
    const states = sk2List
      .map((p) => participantStateById.get(p.kru_id))
      .filter((s): s is AllocatorParticipantState => Boolean(s));
    return computeSKComposition(states);
  }, [sk2List, participantStateById]);

  // Live fairness & zero-duplicate verification summary
  const fairnessSummary = useMemo(() => {
    if (plan.participants.length === 0) {
      return { bag1Range: '-', bag2Range: '-', duplicateCount: 0, allGotBoth: true };
    }
    const b1Counts = plan.participants.map((p) => p.day1Bag1.length);
    const b2Counts = plan.participants.map((p) => p.day1Bag2.length);
    const fmt = (arr: number[]) => {
      const min = Math.min(...arr);
      const max = Math.max(...arr);
      return min === max ? `${min}/org` : `${min}–${max}/org`;
    };
    let duplicateCount = 0;
    plan.participants.forEach((p) => {
      if (dayActive === 'Day I') {
        const items = [...p.day1Bag1, ...p.day1Bag2];
        const totalUnits = items.reduce((s, t) => s + t.qty, 0);
        const uniq = new Set(items.map((t) => t.productId)).size;
        duplicateCount += Math.max(0, totalUnits - uniq);
      } else {
        const items = [...p.day2AllCrew, ...p.day2Main, ...p.day2Drinks];
        const totalUnits = items.reduce((s, t) => s + t.qty, 0);
        const uniq = new Set(items.map((t) => t.productId)).size;
        duplicateCount += Math.max(0, totalUnits - uniq);
      }
    });
    const allGotBoth = b1Counts.every((c) => c >= 1) && b2Counts.every((c) => c >= 1);
    return {
      bag1Range: fmt(b1Counts),
      bag2Range: fmt(b2Counts),
      duplicateCount,
      allGotBoth,
    };
  }, [plan.participants, dayActive]);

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
    setUseSavedSnapshotTasks(false);
    setHasUnsavedChanges(true);
  };

  const handleSwapSK = (kruId: string) => {
    setParticipants((prev) => swapParticipantSK(prev, kruId));
    setUseSavedSnapshotTasks(false);
    setHasUnsavedChanges(true);
  };

  const handleAutoBalance = () => {
    setParticipants((prev) => autoBalanceSK(prev));
    setUseSavedSnapshotTasks(false);
    setHasUnsavedChanges(true);
    setNotice('SK I & SK II diseimbangkan (jumlah, gender L/P, dan baru/lama).');
  };

  const handleCycleGender = (kruId: string) => {
    setParticipants((prev) => {
      const target = prev.find((p) => p.kru_id === kruId);
      const next = target?.jenis_kelamin === 'L' ? 'P' : target?.jenis_kelamin === 'P' ? undefined : 'L';
      return updateParticipantGender(prev, kruId, next);
    });
    setHasUnsavedChanges(true);
  };

  const handleToggleTenure = (kruId: string) => {
    setParticipants((prev) => {
      const target = prev.find((p) => p.kru_id === kruId);
      const next = target?.status_kru === 'lama' ? 'baru' : 'lama';
      return updateParticipantTenure(prev, kruId, next);
    });
    setHasUnsavedChanges(true);
  };

  const handleAdjustOverride = (productId: string, delta: number) => {
    const current = plan.quantities[productId] ?? 0;
    setManualOverrides((prev) => ({
      ...prev,
      [productId]: Math.max(0, current + delta),
    }));
    setUseSavedSnapshotTasks(false);
    setHasUnsavedChanges(true);
  };

  const handleResetAutoScale = () => {
    setManualOverrides({});
    setFull18Day1Bag2(false);
    setUseSavedSnapshotTasks(false);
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
    <div className="bg-white border border-black/8 rounded-xl overflow-hidden">
      {/* Top Toolbar */}
      <div className="px-4 sm:px-5 py-4 border-b border-black/8 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
            <BatchSearchDropdown
              batches={batches}
              selectedBatchId={selectedBatchId}
              onSelectBatch={onSelectBatch}
              className="w-full sm:max-w-sm"
            />

            {/* Simple Day Toggle */}
            <div className="inline-flex rounded-lg border border-black/8 p-0.5 bg-[#faf6f1] self-start">
              {(['Day I', 'Day II'] as AllocatorDay[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDayActive(d);
                    if (!hasUnsavedChanges && !isSimulationMode) {
                      setUseSavedSnapshotTasks(snapshotHasExplicitTasksForDay(activeBatch?.task_allocation_snapshot, d));
                    }
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    dayActive === d
                      ? 'bg-white text-[#1f1a17] shadow-2xs border border-black/8'
                      : 'text-[#5c534c] hover:text-[#1f1a17] border border-transparent'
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
              className="h-9 px-3 rounded-lg border border-black/8 bg-white hover:bg-[#faf6f1] disabled:opacity-40 text-xs font-semibold text-[#3d3d3d] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Scale size={14} className="text-[#5c534c]" />
              <span>Auto-Balance</span>
            </button>
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              disabled={plan.presentCount === 0}
              className="h-9 px-3 rounded-lg border border-black/8 bg-white hover:bg-[#faf6f1] disabled:opacity-40 text-xs font-semibold text-[#3d3d3d] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedWA ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} className="text-[#5c534c]" />}
              <span>{copiedWA ? 'Tersalin' : 'Salin WA'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={plan.presentCount === 0}
              className="h-9 px-3 rounded-lg border border-black/8 bg-white hover:bg-[#faf6f1] disabled:opacity-40 text-xs font-semibold text-[#3d3d3d] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer size={14} className="text-[#5c534c]" />
              <span>Cetak PDF</span>
            </button>
            <button
              type="button"
              onClick={() => persistSnapshotToBatch(false)}
              disabled={plan.presentCount === 0 || isSimulationMode}
              className="h-9 px-3.5 rounded-lg bg-[#7a2426] hover:bg-[#631c1e] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Save size={14} />
              <span>{hasUnsavedChanges ? 'Simpan*' : 'Simpan'}</span>
            </button>
          </div>
        </div>

        {/* Plain Single-Line Operational Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5c534c]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              Hadir: <strong className="text-[#1f1a17] font-mono tabular-nums">{plan.presentCount}/{plan.totalCount}</strong>
            </span>
            <span className="text-[#b5aba2]">|</span>
            <span>
              Formasi: <strong className="text-[#1f1a17] font-mono tabular-nums">{plan.ratioLabel}</strong>
            </span>
            <span className="text-[#b5aba2]">|</span>
            <span>
              {dayActive === 'Day I' ? (
                <>
                  Bag. II: <strong className="text-[#1f1a17] font-mono tabular-nums">{plan.day1Bag2Total} porsi</strong>
                </>
              ) : (
                <>
                  Minuman: <strong className="text-[#1f1a17] font-mono tabular-nums">{plan.day2DrinksTotal} gelas</strong>
                </>
              )}
              {!isSimulationMode && useSavedSnapshotTasks && snapshotHasExplicitTasksForDay(activeBatch?.task_allocation_snapshot, dayActive) ? (
                <span className="text-[#7a2426] font-medium ml-1">(Sesuai Lembar Tersimpan)</span>
              ) : (
                hasManualOverrides && <span className="text-amber-700 ml-1">(Manual)</span>
              )}
            </span>
            {plan.presentCount > 0 && dayActive === 'Day I' && (
              <>
                <span className="text-[#b5aba2]">|</span>
                <span>
                  Sesi Bag. I:{' '}
                  <strong className="text-[#1f1a17] font-mono tabular-nums">
                    {fairnessSummary.bag1Range}
                  </strong>
                  {' · '}
                  Bag. II:{' '}
                  <strong className="text-[#1f1a17] font-mono tabular-nums">
                    {fairnessSummary.bag2Range}
                  </strong>
                </span>
                <span className="text-[#b5aba2]">|</span>
                <span
                  className={
                    fairnessSummary.duplicateCount === 0 && fairnessSummary.allGotBoth
                      ? 'text-emerald-700 font-semibold'
                      : 'text-amber-700 font-semibold'
                  }
                >
                  {fairnessSummary.duplicateCount === 0
                    ? '0 duplikat produk'
                    : `${fairnessSummary.duplicateCount} duplikat`}
                </span>
              </>
            )}
            {plan.presentCount > 0 && dayActive === 'Day II' && (
              <>
                <span className="text-[#b5aba2]">|</span>
                <span
                  className={
                    fairnessSummary.duplicateCount === 0
                      ? 'text-emerald-700 font-semibold'
                      : 'text-amber-700 font-semibold'
                  }
                >
                  {fairnessSummary.duplicateCount === 0
                    ? '0 duplikat produk'
                    : `${fairnessSummary.duplicateCount} duplikat`}
                </span>
              </>
            )}
            {!isSimulationMode && dayProgress.total > 0 && (
              <>
                <span className="text-[#b5aba2]">|</span>
                <span className="inline-flex items-center gap-1">
                  <ClipboardCheck size={13} className="text-emerald-600" />
                  Dinilai:{' '}
                  <strong className="text-[#1f1a17] font-mono tabular-nums">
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
        <div className="px-4 sm:px-5 py-2.5 bg-[#fcf6e8] border-b border-[#9a6700]/20 flex flex-wrap items-center justify-between gap-2 text-xs text-[#704b00]">
          <div className="flex items-center gap-2">
            <AlertTriangle size={14} className="text-[#9a6700] shrink-0" />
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
      <div className="px-4 sm:px-5 border-b border-black/8 bg-[#faf6f1] flex items-center justify-between gap-4 overflow-x-auto">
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
                    ? 'border-[#7a2426] text-[#7a2426]'
                    : 'border-transparent text-[#5c534c] hover:text-[#1f1a17]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-mono text-[#837971] hidden sm:inline shrink-0">
          HC-SOP-11-PKP
        </span>
      </div>

      {/* Empty State */}
      {participants.length === 0 ? (
        <div className="px-6 py-14 text-center space-y-3">
          <Users size={24} className="text-[#837971] mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#1f1a17]">Batch belum memiliki peserta</h3>
            <p className="text-xs text-[#5c534c] max-w-sm mx-auto">
              Tambahkan peserta di tab Batch &amp; Peserta agar pembagian SK dan daftar penilaian terbentuk otomatis.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {onOpenBatchesTab && (
              <button
                type="button"
                onClick={onOpenBatchesTab}
                className="h-9 px-4 rounded-lg bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Buka Batch &amp; Peserta
              </button>
            )}
            <button
              type="button"
              onClick={handleEnableSimulation}
              className="h-9 px-4 rounded-lg border border-black/8 bg-white hover:bg-[#faf6f1] text-[#3d3d3d] text-xs font-semibold cursor-pointer"
            >
              Simulasi 8 Kru
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* ================= VIEW 1: PEMBAGIAN TUGAS (TERINTEGRASI PENILAIAN) ================= */}
          {subView === 'tugas' && (
            <div className="divide-y divide-black/8">
              {plan.presentCount === 0 ? (
                <div className="px-5 py-12 text-center text-xs text-[#5c534c]">
                  Belum ada peserta berstatus Hadir. Atur kehadiran di tab{' '}
                  <button
                    type="button"
                    onClick={() => setSubView('peserta')}
                    className="text-[#7a2426] font-semibold underline cursor-pointer"
                  >
                    Peserta &amp; Porsi
                  </button>
                  .
                </div>
              ) : (
                <>
                  {dayActive === 'Day I' && (
                    <div className="px-4 sm:px-5 py-2.5 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="text-[#5c534c]">
                        <strong className="text-[#1f1a17]">Sesi Terpisah:</strong> Setiap peserta mendapat tugas di <strong className="text-[#1f1a17]">Bagian I</strong> &amp; <strong className="text-[#1f1a17]">Bagian II</strong> secara adil tanpa produk ganda.
                      </div>
                      <div className="inline-flex rounded-lg border border-black/8 p-0.5 bg-[#faf6f1]">
                        {(
                          [
                            { id: 'ALL', label: 'Semua Sesi' },
                            { id: 'BAG1', label: 'Sesi Bag. I' },
                            { id: 'BAG2', label: 'Sesi Bag. II' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setDay1SessionFilter(opt.id)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                              day1SessionFilter === opt.id
                                ? 'bg-white text-[#7a2426] shadow-2xs border border-black/8'
                                : 'text-[#5c534c] hover:text-[#1f1a17] border border-transparent'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <StationTable
                    title={plan.isMergedSingleSK ? '1 SK Aktif (Auto-Merge)' : 'Station Kerja I (SK I)'}
                    subtitle={
                      plan.isMergedSingleSK
                        ? `≤ 4 peserta digabung 1 SK · ${formatSKCompositionLabel(sk1Composition)}`
                        : `${formatSKCompositionLabel(sk1Composition)} · ${
                            dayActive === 'Day I'
                              ? 'Nasi Putih, Sup Sayur, Gorengan & Rakitan'
                              : 'Nasi Putih, Sambal Matah, All Crew & Minuman'
                          }`
                    }
                    participants={sk1List}
                    stateById={participantStateById}
                    dayActive={dayActive}
                    day1SessionFilter={day1SessionFilter}
                    isMerged={plan.isMergedSingleSK}
                    isSimulationMode={isSimulationMode}
                    getScoreForTask={getScoreForTask}
                    onLaunch={handleLaunchAssessment}
                    onSwapSK={handleSwapSK}
                  />

                  {!plan.isMergedSingleSK && (
                    <StationTable
                      title="Station Kerja II (SK II)"
                      subtitle={`${formatSKCompositionLabel(sk2Composition)} · ${
                        dayActive === 'Day I'
                          ? 'Teh Racikan, Sambal Bawang, Gorengan & Rakitan'
                          : 'Teh Racikan, Sambal Daun Jeruk, All Crew & Minuman'
                      }`}
                      participants={sk2List}
                      stateById={participantStateById}
                      dayActive={dayActive}
                      day1SessionFilter={day1SessionFilter}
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
            <div className="divide-y divide-black/8">
              {/* Attendance & SK table */}
              <div>
                <div className="px-4 sm:px-5 py-3 bg-[#faf6f1] border-b border-black/8 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#1f1a17]">Daftar Hadir &amp; Penempatan SK</h3>
                    <p className="text-[11px] text-[#5c534c]">Perubahan langsung menghitung ulang pembagian tugas dan porsi.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoBalance}
                    className="h-8 px-2.5 rounded-lg border border-black/8 bg-white hover:bg-[#faf6f1] text-[11px] font-semibold text-[#3d3d3d] cursor-pointer"
                  >
                    Auto-Balance
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-black/8 text-[11px] font-semibold text-[#5c534c] bg-white">
                        <th className="py-2.5 px-4 sm:px-5">Nama Kru</th>
                        <th className="py-2.5 px-3">Outlet</th>
                        <th className="py-2.5 px-2 text-center">L/P</th>
                        <th className="py-2.5 px-2 text-center">Kru</th>
                        <th className="py-2.5 px-3 text-center">Kehadiran</th>
                        <th className="py-2.5 px-4 sm:px-5 text-right">Station</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/6">
                      {participants.map((p) => (
                        <tr key={p.kru_id} className={p.hadir ? 'bg-white' : 'bg-[#faf6f1] text-[#837971]'}>
                          <td className="py-2.5 px-4 sm:px-5 font-semibold text-[#1f1a17] whitespace-nowrap">
                            {p.nama_kru}
                          </td>
                          <td className="py-2.5 px-3 text-[#5c534c] whitespace-nowrap">
                            {p.kode_outlet}
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleCycleGender(p.kru_id)}
                              title="Klik untuk ganti gender (L / P / belum diisi)"
                              className={`min-w-[30px] h-7 px-2 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                                p.jenis_kelamin === 'L'
                                  ? 'bg-[#f4eee6] text-[#1f1a17] border-black/12'
                                  : p.jenis_kelamin === 'P'
                                  ? 'bg-[#faeeee] text-[#7a2426] border-[#7a2426]/20'
                                  : 'bg-white text-[#837971] border-black/8 hover:bg-[#faf6f1]'
                              }`}
                            >
                              {p.jenis_kelamin || '–'}
                            </button>
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleTenure(p.kru_id)}
                              title="Klik untuk ubah status Kru Baru / Lama"
                              className={`h-7 px-2 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                                p.status_kru === 'lama'
                                  ? 'bg-[#fcf6e8] text-[#9a6700] border-[#9a6700]/20'
                                  : 'bg-white text-[#1f1a17] border-black/10 hover:bg-[#faf6f1]'
                              }`}
                            >
                              {p.status_kru === 'lama' ? 'Lama' : 'Baru'}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleTogglePresence(p.kru_id)}
                              className={`h-7 px-2.5 rounded-md text-[11px] font-semibold border cursor-pointer ${
                                p.hadir
                                  ? 'bg-[#ecf5f1] text-[#1e6b52] border-[#1e6b52]/20'
                                  : 'bg-[#faeeee] text-[#7a2426] border-[#7a2426]/20'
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
                              className="h-7 px-2.5 rounded-md border border-black/8 bg-white hover:bg-[#faf6f1] disabled:opacity-40 text-[11px] font-mono font-semibold text-[#3d3d3d] inline-flex items-center gap-1 cursor-pointer"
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
                <div className="px-4 sm:px-5 py-3 bg-[#faf6f1] border-b border-black/8 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#1f1a17]">
                      Override Porsi {dayActive === 'Day I' ? 'Day I Bag. II (12 Menu)' : 'Day II Minuman (5 Menu)'}
                    </h3>
                    <p className="text-[11px] text-[#5c534c]">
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
                            ? 'bg-[#7a2426] text-white border-[#7a2426]'
                            : 'bg-white text-[#3d3d3d] border-black/8 hover:bg-[#faf6f1]'
                        }`}
                      >
                        {full18Day1Bag2 ? 'Full 18 Aktif' : 'Mode Full 18'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleResetAutoScale}
                      disabled={!hasManualOverrides && !full18Day1Bag2}
                      className="h-8 px-2.5 rounded-lg border border-black/8 bg-white hover:bg-[#faf6f1] disabled:opacity-40 text-[11px] font-semibold text-[#3d3d3d] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>Reset Auto</span>
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-black/8 text-[11px] font-semibold text-[#5c534c] bg-white">
                        <th className="py-2.5 px-4 sm:px-5">Menu</th>
                        <th className="py-2.5 px-3 text-center">Rumus Auto</th>
                        <th className="py-2.5 px-4 sm:px-5 text-right">Target Aktif</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/6">
                      {activeScaleIds.map((id) => {
                        const meta = PRODUCT_BY_ID[id];
                        const qty = plan.quantities[id] ?? 0;
                        const baseQty = baselinePlan.quantities[id] ?? 0;
                        const modified = manualOverrides[id] !== undefined && qty !== baseQty;
                        return (
                          <tr key={id} className={modified ? 'bg-amber-50/40' : 'bg-white'}>
                            <td className="py-2 px-4 sm:px-5 font-medium text-[#1f1a17]">
                              {meta.name}
                              {modified && <span className="text-[11px] text-amber-700 ml-2">(manual)</span>}
                            </td>
                            <td className="py-2 px-3 text-center font-mono tabular-nums text-[#5c534c]">
                              {baseQty}
                            </td>
                            <td className="py-2 px-4 sm:px-5">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleAdjustOverride(id, -1)}
                                  disabled={qty <= 0}
                                  className="w-7 h-7 rounded border border-black/8 bg-white hover:bg-[#faf6f1] disabled:opacity-35 flex items-center justify-center text-[#3d3d3d] cursor-pointer"
                                  aria-label={`Kurangi ${meta.name}`}
                                >
                                  <Minus size={12} />
                                </button>
                                <span className="w-7 text-center font-mono tabular-nums font-bold text-[#1f1a17]">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleAdjustOverride(id, 1)}
                                  className="w-7 h-7 rounded border border-black/8 bg-white hover:bg-[#faf6f1] flex items-center justify-center text-[#3d3d3d] cursor-pointer"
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
                <div className="px-4 sm:px-5 py-3 bg-[#faf6f1] border-b border-black/8">
                  <h3 className="text-xs font-bold text-[#1f1a17]">Kapasitas Alat Dapur Training</h3>
                  <p className="text-[11px] text-[#5c534c]">Menyesuaikan jumlah kloter Deep Fryer dan tungku aktif.</p>
                </div>
                <div className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {EQUIPMENT_FIELDS.map((field) => (
                    <label key={field.key} className="space-y-1">
                      <span className="block text-[11px] font-medium text-[#5c534c]">{field.label}</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={equipmentCapacity[field.key]}
                          onChange={(e) => handleEquipmentChange(field.key, e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg border border-black/8 font-mono tabular-nums text-sm font-semibold text-[#1f1a17] focus:outline-none focus:border-[#7a2426]"
                        />
                        <span className="text-[11px] text-[#5c534c] shrink-0">{field.unit}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= VIEW 3: URUTAN ALAT & KILL-SWITCH SOP ================= */}
          {subView === 'alat' && (
            <div className="divide-y divide-black/8">
              {/* Deep Fryer sequence */}
              <div>
                <div className="px-4 sm:px-5 py-3 bg-[#faf6f1] border-b border-black/8">
                  <h3 className="text-xs font-bold text-[#1f1a17]">
                    Urutan Deep Fryer ({dayActive}) · {equipmentCapacity.deep_fryer} Unit Aktif
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-black/8 text-[11px] font-semibold text-[#5c534c]">
                        <th className="py-2.5 px-4 sm:px-5 w-12">Urut</th>
                        <th className="py-2.5 px-3">Menu / Kloter</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Suhu / Zona</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Durasi</th>
                        <th className="py-2.5 px-4 sm:px-5">Catatan Teknis</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/6">
                      {activeFryerTimeline.map((s) => (
                        <tr key={s.order} className={s.isCritical ? 'bg-[#faeeee]/45' : 'bg-white'}>
                          <td className="py-2.5 px-4 sm:px-5 font-mono font-bold text-[#3d3d3d]">{s.order}</td>
                          <td className="py-2.5 px-3 font-semibold text-[#1f1a17]">{s.title}</td>
                          <td className="py-2.5 px-3 text-[#3d3d3d] whitespace-nowrap">{s.tempOrZone}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-[#3d3d3d] whitespace-nowrap">{s.duration}</td>
                          <td className="py-2.5 px-4 sm:px-5 text-[#5c534c]">{s.detail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Day II Blender waves */}
              {dayActive === 'Day II' && (
                <div>
                  <div className="px-4 sm:px-5 py-3 bg-[#faf6f1] border-b border-black/8">
                    <h3 className="text-xs font-bold text-[#1f1a17]">
                      Antrean {equipmentCapacity.blender} Blender (3 Gelombang · 2× Bilas)
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-black/8 text-[11px] font-semibold text-[#5c534c]">
                          <th className="py-2.5 px-4 sm:px-5 w-28">Gelombang</th>
                          <th className="py-2.5 px-3 w-28">Rasa</th>
                          <th className="py-2.5 px-3">Peserta</th>
                          <th className="py-2.5 px-4 sm:px-5 w-32 text-right">Langkah Berikut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/6">
                        {plan.blenderWaves.map((w) => (
                          <tr key={w.wave} className="bg-white">
                            <td className="py-2.5 px-4 sm:px-5 font-mono font-semibold text-[#3d3d3d]">
                              Gelombang {w.wave}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-[#1f1a17]">{w.flavor}</td>
                            <td className="py-2.5 px-3 text-[#3d3d3d]">
                              {w.assignments.length > 0
                                ? w.assignments.map((a) => `${a.nama_kru} (${a.sk}, ${a.qty}×)`).join(', ')
                                : '—'}
                            </td>
                            <td className="py-2.5 px-4 sm:px-5 text-right font-medium text-[#5c534c]">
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
                <div className="px-4 sm:px-5 py-3 bg-[#faf6f1] border-b border-black/8">
                  <h3 className="text-xs font-bold text-[#1f1a17]">Alur Kompor, Rice Cooker Miyako &amp; Wastafel</h3>
                </div>
                <div className="divide-y divide-black/6">
                  {activeStoveSink.map((s) => (
                    <div key={s.order} className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 text-xs">
                      <div className="sm:w-56 shrink-0 font-semibold text-[#1f1a17]">{s.title}</div>
                      <div className="sm:w-40 shrink-0 text-[#5c534c] font-mono text-[11px]">{s.tempOrZone} · {s.duration}</div>
                      <div className="text-[#5c534c]">{s.detail}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Kill-Switch Checklist */}
              <div>
                <div className="px-4 sm:px-5 py-3 bg-[#faf6f1] border-b border-black/8">
                  <h3 className="text-xs font-bold text-[#1f1a17]">Kill-Switch SOP {dayActive} (HC-SOP-11-PKP)</h3>
                </div>
                <ol className="px-4 sm:px-5 py-3.5 space-y-2 list-decimal list-inside text-xs text-[#3d3d3d] leading-relaxed">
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
  stateById: Map<string, AllocatorParticipantState>;
  dayActive: AllocatorDay;
  day1SessionFilter: 'ALL' | 'BAG1' | 'BAG2';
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
  stateById,
  dayActive,
  day1SessionFilter,
  isMerged,
  isSimulationMode,
  getScoreForTask,
  onLaunch,
  onSwapSK,
}) => {
  return (
    <div>
      <div className="px-4 sm:px-5 py-3 bg-[#faf6f1] border-b border-black/8 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#1f1a17]">{title}</h3>
          <p className="text-xs text-[#5c534c]">{subtitle}</p>
        </div>
        <span className="text-xs font-mono tabular-nums font-semibold text-[#5c534c]">
          {participants.length} kru
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-black/8 text-[11px] font-semibold text-[#5c534c] bg-white">
              <th className="py-2.5 px-4 sm:px-5 w-52">Peserta</th>
              <th className="py-2.5 px-3">Tugas {dayActive} (klik nama menu untuk langsung menilai)</th>
              <th className="py-2.5 px-4 sm:px-5 w-36 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/8">
            {participants.map((p) => {
              const meta = stateById.get(p.kru_id);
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
                <tr key={p.kru_id} className="align-top bg-white hover:bg-[#faf6f1]/40">
                  {/* Crew Identity & Progress */}
                  <td className="py-3.5 px-4 sm:px-5">
                    <div className="font-bold text-sm text-[#1f1a17] leading-snug">{p.nama_kru}</div>
                    <div className="text-[11px] text-[#5c534c] mt-0.5">
                      {p.kode_outlet}
                      {meta?.jenis_kelamin ? ` · ${meta.jenis_kelamin}` : ''}
                      {meta?.status_kru ? ` · ${meta.status_kru === 'lama' ? 'Lama' : 'Baru'}` : ''}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono tabular-nums text-[#5c534c]">
                      <span>{activeMinutes} mnt</span>
                      {!isSimulationMode && queue.length > 0 && (
                        <span className={gradedCount === queue.length ? 'text-[#1e6b52] font-semibold' : 'text-[#5c534c]'}>
                          {gradedCount}/{queue.length} dinilai
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Clean Clickable Task List (No Card Soup / Micro-Pills) */}
                  <td className="py-3 px-3">
                    <div className="space-y-2">
                      {(dayActive !== 'Day I' || day1SessionFilter !== 'BAG2') && (
                        <TaskLineGroup
                          label={dayActive === 'Day I' ? 'Sesi Bag. I' : 'All Crew'}
                          items={dayActive === 'Day I' ? p.day1Bag1 : p.day2AllCrew}
                          participant={p}
                          isSimulationMode={isSimulationMode}
                          getScoreForTask={getScoreForTask}
                          onClickTask={(id) => onLaunch(p, id)}
                        />
                      )}
                      {(dayActive !== 'Day I' || day1SessionFilter !== 'BAG1') &&
                        (dayActive === 'Day I' ? p.day1Bag2 : p.day2Main).length > 0 && (
                          <TaskLineGroup
                            label={dayActive === 'Day I' ? 'Sesi Bag. II' : 'Utama'}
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
                        className="h-8 px-3 rounded-lg bg-[#7a2426] hover:bg-[#631c1e] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <span>{gradedCount === queue.length && queue.length > 0 && !isSimulationMode ? 'Lihat Nilai' : 'Nilai'}</span>
                        <ArrowRight size={12} />
                      </button>
                      {!isMerged && (
                        <button
                          type="button"
                          onClick={() => onSwapSK(p.kru_id)}
                          title="Pindah ke SK sebelah"
                          className="h-8 w-8 rounded-lg border border-black/8 bg-white hover:bg-[#faf6f1] text-[#5c534c] inline-flex items-center justify-center cursor-pointer"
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
      <span className="text-[11px] font-semibold text-[#5c534c] sm:w-16 shrink-0">{label}</span>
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
                  ? 'cursor-default text-[#1f1f1f]'
                  : 'cursor-pointer hover:text-[#7a2426] hover:underline text-[#1f1f1f]'
              }`}
            >
              <span className={score ? 'font-medium text-[#1f1a17]' : 'font-medium'}>
                {item.shortName}
                {item.qty > 1 ? ` ×${item.qty}` : ''}
                {item.isFirstMandatoryDay2 ? (
                  <span className="text-[#7a2426] font-semibold"> (Pertama)</span>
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
