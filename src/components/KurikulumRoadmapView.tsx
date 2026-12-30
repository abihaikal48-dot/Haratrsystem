import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar, CheckCircle2, Clock, Target, Sparkles,
  ArrowRight, ArrowLeft, ShieldCheck, UserCheck, BookOpen, Wrench,
  AlertTriangle, Filter, Plus, Flame, Award, ChevronRight,
  Printer, Check, X, FileText, ChevronDown, ChevronUp,
  Brain, TrendingUp, AlertCircle, RefreshCw, BarChart2, BarChart3,
  Users, Store, Info, Edit3, MessageSquare, Star, Zap,
  Compass, Eye, CheckSquare, Layers, Download, Search,
  Scale, Thermometer, UtensilsCrossed, GraduationCap, Trash2, LayoutGrid
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '../lib/storage';
import {
  OnboardingBatch, OnboardingParticipant, OnboardingSessionDef,
  Kru, Outlet, Division, PenilaianPraktik, GenderKru
} from '../types';
import {
  MASTER_KURIKULUM_3HARI,
  klasifikasiKruOnboarding,
  evaluasiKapasitasBatch
} from '../data/onboardingCurriculumData';
import { PageHeaderBanner } from './PageHeaderBanner';
import { generateOnboardingBatchPDF } from '../lib/pdfGenerator';
import { OnboardingAnalyticsDashboard } from './OnboardingAnalyticsDashboard';
import { OnboardingProductPracticeView } from './trainer/OnboardingProductPracticeView';
import { OnboardingActivityLogView } from './trainer/OnboardingActivityLogView';
import { SmartTaskAllocatorView } from './trainer/SmartTaskAllocatorView';
import type { PracticeLaunchIntent } from '../lib/smartTaskAllocator';
import { BatchSearchDropdown } from './ui/BatchSearchDropdown';
import { OutletNameCombobox } from './ui/OutletNameCombobox';
import { HaraSelect } from './ui/HaraSelect';
import { resolveOrCreateOutletByName, stripHaraPrefix } from '../lib/outletAutoCode';

interface KurikulumRoadmapViewProps {
  selectedOutletCode: string;
}

type OnboardingViewSubTab =
  | 'silabus'
  | 'batches'
  | 'penilaian'
  | 'allocator'
  | 'analyst'
  | 'radar_kru'
  | 'absensi_nilai';

export const KurikulumRoadmapView: React.FC<KurikulumRoadmapViewProps> = ({
  selectedOutletCode,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<OnboardingViewSubTab>('penilaian');
  const [penilaianMode, setPenilaianMode] = useState<'produk' | 'log'>('produk');
  const [batches, setBatches] = useState<OnboardingBatch[]>([]);
  const [kruList, setKruList] = useState<Kru[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [practiceLaunchIntent, setPracticeLaunchIntent] = useState<PracticeLaunchIntent | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [newBatchModalOpen, setNewBatchModalOpen] = useState(false);
  const [editBatchModalOpen, setEditBatchModalOpen] = useState(false);
  const [editingBatchObj, setEditingBatchObj] = useState<OnboardingBatch | null>(null);
  const [addParticipantModalOpen, setAddParticipantModalOpen] = useState(false);
  const [manualParticipantModalOpen, setManualParticipantModalOpen] = useState(false);
  const [manualNama, setManualNama] = useState('');
  const [manualOutlet, setManualOutlet] = useState('');
  const [manualDivisi, setManualDivisi] = useState<Division>('Kitchen');
  const [manualTipe, setManualTipe] = useState<'Karyawan Baru (1-45 Hari)' | 'Retraining Karyawan Lama'>('Karyawan Baru (1-45 Hari)');
  const [manualGender, setManualGender] = useState<GenderKru | ''>('');
  const [selectedSessionDetail, setSelectedSessionDetail] = useState<OnboardingSessionDef | null>(null);
  const [evaluationModalParticipant, setEvaluationModalParticipant] = useState<{
    batch: OnboardingBatch;
    participant: OnboardingParticipant;
  } | null>(null);

  const [deleteBatchTarget, setDeleteBatchTarget] = useState<OnboardingBatch | null>(null);
  const [removeParticipantTarget, setRemoveParticipantTarget] = useState<OnboardingParticipant | null>(null);
  const [silabusDayFilter, setSilabusDayFilter] = useState<'ALL' | 1 | 2 | 3>('ALL');
  const [batchNotice, setBatchNotice] = useState<string | null>(null);

  // New Batch Form State
  const [batchForm, setBatchForm] = useState({
    nama_batch: 'Batch Onboarding TC Kantor Lempongsari',
    tanggal_mulai: new Date().toISOString().split('T')[0],
    tanggal_selesai: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    kode_outlet_lokasi: 'Kantor Lempongsari',
    catatan_batch: 'Kelas Onboarding TC Kantor Lempongsari.',
  });

  const loadData = () => {
    const bList = db.getOnboardingBatches();
    setBatches(bList);
    setKruList(db.getTable<Kru>('kru').filter(k => k.status_aktif === 'Aktif'));
    setOutlets(db.getTable<Outlet>('outlets'));

    if (bList.length > 0 && !selectedBatchId) {
      setSelectedBatchId(bList[0].id);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = db.subscribe('*', loadData);
    return () => unsub();
  }, []);

  const activeBatch = useMemo(() => {
    const found = batches.find(b => b.id === selectedBatchId) || batches[0] || null;
    if (!found) return null;
    return {
      ...found,
      peserta: Array.isArray(found.peserta) ? found.peserta : [],
    };
  }, [batches, selectedBatchId]);

  // Classified Kru List
  const kruOnboardingStatus = useMemo(() => {
    return kruList.map(k => {
      const cls = klasifikasiKruOnboarding(k);
      const isAlreadyInBatch = (activeBatch?.peserta || []).some(p => p.kru_id === k.id);
      return {
        ...k,
        ...cls,
        isAlreadyInBatch,
      };
    });
  }, [kruList, activeBatch]);

  // Capacity validation for active batch
  const capacityInfo = useMemo(() => {
    if (!activeBatch) return null;
    return evaluasiKapasitasBatch((activeBatch.peserta || []).length);
  }, [activeBatch]);

  // Handle Create New Batch
  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const batchNumber = `OB-HARA/${new Date().getFullYear()}/B0${batches.length + 1}`;
    const newBatch: OnboardingBatch = {
      id: `batch-${Date.now()}`,
      nomor_batch: batchNumber,
      nama_batch: batchForm.nama_batch,
      tanggal_mulai: batchForm.tanggal_mulai,
      tanggal_selesai: batchForm.tanggal_selesai,
      kode_outlet_lokasi: batchForm.kode_outlet_lokasi,
      status: 'Direncanakan',
      kuota_min: 11,
      kuota_max: 17,
      peserta: [],
      lead_trainer: 'Onboarding Team',
      catatan_batch: batchForm.catatan_batch,
      created_at: new Date().toISOString(),
    };

    db.saveOnboardingBatch(newBatch);
    setSelectedBatchId(newBatch.id);
    setNewBatchModalOpen(false);
  };

  // Handle Delete Batch
  const handleDeleteBatch = (batchId: string) => {
    const target = batches.find(b => b.id === batchId);
    if (!target) return;
    setDeleteBatchTarget(target);
  };

  const confirmDeleteBatch = () => {
    if (!deleteBatchTarget) return;
    db.deleteOnboardingBatch(deleteBatchTarget.id);
    const updated = db.getOnboardingBatches();
    setBatches(updated);
    if (updated.length > 0) {
      setSelectedBatchId(updated[0].id);
    } else {
      setSelectedBatchId('');
    }
    setDeleteBatchTarget(null);
  };

  // Handle Manual Candidate Addition
  const handleSaveManualParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBatch || !manualNama.trim()) return;

    const cleanNama = manualNama.trim();
    const latestOutlets = db.getTable<Outlet>('outlets');
    const resolved = manualOutlet.trim()
      ? resolveOrCreateOutletByName(manualOutlet.trim(), latestOutlets, (newOut) => {
          db.insertRow('outlets', newOut);
        })
      : null;

    if (resolved?.created) {
      setOutlets(db.getTable<Outlet>('outlets'));
    }

    const displayOutletName = resolved
      ? stripHaraPrefix(resolved.outlet.nama_outlet)
      : (manualOutlet.trim() || 'Kantor Lempongsari');
    const canonicalOutletCode = resolved?.outlet.kode_outlet || displayOutletName;

    const newParticipant: OnboardingParticipant = {
      kru_id: `kru-m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      nama_kru: cleanNama,
      jenis_kelamin: manualGender || undefined,
      kode_outlet: displayOutletName,
      divisi: manualDivisi || 'Kitchen',
      tipe: manualTipe,
      tanggal_masuk: new Date().toISOString().split('T')[0],
      hari_kerja: 1,
      absensi: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true },
      nilai_evaluasi: {},
      nilai_praktik_rnd: 0,
      survey_kepuasan: 5,
      status_kelulusan: 'Sedang Berjalan',
      catatan: 'Peserta manual ditambahkan langsung di Batch.',
    };

    // Auto register to Master Kru if not present (simpan dengan kode outlet otomatis)
    const existingKru = db.getTable<Kru>('kru');
    if (!existingKru.some(k => k.nama_kru.toLowerCase().trim() === cleanNama.toLowerCase().trim())) {
      const newKruRow: Kru = {
        id: newParticipant.kru_id,
        nama_kru: cleanNama,
        jenis_kelamin: manualGender || undefined,
        divisi: manualDivisi || 'Kitchen',
        kode_outlet: canonicalOutletCode,
        tanggal_masuk: new Date().toISOString().split('T')[0],
        status_aktif: 'Aktif',
        catatan: `Peserta Manual Batch ${activeBatch.nama_batch}`,
        created_at: new Date().toISOString(),
      };
      db.insertRow('kru', newKruRow);
      setKruList(db.getTable<Kru>('kru').filter(k => k.status_aktif === 'Aktif'));
    }

    const updatedBatch: OnboardingBatch = {
      ...activeBatch,
      peserta: [...(activeBatch.peserta || []), newParticipant],
    };

    db.saveOnboardingBatch(updatedBatch);
    setManualParticipantModalOpen(false);
    setManualNama('');
    setManualOutlet('');
    setManualGender('');
  };

  // Handle Edit Batch Submit
  const handleOpenEditBatchModal = () => {
    if (!activeBatch) return;
    setEditingBatchObj({ ...activeBatch });
    setEditBatchModalOpen(true);
  };

  const handleSaveEditedBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBatchObj || !editingBatchObj.nama_batch.trim()) return;

    db.saveOnboardingBatch(editingBatchObj);
    const updated = db.getOnboardingBatches();
    setBatches(updated);
    setEditBatchModalOpen(false);
  };

  // Handle Add Participant to Active Batch
  const handleAddKruToBatch = (kru: Kru) => {
    if (!activeBatch) return;
    if (activeBatch.peserta.length >= 17) {
      setBatchNotice('Kapasitas maksimal kelas adalah 17 peserta (Standar Supervisi Intensif RnD).');
      setTimeout(() => setBatchNotice(null), 4000);
      return;
    }
    if (activeBatch.peserta.some(p => p.kru_id === kru.id)) {
      setBatchNotice(`${kru.nama_kru} sudah terdaftar di batch ini.`);
      setTimeout(() => setBatchNotice(null), 4000);
      return;
    }

    const cls = klasifikasiKruOnboarding(kru);
    const newParticipant: OnboardingParticipant = {
      kru_id: kru.id,
      nama_kru: kru.nama_kru,
      jenis_kelamin: kru.jenis_kelamin,
      kode_outlet: kru.kode_outlet,
      divisi: kru.divisi,
      tipe: cls.tipe,
      tanggal_masuk: kru.tanggal_masuk || new Date().toISOString().split('T')[0],
      hari_kerja: cls.hariKerja,
      absensi: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true },
      nilai_evaluasi: { 1: 85, 2: 88, 3: 86, 4: 90, 5: 88, 6: 85, 7: 90, 8: 90, 9: 92, 10: 95 },
      nilai_praktik_rnd: 90,
      survey_kepuasan: 5,
      status_kelulusan: 'Sedang Berjalan',
      catatan: 'Terdaftar di kelas resmi onboarding & retraining 3 hari.',
    };

    const updatedBatch: OnboardingBatch = {
      ...activeBatch,
      peserta: [...activeBatch.peserta, newParticipant],
    };

    db.saveOnboardingBatch(updatedBatch);
  };

  // Handle Remove Participant (opens safe in-app confirmation modal)
  const handleRemoveParticipant = (kruId: string) => {
    if (!activeBatch) return;
    const target = activeBatch.peserta.find((p) => p.kru_id === kruId) || null;
    if (target) setRemoveParticipantTarget(target);
  };

  const confirmRemoveParticipant = () => {
    if (!activeBatch || !removeParticipantTarget) return;
    const target = removeParticipantTarget;
    const updatedBatch: OnboardingBatch = {
      ...activeBatch,
      peserta: activeBatch.peserta.filter((p) => p.kru_id !== target.kru_id),
    };
    db.saveOnboardingBatch(updatedBatch);
    setBatches(db.getOnboardingBatches());
    setRemoveParticipantTarget(null);
  };

  // Toggle Attendance
  const handleToggleAttendance = (kruId: string, sessionNo: number) => {
    if (!activeBatch) return;
    const updatedBatch: OnboardingBatch = {
      ...activeBatch,
      peserta: activeBatch.peserta.map(p => {
        if (p.kru_id === kruId) {
          const curr = p.absensi[sessionNo] ?? false;
          return {
            ...p,
            absensi: { ...p.absensi, [sessionNo]: !curr },
          };
        }
        return p;
      }),
    };
    db.saveOnboardingBatch(updatedBatch);
  };

  // Toggle Gender L/P directly from Batch & sync to Master Kru
  const handleCycleParticipantGender = (kruId: string) => {
    if (!activeBatch) return;
    const target = activeBatch.peserta.find((p) => p.kru_id === kruId);
    if (!target) return;
    const nextGender: GenderKru | undefined =
      target.jenis_kelamin === 'L' ? 'P' : target.jenis_kelamin === 'P' ? undefined : 'L';
    const updatedBatch: OnboardingBatch = {
      ...activeBatch,
      peserta: activeBatch.peserta.map((p) =>
        p.kru_id === kruId ? { ...p, jenis_kelamin: nextGender } : p
      ),
    };
    db.saveOnboardingBatch(updatedBatch);
    const master = db.getTable<Kru>('kru');
    if (master.some((k) => k.id === kruId)) {
      db.updateRow<Kru>('kru', kruId, { jenis_kelamin: nextGender });
      setKruList(db.getTable<Kru>('kru').filter((k) => k.status_aktif === 'Aktif'));
    }
    setBatches(db.getOnboardingBatches());
  };

  // Save Evaluation Scores
  const handleSaveEvaluation = (
    kruId: string,
    nilaiPraktikRnD: number,
    surveyKepuasan: number,
    statusKelulusan: 'Lulus' | 'Remedial' | 'Sedang Berjalan',
    catatan: string,
    updatedAbsensi?: Record<number, boolean>,
    updatedNilaiSesi?: Record<number, number>
  ) => {
    if (!activeBatch) return;
    const targetParticipant = activeBatch.peserta.find(p => p.kru_id === kruId);
    const updatedBatch: OnboardingBatch = {
      ...activeBatch,
      peserta: activeBatch.peserta.map(p => {
        if (p.kru_id === kruId) {
          return {
            ...p,
            absensi: updatedAbsensi || p.absensi,
            nilai_evaluasi: updatedNilaiSesi || p.nilai_evaluasi,
            nilai_praktik_rnd: nilaiPraktikRnD,
            survey_kepuasan: surveyKepuasan,
            status_kelulusan: statusKelulusan,
            catatan,
          };
        }
        return p;
      }),
    };
    db.saveOnboardingBatch(updatedBatch);

    // Sinkronisasi ke rekam jejak penilaian praktik resmi
    if (targetParticipant) {
      const sopName = targetParticipant.divisi === 'Kitchen'
        ? 'Nasi Putih Pulen (Miyako) & Goreng Ayam RnD'
        : targetParticipant.divisi === 'Kasir'
        ? 'SOP Kasir POS ESB & Handling Complaint LAST'
        : targetParticipant.divisi === 'Geprek'
        ? 'SOP Sambal Bawang Otentik 30g & Plating Geprek'
        : 'SOP Kebersihan Sanitasi 4 Warna Lap & K3 Outlet';

      db.insertRow<PenilaianPraktik>('penilaian_praktik', {
        tanggal: new Date().toISOString(),
        nama_kru: targetParticipant.nama_kru,
        kru_id: kruId,
        kode_outlet: targetParticipant.kode_outlet,
        sop_terkait: sopName,
        detail_skor_langkah: [3, 3, 3, 3],
        waktu_detik: targetParticipant.divisi === 'Kitchen' ? 720 : targetParticipant.divisi === 'Kasir' ? 48 : targetParticipant.divisi === 'Geprek' ? 42 : 110,
        target_detik: targetParticipant.divisi === 'Kitchen' ? 720 : targetParticipant.divisi === 'Kasir' ? 60 : targetParticipant.divisi === 'Geprek' ? 45 : 120,
        suhu_minyak: targetParticipant.divisi === 'Kitchen' ? 160 : undefined,
        gramatur: targetParticipant.divisi === 'Geprek' ? 30 : undefined,
        skor_akhir: nilaiPraktikRnD,
        catatan: catatan || `Uji Praktik Onboarding: Skor ${nilaiPraktikRnD}/100, Status: ${statusKelulusan}.`,
      });
    }

    setEvaluationModalParticipant(null);
  };

  // Handle PDF Export
  const handleExportPDF = () => {
    if (!activeBatch) return;
    const outletObj = outlets.find(o => o.kode_outlet === activeBatch.kode_outlet_lokasi);
    generateOnboardingBatchPDF(activeBatch, outletObj);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <PageHeaderBanner
        category="Program Onboarding"
        title="Praktik & Batch Onboarding"
        description="Penilaian praktik produk SOP (50/30/20 · KKM 70), pengelolaan batch peserta 3 hari, analitik kelulusan, dan silabus kurikulum."
        icon={<GraduationCap size={20} />}
        tabs={[
          { id: 'penilaian', label: 'Penilaian Praktik', icon: UtensilsCrossed },
          { id: 'allocator', label: 'Pembagi Tugas & SK', icon: LayoutGrid },
          { id: 'batches', label: 'Batch & Peserta', icon: Users, count: batches.length },
          { id: 'analyst', label: 'Analitik Onboarding', icon: BarChart3 },
          { id: 'silabus', label: 'Silabus 3 Hari', icon: BookOpen },
        ]}
        activeTab={
          activeSubTab === 'radar_kru' || activeSubTab === 'absensi_nilai'
            ? 'batches'
            : activeSubTab
        }
        onSelectTab={(id) => setActiveSubTab(id as OnboardingViewSubTab)}
      />

      {/* ===================================================================
          SUB-TAB 1: MANAJEMEN BATCH KELAS
          =================================================================== */}
      {activeSubTab === 'batches' && (
        <div className="space-y-6">
          {/* Top Actions: Searchable Batch Dropdown & Add Batch Button */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-black/8 shadow-none">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
              <span className="text-[11px] font-bold text-[#5c534c] uppercase tracking-wider shrink-0 whitespace-nowrap">
                Batch Pelatihan:
              </span>
              <BatchSearchDropdown
                batches={batches}
                selectedBatchId={selectedBatchId}
                onSelectBatch={setSelectedBatchId}
                onCreateNewBatch={() => setNewBatchModalOpen(true)}
                className="w-full sm:max-w-md"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={handleExportPDF}
                disabled={!activeBatch || (activeBatch.peserta?.length || 0) === 0}
                className="btn-secondary-enterprise text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
                title="Ekspor Laporan Batch ke PDF Vektor Resmi"
              >
                <Download size={14} className="text-[#7a2426]" />
                <span>Unduh PDF Batch</span>
              </button>

              <button
                type="button"
                onClick={() => setNewBatchModalOpen(true)}
                className="btn-primary-enterprise text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus size={14} />
                <span>Buka Batch Baru</span>
              </button>
            </div>
          </div>

          {/* Active Batch Summary Card */}
          {activeBatch && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Batch Info Card */}
              <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-black/8 shadow-none space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-black/8">
                  <div>
                    <div className="inline-flex items-center gap-2 text-xs font-bold text-[#7a2426]">
                      <span>{activeBatch.nomor_batch}</span>
                      <span className="text-[#5c534c]">•</span>
                      <span>Lokasi Outlet: {activeBatch.kode_outlet_lokasi}</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-[#1f1a17] tracking-tight mt-0.5">{activeBatch.nama_batch}</h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold w-fit ${
                      activeBatch.status === 'Selesai'
                        ? 'text-emerald-700'
                        : activeBatch.status === 'Berjalan'
                        ? 'text-sky-700'
                        : 'text-amber-700'
                    }`}>
                      {activeBatch.status}
                    </span>

                    <button
                      type="button"
                      onClick={handleOpenEditBatchModal}
                      className="p-1.5 rounded-lg bg-[#f4eee6] hover:bg-[#eae2d6] text-[#3d3d3d] text-xs font-bold border border-black/10 transition-colors cursor-pointer"
                      title="Edit Detail Batch"
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBatch(activeBatch.id)}
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition-colors cursor-pointer"
                      title="Hapus Batch"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#faf6f1] border border-black/8">
                    <span className="text-[#5c534c] text-[11px]">Tanggal Mulai</span>
                    <div className="font-bold text-[#1f1a17] mt-0.5">{activeBatch.tanggal_mulai}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f1] border border-black/8">
                    <span className="text-[#5c534c] text-[11px]">Tanggal Selesai</span>
                    <div className="font-bold text-[#1f1a17] mt-0.5">{activeBatch.tanggal_selesai}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f1] border border-black/8">
                    <span className="text-[#5c534c] text-[11px]">Durasi Kurikulum</span>
                    <div className="font-bold text-[#7a2426] mt-0.5">3 Hari (25 Jam)</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#faf6f1] border border-black/8">
                    <span className="text-[#5c534c] text-[11px]">Tim Penilai Evaluasi</span>
                    <div className="font-bold text-[#1f1a17] mt-0.5 truncate">Onboarding Team</div>
                  </div>
                </div>

                {activeBatch.catatan_batch && (
                  <p className="text-xs text-[#5c534c] bg-[#faf6f1] p-3 rounded-xl border border-black/8 leading-relaxed">
                    <strong>Catatan Trainer:</strong> {activeBatch.catatan_batch}
                  </p>
                )}
              </div>

              {/* Quota Gauge Card (11 - 17 Kru) */}
              <div className="p-6 rounded-2xl bg-white border border-black/8 shadow-none flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-[#5c534c] uppercase tracking-wider">Kapasitas Kelas Resmi</span>
                    <span className="font-mono font-bold text-[#1f1a17]">
                      {activeBatch.peserta.length} / 17 Kru
                    </span>
                  </div>

                  {/* Progress Bar with Min (11) and Max (17) Markers */}
                  <div className="w-full h-3 bg-[#faf6f1] rounded-full border border-black/8 overflow-hidden relative my-2">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        activeBatch.peserta.length < 11
                          ? 'bg-amber-500'
                          : activeBatch.peserta.length > 17
                          ? 'bg-[#a63232]'
                          : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.min(100, (activeBatch.peserta.length / 17) * 100)}%` }}
                    />
                  </div>

                  {/* Range indicator */}
                  <div className="flex justify-between text-[11px] text-[#5c534c] font-mono px-0.5">
                    <span>Min: 11 Kru</span>
                    <span>Ideal: 11-17 Kru</span>
                    <span>Maks: 17 Kru</span>
                  </div>
                </div>

                {/* Status Message */}
                {capacityInfo && (
                  <div className={`p-3 rounded-xl border text-xs leading-relaxed ${capacityInfo.colorClass}`}>
                    <div className="font-bold">{capacityInfo.label}</div>
                    <p className="mt-0.5 text-[11px]">{capacityInfo.pesan}</p>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setManualParticipantModalOpen(true)}
                    className="w-full min-h-[42px] py-2.5 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Plus size={14} />
                    <span>Tambah Peserta Manual (Pengganti)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('radar_kru')}
                    className="w-full min-h-[40px] py-2 rounded-xl border border-black/10 bg-[#faf6f1] hover:bg-[#f4eee6] text-[#1f1a17] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={14} className="text-[#7a2426]" />
                    <span>Tambah Peserta dari Master Kru</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Notice Toast */}
          {batchNotice && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center justify-between">
              <span>{batchNotice}</span>
              <button type="button" onClick={() => setBatchNotice(null)} className="text-amber-800 font-bold cursor-pointer">
                Tutup
              </button>
            </div>
          )}

          {/* Table: Daftar Peserta Terdaftar di Batch */}
          {activeBatch && (
            <div className="p-6 rounded-2xl bg-white border border-black/8 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/8">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#1f1a17] tracking-tight">
                    Daftar Peserta Batch ({activeBatch.peserta.length} Personil)
                  </h3>
                  <p className="text-xs text-[#5c534c] mt-0.5">
                    Validasi absensi 10 sesi materi dan nilai Uji Praktik RnD 16 Jam
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('absensi_nilai')}
                    className="text-xs font-bold text-[#7a2426] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Buka Matriks Absensi 10 Sesi</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>

              {activeBatch.peserta.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#5c534c]">
                  Belum ada peserta yang dimasukkan ke dalam batch ini. Silakan klik tombol "Tambah Peserta dari Master Kru" di atas.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-black/8 bg-[#faf6f1] text-[#5c534c] font-semibold text-xs">
                        <th className="py-3 px-3">Nama Kru & Divisi</th>
                        <th className="py-3 px-2 text-center">L/P</th>
                        <th className="py-3 px-3">Kategori Pelatihan</th>
                        <th className="py-3 px-3">Masa Kerja</th>
                        <th className="py-3 px-3 text-center">Absensi (10 Sesi)</th>
                        <th className="py-3 px-3 text-center">Uji RnD (16 Jam)</th>
                        <th className="py-3 px-3 text-center">Survey</th>
                        <th className="py-3 px-3 text-center">Status</th>
                        <th className="py-3 px-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/8">
                      {activeBatch.peserta.map((p, pIdx) => {
                        const hadirCount = Object.values(p.absensi).filter(Boolean).length;
                        return (
                          <tr key={`${p.kru_id}-${pIdx}`} className="hover:bg-[#faf6f1] transition-colors">
                            <td className="py-3 px-3">
                              <div className="font-bold text-[#1f1a17]">{p.nama_kru}</div>
                              <div className="text-[11px] text-[#5c534c]">{p.divisi} · {p.kode_outlet}</div>
                            </td>
                            <td className="py-3 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleCycleParticipantGender(p.kru_id)}
                                title="Klik untuk ganti gender (L / P / belum diisi)"
                                className={`min-w-[30px] h-7 px-2 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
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
                            <td className="py-3 px-3">
                              <span className={`text-[11px] font-semibold ${
                                p.tipe.includes('Baru')
                                  ? 'text-[#1f1a17]'
                                  : 'text-[#9a6700]'
                              }`}>
                                {p.tipe}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono text-[#5c534c]">
                              {p.hari_kerja} Hari Kerja
                            </td>
                            <td className="py-3 px-3 text-center font-bold">
                              <span className={hadirCount === 10 ? 'text-emerald-700' : 'text-amber-700'}>
                                {hadirCount} / 10 Sesi
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center font-mono font-bold">
                              <span className={p.nilai_praktik_rnd >= 85 ? 'text-emerald-700' : 'text-amber-700'}>
                                {p.nilai_praktik_rnd} / 100
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <div className="flex items-center justify-center gap-0.5 text-amber-500">
                                <span>★</span>
                                <span className="font-bold text-[#1f1f1f] text-xs">{p.survey_kepuasan}</span>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className={`text-[11px] font-semibold ${
                                p.status_kelulusan === 'Lulus'
                                  ? 'text-emerald-700'
                                  : p.status_kelulusan === 'Sedang Berjalan'
                                  ? 'text-sky-700'
                                  : 'text-[#a63232]'
                              }`}>
                                {p.status_kelulusan}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEvaluationModalParticipant({ batch: activeBatch, participant: p })}
                                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#faeeee] hover:bg-[#f2dede] text-[#7a2426] border border-[#7a2426]/15 text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                                  title="Buka Form Penilaian Kru Onboarding"
                                >
                                  <Award size={12} />
                                  <span>Nilai Kru</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveParticipant(p.kru_id)}
                                  className="p-1.5 rounded-lg border border-black/8 text-[#5c534c] hover:text-[#a63232] hover:border-rose-300"
                                  title="Keluarkan dari Batch"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          SUB-TAB 3: PENILAIAN PRAKTIK PRODUK SOP
          =================================================================== */}
      {activeSubTab === 'penilaian' && (
        <div className="space-y-3">
          {penilaianMode === 'log' && (
            <div className="flex items-center justify-between p-2.5 px-4 bg-white rounded-xl border border-black/8 text-xs">
              <span className="font-bold text-[#3d3d3d] flex items-center gap-1.5">
                <FileText size={14} className="text-[#7a2426]" />
                <span>Log Aktivitas Penilaian (Audit Trail)</span>
              </span>
              <button
                type="button"
                onClick={() => setPenilaianMode('produk')}
                className="btn-enterprise-primary text-xs"
              >
                <ArrowLeft size={13} />
                <span>Kembali ke Form Penilaian Praktik</span>
              </button>
            </div>
          )}

          {penilaianMode === 'produk' ? (
            <OnboardingProductPracticeView
              selectedOutletCode={selectedOutletCode}
              onOpenFullAuditLog={() => setPenilaianMode('log')}
              launchIntent={practiceLaunchIntent}
              onLaunchIntentHandled={() => setPracticeLaunchIntent(null)}
            />
          ) : (
            <OnboardingActivityLogView
              selectedOutletCode={selectedOutletCode}
              onNavigateToPractice={() => setPenilaianMode('produk')}
            />
          )}
        </div>
      )}

      {/* ===================================================================
          SUB-TAB: SMART ONBOARDING STATION & TASK ALLOCATOR
          =================================================================== */}
      {activeSubTab === 'allocator' && (
        <SmartTaskAllocatorView
          batches={batches}
          selectedBatchId={selectedBatchId}
          onSelectBatch={setSelectedBatchId}
          onBatchSaved={() => setBatches(db.getOnboardingBatches())}
          onLaunchPractice={(intent) => {
            setPracticeLaunchIntent(intent);
            setActiveSubTab('penilaian');
            setPenilaianMode('produk');
          }}
          onOpenBatchesTab={() => setActiveSubTab('batches')}
        />
      )}

      {/* ===================================================================
          SUB-TAB: RADAR KELAYAKAN KRU (DETEKSI KARYAWAN BARU 1-45 HARI)
          =================================================================== */}
      {activeSubTab === 'radar_kru' && (
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubTab('batches')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-black/8 bg-white text-xs font-bold text-[#1f1a17] hover:bg-[#faf6f1] transition-all cursor-pointer shadow-xs"
            >
              <ArrowLeft size={14} className="text-[#7a2426]" />
              <span>Kembali ke Manajemen Batch</span>
            </button>
            <span className="text-xs text-[#5c534c]">/</span>
            <span className="text-xs font-bold text-[#7a2426]">Radar Kelayakan Kru (1-45 Hari)</span>
          </div>
          <div className="p-6 rounded-2xl bg-white border border-black/8 shadow-none space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/8">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#1f1a17] tracking-tight">Radar Otomatis Masa Kerja Kru (1 s.d. 45 Hari)</h3>
                <p className="text-xs text-[#5c534c] mt-0.5">
                  Karyawan baru wajib mengikuti Onboarding 3 Hari. Karyawan lama dengan gap kompetensi direkomendasikan Retraining.
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5c534c]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama kru atau outlet..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-black/8 text-xs text-[#1f1a17] placeholder-[#837971] focus:outline-none focus:border-[#7a2426]"
                />
              </div>
            </div>

            {/* List Kru */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {kruOnboardingStatus
                .filter(k => !searchQuery.trim() || k.nama_kru.toLowerCase().includes(searchQuery.toLowerCase()) || k.kode_outlet.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((k) => (
                  <div
                    key={k.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                      k.isAlreadyInBatch
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : k.wajibOnboarding
                        ? 'bg-white border-black/8 hover:border-[#7a2426]/50'
                        : 'bg-[#faf6f1] border-black/8'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                          k.wajibOnboarding
                            ? 'bg-[#f4eee6] text-[#1f1a17] border-black/10'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}>
                          {k.statusBadge}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#5c534c]">
                          {k.hariKerja} Hari Kerja
                        </span>
                      </div>

                      <div className="font-bold text-[#1f1a17] text-sm">{k.nama_kru}</div>
                      <div className="text-xs text-[#5c534c] mt-0.5">
                        {k.divisi} • Outlet {k.kode_outlet}
                      </div>
                      <div className="text-[11px] text-[#5c534c] mt-1">
                        Tgl Masuk: {k.tanggal_masuk || '-'}
                      </div>
                    </div>

                    <div className="pt-3 mt-3 border-t border-black/8">
                      {k.isAlreadyInBatch ? (
                        <div className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 size={13} />
                          <span>Terdaftar di Batch Aktif</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAddKruToBatch(k)}
                          className="w-full py-1.5 rounded-xl bg-[#faf6f1] hover:bg-red-50 text-[#7a2426] border border-black/8 hover:border-[#7a2426] text-xs font-bold transition-all flex items-center justify-center gap-1"
                        >
                          <Plus size={13} />
                          <span>+ Daftarkan ke {activeBatch?.nomor_batch || 'Batch'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-TAB: ABSENSI & NILAI EVALUASI RND 16 JAM
          =================================================================== */}
      {activeSubTab === 'absensi_nilai' && (
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubTab('batches')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-black/8 bg-white text-xs font-bold text-[#1f1a17] hover:bg-[#faf6f1] transition-all cursor-pointer shadow-xs"
            >
              <ArrowLeft size={14} className="text-[#7a2426]" />
              <span>Kembali ke Manajemen Batch</span>
            </button>
            <span className="text-xs text-[#5c534c]">/</span>
            <span className="text-xs font-bold text-[#7a2426]">Matriks Absensi 10 Sesi & Uji Praktik</span>
          </div>
          <div className="p-6 rounded-2xl bg-white border border-black/8 shadow-none space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/8">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#1f1a17] tracking-tight">
                  Matriks Absensi 10 Sesi & Penilaian Uji Praktik RnD 16 Jam
                </h3>
                <p className="text-xs text-[#5c534c] mt-0.5">
                  Klik kotak checklist untuk mencatat kehadiran per sesi. Nilai Praktik RnD mencakup 8 jam Hari 2 dan 8 jam Hari 3.
                </p>
              </div>

              <div className="text-xs font-bold text-[#7a2426]">
                Batch: {activeBatch?.nomor_batch} ({(activeBatch?.peserta?.length || 0)} Peserta)
              </div>
            </div>

            {(!activeBatch || (activeBatch?.peserta?.length || 0) === 0) ? (
              <div className="py-12 text-center text-xs text-[#5c534c]">
                Belum ada peserta di batch ini. Tambahkan peserta dari tab "Radar Kelayakan Kru".
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-black/8 bg-[#faf6f1] text-[#5c534c] font-bold text-[11px]">
                      <th className="py-2.5 px-2">Nama Kru</th>
                      <th className="py-2.5 px-1 text-center" title="Sesi 1: Budaya & Pest Control (2 Jam)">H1-S1</th>
                      <th className="py-2.5 px-1 text-center" title="Sesi 2: SOP Kebersihan & K3 (1 Jam)">H1-S2</th>
                      <th className="py-2.5 px-1 text-center" title="Sesi 3: Kasir & Online (1 Jam)">H1-S3</th>
                      <th className="py-2.5 px-1 text-center" title="Sesi 4: Service Excellence (1 Jam)">H1-S4</th>
                      <th className="py-2.5 px-1 text-center" title="Sesi 5: Stok & FIFO (1 Jam)">H1-S5</th>
                      <th className="py-2.5 px-1 text-center" title="Sesi 6: Handling Complaint (1 Jam)">H1-S6</th>
                      <th className="py-2.5 px-1 text-center" title="Sesi 7: Motivasi Hari 1 (1 Jam)">H1-S7</th>
                      <th className="py-2.5 px-1 text-center bg-red-50 text-[#7a2426]" title="Sesi 8: SOP Produk RnD Bagian 1 (8 Jam)">H2-RnD</th>
                      <th className="py-2.5 px-1 text-center bg-red-50 text-[#7a2426]" title="Sesi 9: SOP Produk RnD Bagian 2 (8 Jam)">H3-RnD</th>
                      <th className="py-2.5 px-1 text-center" title="Sesi 10: Evaluasi & Komitmen (1 Jam)">H3-S10</th>
                      <th className="py-2.5 px-2 text-center">Nilai RnD</th>
                      <th className="py-2.5 px-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/8">
                    {(activeBatch?.peserta || []).map((p, pIdx) => (
                      <tr key={`${p.kru_id}-${pIdx}`} className="hover:bg-[#faf6f1] transition-colors">
                        <td className="py-2 px-2">
                          <div className="font-bold text-[#1f1a17] truncate">{p.nama_kru}</div>
                          <div className="text-[11px] text-[#5c534c]">{p.divisi}</div>
                        </td>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sNo) => {
                          const isChecked = !!p.absensi[sNo];
                          return (
                            <td key={sNo} className="py-2 px-1 text-center">
                              <button
                                type="button"
                                onClick={() => handleToggleAttendance(p.kru_id, sNo)}
                                className={`w-6 h-6 rounded-md border flex items-center justify-center transition-all ${
                                  isChecked
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white border-black/8 text-transparent hover:border-[#7a2426]'
                                }`}
                                title={`Toggle Absensi Sesi ${sNo}`}
                              >
                                <Check size={12} strokeWidth={3} />
                              </button>
                            </td>
                          );
                        })}
                        <td className="py-2 px-2 text-center font-mono font-bold">
                          <span className={p.nilai_praktik_rnd >= 85 ? 'text-emerald-700' : p.nilai_praktik_rnd >= 70 ? 'text-amber-700' : 'text-rose-700'}>
                            {p.nilai_praktik_rnd}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => setEvaluationModalParticipant({ batch: activeBatch, participant: p })}
                            className="px-2 py-0.5 rounded-lg bg-red-50 text-[#7a2426] border border-red-200 text-[11px] font-bold hover:bg-red-100 transition-all cursor-pointer inline-flex items-center gap-1"
                            title="Buka Form Penilaian Kru Onboarding"
                          >
                            <Award size={10} />
                            <span>{p.status_kelulusan}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-TAB 1: MASTER SILABUS KURIKULUM BAKU 3 HARI (10 SESI - 25 JAM)
          =================================================================== */}
      {activeSubTab === 'silabus' && (
        <div className="space-y-6">
          <div className="p-5 sm:p-6 rounded-2xl bg-white border border-black/8 shadow-none space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-black/8">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#1f1a17] tracking-tight">
                  Silabus Resmi Onboarding &amp; Retraining Kru HARA Chicken
                </h3>
                <p className="text-xs text-[#5c534c] mt-0.5">
                  Standarisasi 10 materi kurikulum (Total 25 Jam) · KKM Kelulusan 70 · Klik kartu sesi untuk melihat detail SOP.
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {([
                  { id: 'ALL', label: 'Semua (3 Hari)' },
                  { id: 1, label: 'Hari 1' },
                  { id: 2, label: 'Hari 2' },
                  { id: 3, label: 'Hari 3' },
                ] as const).map((d) => (
                  <button
                    key={String(d.id)}
                    type="button"
                    onClick={() => setSilabusDayFilter(d.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      silabusDayFilter === d.id
                        ? 'bg-[#7a2426] text-white border-[#7a2426]'
                        : 'bg-[#faf6f1] text-[#5c534c] border-black/8 hover:bg-[#f4eee6]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3 Days Grouped Display */}
            <div className="space-y-6">
              {([1, 2, 3] as const)
                .filter((hariNo) => silabusDayFilter === 'ALL' || silabusDayFilter === hariNo)
                .map((hariNo) => {
                const daySessions = MASTER_KURIKULUM_3HARI.filter(s => s.hari === hariNo);
                const totalJam = daySessions.reduce((acc, curr) => acc + curr.durasi_jam, 0);
                return (
                  <div key={hariNo} className="space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-black/8">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#7a2426] text-white flex items-center justify-center text-xs font-bold">
                          {hariNo}
                        </span>
                        <h4 className="font-black text-sm text-[#1f1a17]">
                          HARI KE-{hariNo} ({daySessions.length} Materi • Total {totalJam} Jam)
                        </h4>
                      </div>
                      <span className="text-xs text-[#5c534c] font-semibold">
                        {hariNo === 1 ? 'Budaya, K3 & Operasional Dasar' : hariNo === 2 ? 'RnD Produk Bagian I (Hands-on)' : 'RnD Produk Bagian II & Komitmen'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {daySessions.map((s) => (
                        <div
                          key={s.no}
                          className="p-4 rounded-2xl bg-[#faf6f1] border border-black/8 flex flex-col justify-between space-y-2 hover:bg-white hover:border-[#7a2426]/30 transition-all cursor-pointer"
                          onClick={() => setSelectedSessionDetail(s)}
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-bold text-[#7a2426]">Sesi #{s.no} • {s.durasi_jam} Jam</span>
                              <span className="text-[11px] font-semibold text-[#5c534c]">{s.trainer_role}</span>
                            </div>
                            <h5 className="font-bold text-[#1f1a17] text-sm leading-snug">{s.judul}</h5>
                            <p className="text-xs text-[#5c534c] mt-1 leading-relaxed">{s.tujuan}</p>
                          </div>

                          <div className="pt-2 border-t border-black/8 flex items-center justify-between text-[11px] text-[#5c534c]">
                            <span>Metode: {s.metode}</span>
                            <span className="font-semibold text-[#7a2426]">Detail SOP →</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-TAB 4: ANALITIK DIAGNOSTIK ONBOARDING MULTI-PERIODE
          =================================================================== */}
      {activeSubTab === 'analyst' && (
        <div className="space-y-6">
          <OnboardingAnalyticsDashboard
            initialOutletCode={selectedOutletCode}
            onSelectProductForPractice={() => {
              setActiveSubTab('penilaian');
              setPenilaianMode('produk');
            }}
          />
        </div>
      )}

      {/* ===================================================================
          MODAL: BUKA BATCH BARU
          =================================================================== */}
      <AnimatePresence>
        {newBatchModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-md w-full p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-black/8">
                <h3 className="font-bold text-[#1f1a17]">Buka Batch Pelatihan Onboarding Baru</h3>
                <button
                  type="button"
                  onClick={() => setNewBatchModalOpen(false)}
                  className="text-[#5c534c] hover:text-[#1f1a17]"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateBatch} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#1f1a17] mb-1">Nama Batch Pelatihan</label>
                  <input
                    type="text"
                    value={batchForm.nama_batch}
                    onChange={(e) => setBatchForm({ ...batchForm, nama_batch: e.target.value })}
                    required
                    className="w-full p-2.5 rounded-xl border border-black/8 text-xs text-[#1f1a17]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-[#1f1a17] mb-1">Tanggal Mulai</label>
                    <input
                      type="date"
                      value={batchForm.tanggal_mulai}
                      onChange={(e) => setBatchForm({ ...batchForm, tanggal_mulai: e.target.value })}
                      required
                      className="w-full p-2.5 rounded-xl border border-black/8 text-xs text-[#1f1a17]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#1f1a17] mb-1">Tanggal Selesai</label>
                    <input
                      type="date"
                      value={batchForm.tanggal_selesai}
                      onChange={(e) => setBatchForm({ ...batchForm, tanggal_selesai: e.target.value })}
                      required
                      className="w-full p-2.5 rounded-xl border border-black/8 text-xs text-[#1f1a17]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#1f1a17] mb-1">Lokasi Outlet Pelatihan</label>
                  <HaraSelect
                    value={batchForm.kode_outlet_lokasi}
                    onChange={(val) => setBatchForm({ ...batchForm, kode_outlet_lokasi: val })}
                    options={outlets.map((o) => ({
                      value: o.kode_outlet,
                      label: `${o.nama_outlet} (${o.kode_outlet})`,
                    }))}
                    searchable
                    searchPlaceholder="Cari lokasi outlet..."
                    size="sm"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#1f1a17] mb-1">Catatan Batch</label>
                  <textarea
                    rows={2}
                    value={batchForm.catatan_batch}
                    onChange={(e) => setBatchForm({ ...batchForm, catatan_batch: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-black/8 text-xs text-[#1f1a17]"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setNewBatchModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-black/8 text-[#5c534c] text-xs font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-semibold shadow-xs"
                  >
                    Simpan Batch
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===================================================================
          MODAL: EVALUASI KOMPREHENSIF KRU ONBOARDING (SESI, RND, SUHU & TIMER ADAPTIF)
          =================================================================== */}
      <AnimatePresence>
        {evaluationModalParticipant && (
          <OnboardingEvaluationComprehensiveModal
            batch={evaluationModalParticipant.batch}
            participant={evaluationModalParticipant.participant}
            onClose={() => setEvaluationModalParticipant(null)}
            onSave={(rndScore, surveyVal, statusVal, catatanVal, absensiMap, nilaiSesiMap) => {
              handleSaveEvaluation(
                evaluationModalParticipant.participant.kru_id,
                rndScore,
                surveyVal,
                statusVal,
                catatanVal,
                absensiMap,
                nilaiSesiMap
              );
            }}
          />
        )}
      </AnimatePresence>

      {/* ===================================================================
          MODAL: DETAIL SESI KURIKULUM
          =================================================================== */}
      <AnimatePresence>
        {selectedSessionDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-md w-full p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between pb-3 border-b border-black/8">
                <div>
                  <span className="text-[11px] font-bold text-[#7a2426] uppercase tracking-wider">
                    Sesi #{selectedSessionDetail.no} • Hari Ke-{selectedSessionDetail.hari}
                  </span>
                  <h3 className="font-bold text-[#1f1a17] text-sm mt-0.5">{selectedSessionDetail.judul}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSessionDetail(null)}
                  className="text-[#5c534c] hover:text-[#1f1a17]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-[#faf6f1] border border-black/8">
                  <span className="font-bold text-[#1f1a17]">Tujuan Pembelajaran:</span>
                  <p className="mt-1 text-[#5c534c] leading-relaxed">{selectedSessionDetail.tujuan}</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl border border-black/8">
                    <span className="text-[#5c534c] text-[11px]">Alokasi Waktu</span>
                    <div className="font-bold text-[#1f1a17] mt-0.5">{selectedSessionDetail.durasi_jam} Jam</div>
                  </div>
                  <div className="p-2.5 rounded-xl border border-black/8">
                    <span className="text-[#5c534c] text-[11px]">Pemateri / Trainer</span>
                    <div className="font-bold text-[#1f1a17] mt-0.5 truncate">{selectedSessionDetail.trainer_role}</div>
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-black/8">
                  <span className="font-bold text-[#1f1a17]">Metode & Evaluasi:</span>
                  <p className="mt-1 text-[#5c534c]"><strong>Metode:</strong> {selectedSessionDetail.metode}</p>
                  <p className="mt-0.5 text-[#5c534c]"><strong>Bentuk Evaluasi:</strong> {selectedSessionDetail.evaluasi}</p>
                </div>
              </div>

              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={() => setSelectedSessionDetail(null)}
                  className="px-4 py-2 rounded-xl bg-[#faf6f1] border border-black/8 hover:bg-[#f4eee6] text-[#1f1a17] text-xs font-semibold"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===================================================================
          MODAL: TAMBAH PESERTA MANUAL (PENGGANTI)
          =================================================================== */}
      {manualParticipantModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-md w-full text-[#1f1a17]">
            <div className="p-4 border-b border-black/8 flex items-center justify-between bg-[#faf6f1] rounded-t-2xl">
              <h3 className="font-bold text-sm text-[#1f1a17]">Tambah Peserta Manual (Pengganti)</h3>
              <button
                type="button"
                onClick={() => setManualParticipantModalOpen(false)}
                className="p-1 rounded text-[#837971] hover:text-[#3d3d3d]"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveManualParticipant} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#5c534c] mb-1">Nama Lengkap Kru Peserta:</label>
                <input
                  type="text"
                  required
                  value={manualNama}
                  onChange={(e) => setManualNama(e.target.value)}
                  placeholder="Ketik nama lengkap..."
                  className="w-full p-2.5 rounded-xl border border-black/8 font-semibold text-[#1f1a17]"
                  autoFocus
                />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-[#5c534c] mb-1">Nama Outlet Tujuan:</label>
                  <OutletNameCombobox
                    value={manualOutlet}
                    valueMode="name"
                    outlets={outlets}
                    onChange={(val, meta) => {
                      setManualOutlet(val);
                      if (meta?.created) {
                        setOutlets(db.getTable<Outlet>('outlets'));
                      }
                    }}
                    placeholder="Pilih atau ketik nama outlet (kode otomatis)..."
                    size="sm"
                    allowCreateNew
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#5c534c] mb-1">Divisi:</label>
                  <HaraSelect
                    value={manualDivisi}
                    onChange={(val) => setManualDivisi(val as Division)}
                    options={[
                      { value: 'Kitchen', label: 'Kitchen' },
                      { value: 'Kasir', label: 'Kasir' },
                      { value: 'Geprek', label: 'Geprek' },
                      { value: 'Helper', label: 'Helper' },
                    ]}
                    size="sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#5c534c] mb-1">Tipe Status:</label>
                  <HaraSelect
                    value={manualTipe}
                    onChange={(val) => setManualTipe(val as any)}
                    options={[
                      { value: 'Karyawan Baru (1-45 Hari)', label: 'Karyawan Baru (1-45 Hari)' },
                      { value: 'Retraining Karyawan Lama', label: 'Retraining Karyawan Lama' },
                    ]}
                    size="sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#5c534c] mb-1">Jenis Kelamin (opsional):</label>
                  <HaraSelect
                    value={manualGender}
                    onChange={(val) => setManualGender((val as GenderKru | '') || '')}
                    options={[
                      { value: '', label: 'Belum diisi' },
                      { value: 'L', label: 'Laki-laki (L)' },
                      { value: 'P', label: 'Perempuan (P)' },
                    ]}
                    size="sm"
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-black/8 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setManualParticipantModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-black/8 text-[#5c534c] font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#7a2426] text-white font-bold cursor-pointer"
                >
                  Simpan Peserta (Auto Simpan ke Master Kru)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: EDIT BATCH ONBOARDING
          =================================================================== */}
      {editBatchModalOpen && editingBatchObj && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-lg w-full overflow-hidden text-[#1f1a17]">
            <div className="p-4 border-b border-black/8 flex items-center justify-between bg-[#faf6f1]">
              <h3 className="font-bold text-sm text-[#1f1a17]">Edit Batch Onboarding</h3>
              <button
                type="button"
                onClick={() => setEditBatchModalOpen(false)}
                className="p-1 rounded text-[#837971] hover:text-[#3d3d3d]"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEditedBatch} className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-[#5c534c] mb-1">Nomor Batch:</label>
                  <input
                    type="text"
                    value={editingBatchObj.nomor_batch || ''}
                    onChange={(e) => setEditingBatchObj({ ...editingBatchObj, nomor_batch: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-black/8 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#5c534c] mb-1">Status Batch:</label>
                  <HaraSelect
                    value={editingBatchObj.status || 'Berjalan'}
                    onChange={(val) => setEditingBatchObj({ ...editingBatchObj, status: val as any })}
                    options={[
                      { value: 'Direncanakan', label: 'Direncanakan' },
                      { value: 'Berjalan', label: 'Berjalan' },
                      { value: 'Selesai', label: 'Selesai' },
                    ]}
                    size="sm"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#5c534c] mb-1">Nama Batch:</label>
                <input
                  type="text"
                  value={editingBatchObj.nama_batch || ''}
                  onChange={(e) => setEditingBatchObj({ ...editingBatchObj, nama_batch: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-black/8 font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-[#5c534c] mb-1">Tanggal Mulai:</label>
                  <input
                    type="date"
                    value={editingBatchObj.tanggal_mulai || ''}
                    onChange={(e) => setEditingBatchObj({ ...editingBatchObj, tanggal_mulai: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-black/8 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#5c534c] mb-1">Tanggal Selesai:</label>
                  <input
                    type="date"
                    value={editingBatchObj.tanggal_selesai || ''}
                    onChange={(e) => setEditingBatchObj({ ...editingBatchObj, tanggal_selesai: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-black/8 font-semibold"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#5c534c] mb-1">Lokasi Training TC:</label>
                <input
                  type="text"
                  value={editingBatchObj.kode_outlet_lokasi || 'Kantor Lempongsari'}
                  onChange={(e) => setEditingBatchObj({ ...editingBatchObj, kode_outlet_lokasi: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-black/8 font-bold bg-[#faf6f1]"
                />
              </div>
              <div className="pt-3 border-t border-black/8 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditBatchModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-black/8 text-[#5c534c] font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#7a2426] text-white font-bold cursor-pointer"
                >
                  Simpan Perubahan Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: KONFIRMASI HAPUS BATCH (SAFE FOR IFRAME)
          =================================================================== */}
      <AnimatePresence>
        {deleteBatchTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-sm w-full p-5 space-y-4 text-xs text-[#1f1a17]"
            >
              <div className="flex items-center justify-between pb-2 border-b border-black/8">
                <h3 className="font-bold text-sm text-[#7a2426] flex items-center gap-1.5">
                  <Trash2 size={16} />
                  <span>Hapus Batch Pelatihan?</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setDeleteBatchTarget(null)}
                  className="text-[#5c534c] hover:text-[#1f1a17]"
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-[#5c534c] leading-relaxed">
                Apakah Anda yakin ingin menghapus kelas <strong>"{deleteBatchTarget.nama_batch}"</strong> ({deleteBatchTarget.nomor_batch})?
              </p>
              <div className="p-3 bg-[#faf6f1] rounded-xl border border-black/8 text-[11px] text-[#5c534c] space-y-1">
                <div>• Data peserta tetap aman dan tersimpan di Master Kru.</div>
                <div>• Tindakan ini akan menghapus batch dari daftar lokal dan cloud.</div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteBatchTarget(null)}
                  className="px-4 py-2 rounded-xl border border-black/8 text-[#5c534c] font-bold hover:bg-[#faf6f1] transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteBatch}
                  className="px-4 py-2 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white font-bold cursor-pointer transition-colors shadow-xs"
                >
                  Ya, Hapus Batch
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: KONFIRMASI KELUARKAN PESERTA DARI BATCH */}
      <AnimatePresence>
        {removeParticipantTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-sm w-full p-5 space-y-4 text-xs text-[#1f1a17]"
            >
              <div className="flex items-center justify-between pb-2 border-b border-black/8">
                <h3 className="font-bold text-sm text-[#7a2426] flex items-center gap-1.5">
                  <Trash2 size={16} />
                  <span>Keluarkan Peserta dari Batch?</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setRemoveParticipantTarget(null)}
                  className="text-[#5c534c] hover:text-[#1f1a17] cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <p className="text-[#5c534c] leading-relaxed">
                Keluarkan <strong>{removeParticipantTarget.nama_kru}</strong> dari daftar peserta batch ini? Data profil kru di Master Kru tetap tersimpan aman.
              </p>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRemoveParticipantTarget(null)}
                  className="px-4 py-2 rounded-xl border border-black/8 text-[#5c534c] font-bold hover:bg-[#faf6f1] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmRemoveParticipant}
                  className="px-4 py-2 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white font-bold cursor-pointer shadow-xs"
                >
                  Ya, Keluarkan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

function GraduationCapIcon(props: { size?: number }) {
  return <Award {...props} />;
}

interface OnboardingEvaluationModalProps {
  batch: OnboardingBatch;
  participant: OnboardingParticipant;
  onClose: () => void;
  onSave: (
    rndScore: number,
    surveyVal: number,
    statusVal: 'Lulus' | 'Remedial' | 'Sedang Berjalan',
    catatanVal: string,
    absensiMap: Record<number, boolean>,
    nilaiSesiMap: Record<number, number>
  ) => void;
}

const OnboardingEvaluationComprehensiveModal: React.FC<OnboardingEvaluationModalProps> = ({
  batch,
  participant,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<'praktik_rnd' | 'checklist_sesi' | 'rekap'>('praktik_rnd');
  const [rndScore, setRndScore] = useState<number>(participant.nilai_praktik_rnd || 90);
  const [surveyVal, setSurveyVal] = useState<number>(participant.survey_kepuasan || 5);
  const [statusVal, setStatusVal] = useState<'Lulus' | 'Remedial' | 'Sedang Berjalan'>(participant.status_kelulusan || 'Lulus');
  const [catatanVal, setCatatanVal] = useState<string>(
    participant.catatan || `Kru telah menyelesaikan uji praktik RnD dan kurikulum onboarding sesuai standar baku SOP ${participant.divisi}.`
  );

  // 10 Sessions attendance and scores
  const [absensiMap, setAbsensiMap] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {
      1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true,
    };
    return { ...initial, ...(participant.absensi || {}) };
  });

  const [nilaiSesiMap, setNilaiSesiMap] = useState<Record<number, number>>(() => {
    const initial: Record<number, number> = {
      1: 90, 2: 90, 3: 88, 4: 90, 5: 90, 6: 88, 7: 92, 8: 92, 9: 92, 10: 95,
    };
    return { ...initial, ...(participant.nilai_evaluasi || {}) };
  });

  const isKitchen = participant.divisi === 'Kitchen';
  const isKasir = participant.divisi === 'Kasir';
  const isGeprek = participant.divisi === 'Geprek';
  const isHelper = participant.divisi === 'Helper';

  const [nasiMiyakoCupOk, setNasiMiyakoCupOk] = useState(true);
  const [timerToleransiOk, setTimerToleransiOk] = useState(true);
  const [suhuTermalOk, setSuhuTermalOk] = useState(true);
  const [higienitasOk, setHigienitasOk] = useState(true);

  const toggleAllAttendance = () => {
    const next: Record<number, boolean> = {};
    for (let i = 1; i <= 10; i++) {
      next[i] = true;
    }
    setAbsensiMap(next);
  };

  const handleSave = () => {
    onSave(rndScore, surveyVal, statusVal, catatanVal, absensiMap, nilaiSesiMap);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-2xl w-full my-6 overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="p-5 bg-[#1f1a17] text-white flex items-start justify-between gap-4 border-b border-black/15">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-red-300">
                {batch.nomor_batch}
              </span>
              <span className="text-[#5c534c]" aria-hidden="true">·</span>
              <span className="text-[#b5aba2]">
                {participant.tipe} · {participant.hari_kerja} Hari Kerja
              </span>
            </div>
            <h3 className="text-lg font-bold tracking-tight flex items-center gap-2">
              <span>{participant.nama_kru}</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-lg bg-white/10 text-[#eae2d6]">
                Divisi {participant.divisi}
              </span>
            </h3>
            <p className="text-xs text-[#b5aba2]">
              Form Penilaian Komprehensif: Uji Praktik RnD 16 Jam, Parameter Suhu & Timer Adaptif, serta 10 Sesi Baku.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#b5aba2] hover:text-white transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex border-b border-black/8 bg-[#faf6f1] px-4 pt-2 gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('praktik_rnd')}
            className={`py-2 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'praktik_rnd'
                ? 'border-[#7a2426] text-[#7a2426] font-black'
                : 'border-transparent text-[#5c534c] hover:text-[#1f1a17]'
            }`}
          >
            <Wrench size={14} />
            <span>1. Uji Praktik RnD Adaptif</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('checklist_sesi')}
            className={`py-2 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'checklist_sesi'
                ? 'border-[#7a2426] text-[#7a2426] font-black'
                : 'border-transparent text-[#5c534c] hover:text-[#1f1a17]'
            }`}
          >
            <BookOpen size={14} />
            <span>2. Checklist 10 Sesi Baku</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rekap')}
            className={`py-2 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'rekap'
                ? 'border-[#7a2426] text-[#7a2426] font-black'
                : 'border-transparent text-[#5c534c] hover:text-[#1f1a17]'
            }`}
          >
            <Award size={14} />
            <span>3. Skor & Rekomendasi</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
          {/* TAB 1: UJI PRAKTIK RND ADAPTIF */}
          {activeTab === 'praktik_rnd' && (
            <div className="space-y-4">
              {/* Standar Nasi: Rasio Cup Miyako (Bukan Ditimbang Gram) */}
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Scale size={16} className="text-amber-800" />
                    <span className="font-bold text-amber-900 text-xs">
                      Standar Nasi Putih: Rasio Cup Miyako & Centong Standar
                    </span>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-amber-900 border border-amber-200">
                    SOP Anti-Plenger
                  </span>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Sesuai standar operasional HARA Chicken, nasi <strong>tidak lagi ditimbang gram di piring saji</strong> saat jam operasional sibuk. Penilaian difokuskan pada:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                  <label className="flex items-start gap-2 p-2 bg-white rounded-xl border border-amber-200/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={nasiMiyakoCupOk}
                      onChange={(e) => setNasiMiyakoCupOk(e.target.checked)}
                      className="mt-0.5 accent-[#7a2426]"
                    />
                    <span className="text-[#1f1f1f]">
                      <strong>Rasio Air & Beras Miyako Tepat:</strong> 3:4, 4:5, 5:6, max 6:8 cup air.
                    </span>
                  </label>
                  <label className="flex items-start gap-2 p-2 bg-white rounded-xl border border-amber-200/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={timerToleransiOk}
                      onChange={(e) => setTimerToleransiOk(e.target.checked)}
                      className="mt-0.5 accent-[#7a2426]"
                    />
                    <span className="text-[#1f1f1f]">
                      <strong>Timer Tanak 15 Menit & Centong Standar:</strong> Didiamkan 15 mnt, saji 1 centong bulat rapi.
                    </span>
                  </label>
                </div>
              </div>

              {/* Suhu Kondisional: Termal vs Non-Termal */}
              <div className={`p-4 rounded-2xl border space-y-2 ${
                isKitchen
                  ? 'bg-rose-50/60 border-rose-200'
                  : 'bg-[#faf6f1] border-black/8'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Thermometer size={16} className={isKitchen ? 'text-[#7a2426]' : 'text-[#5c534c]'} />
                    <span className="font-bold text-[#1f1a17] text-xs">
                      {isKitchen
                        ? 'Pengukuran Suhu Termal (Deep Fryer 160°C ± 5°C)'
                        : 'Pengukuran Suhu: Non-Termal / N/A (Bebas Probe)'}
                    </span>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    isKitchen
                      ? 'bg-rose-100 text-rose-900 border-rose-300'
                      : 'bg-white text-[#3d3d3d] border-black/8'
                  }`}>
                    {isKitchen ? 'Wajib Termal' : 'Bebas Probe Termometer'}
                  </span>
                </div>
                {isKitchen ? (
                  <div className="space-y-1.5 text-[11px] text-[#3d3d3d]">
                    <p>
                      Khusus station Kitchen (Deep Fryer), setelan kompor 175°C, minyak masuk ayam 160°C (toleransi 155°C–165°C), dan suhu inti ayam matang ≥ 74°C.
                    </p>
                    <label className="flex items-center gap-2 p-2 bg-white rounded-xl border border-rose-200 cursor-pointer mt-1">
                      <input
                        type="checkbox"
                        checked={suhuTermalOk}
                        onChange={(e) => setSuhuTermalOk(e.target.checked)}
                        className="accent-[#7a2426]"
                      />
                      <span>Suhu minyak fryer stabil 160°C dan core temperature ayam terverifikasi matang aman.</span>
                    </label>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#5c534c] leading-relaxed">
                    Divisi <strong>{participant.divisi}</strong> tidak menggunakan deep fryer/kompor masak utama. Penilaian berfokus pada kecepatan transaksi, hospitality, takaran uleg cobek, atau sanitasi 4 warna lap tanpa probe suhu.
                  </p>
                )}
              </div>

              {/* Timer Adaptif (Toleransi Wajar, Tidak Kaku) */}
              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock size={16} className="text-emerald-700" />
                    <span className="font-bold text-emerald-900 text-xs">
                      Timer Adaptif & Toleransi Waktu Operasional
                    </span>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200">
                    Fleksibel Bertoleransi
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Timer tidak kaku di angka mati detik, melainkan disesuaikan dengan <strong>Agenda Resmi Training Center HARA Chicken</strong>:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-[#3d3d3d]">
                  <div className="p-2 bg-white rounded-xl border border-emerald-200">
                    <div className="font-bold text-[#1f1a17]">Nasi 4 Cup (Miyako)</div>
                    <div className="text-[11px] text-[#5c534c] font-mono">35–45 Mnt (Toleransi ±5m)</div>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-emerald-200">
                    <div className="font-bold text-[#1f1a17]">Goreng Ayam (Fryer)</div>
                    <div className="text-[11px] text-[#5c534c] font-mono">20 Mnt (Toleransi 18–22m)</div>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-emerald-200">
                    <div className="font-bold text-[#1f1a17]">Geprek Ori Cobek</div>
                    <div className="text-[11px] text-[#5c534c] font-mono">2 Mnt (Toleransi 90–150s)</div>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-emerald-200">
                    <div className="font-bold text-[#1f1a17]">Goreng Kulit / Terong</div>
                    <div className="text-[11px] text-[#5c534c] font-mono">45 Mnt / 25 Mnt</div>
                  </div>
                </div>
                <div className="text-[11px] text-emerald-900 font-medium bg-white/80 p-2 rounded-xl border border-emerald-200">
                  Batch 1: <strong>40 Mnt</strong> • Batch 2: <strong>30–40 Mnt</strong> • Tambahan Waktu Final: <strong>20–25 Mnt</strong> • Bersih-bersih: <strong>30–40 Mnt</strong>
                </div>
              </div>

              {/* Rubrik Kriteria Spesifik Divisi */}
              <div className="p-4 rounded-2xl bg-[#faf6f1] border border-black/8 space-y-2.5">
                <div className="font-bold text-[#1f1a17]">
                  Parameter Kritis Divisi {participant.divisi}:
                </div>
                {isKitchen && (
                  <div className="space-y-1 text-[11px] text-[#5c534c]">
                    <div>• 2x penepungan (dusting cubit ringan agar keriting mekar).</div>
                    <div>• Goyangkan keranjang deep fryer setiap 3 menit sekali.</div>
                    <div>• Tiriskan minyak dengan jepitan ke warmer (dilarang menuang langsung).</div>
                  </div>
                )}
                {isKasir && (
                  <div className="space-y-1 text-[11px] text-[#5c534c]">
                    <div>• Standar greeting 3S (Senyum, Salam, Sapa) ramah &lt; 3 detik.</div>
                    <div>• Penanganan komplain customer dengan metode L.A.S.T (Listen, Apologize, Solve, Thank).</div>
                    <div>• Rekonsiliasi kas shift zero minus pada mesin POS ESB.</div>
                  </div>
                )}
                {isGeprek && (
                  <div className="space-y-1 text-[11px] text-[#5c534c]">
                    <div>• Takaran sambal bawang cobek batu 30 gram konsisten.</div>
                    <div>• Siraman minyak bawang panas wangi merata pada cabai rawit merah.</div>
                    <div>• Tekstur ulek kasar alami & garnish 2 slice timun miring 45 derajat rapi.</div>
                  </div>
                )}
                {isHelper && (
                  <div className="space-y-1 text-[11px] text-[#5c534c]">
                    <div>• Disiplin pemisahan 4 warna lap resmi (Kanebo, Oranye, Microfiber, Serbet).</div>
                    <div>• Sanitasi area cuci piring & pembersihan rutin saringan grease trap.</div>
                    <div>• Pemahaman APAR P.A.S.S dan keselamatan kerja K3.</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: CHECKLIST 10 SESI BAKU */}
          {activeTab === 'checklist_sesi' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-black/8">
                <div>
                  <h4 className="font-bold text-[#1f1a17]">Kehadiran & Nilai 10 Sesi Materi (Total 25 Jam)</h4>
                  <p className="text-[11px] text-[#5c534c]">Klik checklist untuk mencatat kehadiran per sesi kurikulum resmi.</p>
                </div>
                <button
                  type="button"
                  onClick={toggleAllAttendance}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold hover:bg-emerald-100 transition-all flex items-center gap-1"
                >
                  <CheckCircle2 size={13} />
                  <span>Hadir Semua (10 Sesi)</span>
                </button>
              </div>

              <div className="space-y-2">
                {MASTER_KURIKULUM_3HARI.map((sesi) => {
                  const isPresent = !!absensiMap[sesi.no];
                  const currentScore = nilaiSesiMap[sesi.no] || 90;
                  return (
                    <div
                      key={sesi.no}
                      className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        isPresent ? 'bg-white border-black/8' : 'bg-[#faf6f1] border-dashed border-black/8 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setAbsensiMap({ ...absensiMap, [sesi.no]: !isPresent })}
                          className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                            isPresent
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border border-black/8 text-transparent hover:border-[#7a2426]'
                          }`}
                        >
                          <Check size={14} strokeWidth={3} />
                        </button>
                        <div>
                          <div className="font-bold text-[#1f1a17] flex items-center gap-1.5">
                            <span>Sesi #{sesi.no}: {sesi.judul}</span>
                            <span className="text-[11px] text-[#5c534c]">({sesi.durasi_jam} Jam)</span>
                          </div>
                          <div className="text-[11px] text-[#5c534c] mt-0.5">
                            Hari Ke-{sesi.hari} • Trainer: {sesi.trainer_role} • Evaluasi: {sesi.evaluasi}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-[#5c534c]">Nilai:</span>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={currentScore}
                          onChange={(e) => setNilaiSesiMap({ ...nilaiSesiMap, [sesi.no]: Number(e.target.value) })}
                          disabled={!isPresent}
                          className="w-14 p-1 text-center font-mono font-bold rounded-lg border border-black/8 text-xs"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: REKAP SKOR & REKOMENDASI KELULUSAN */}
          {activeTab === 'rekap' && (
            <div className="space-y-4">
              {/* Nilai Praktik RnD 16 Jam */}
              <div className="p-4 rounded-2xl bg-white border border-black/8 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="font-bold text-[#1f1a17] block">
                      Skor Uji Praktik RnD 16 Jam (Skala 0 - 100)
                    </label>
                    <p className="text-[11px] text-[#5c534c]">
                      Mencakup pengujian praktik Hari 2 (8 Jam) & Hari 3 (8 Jam).
                    </p>
                  </div>
                  <span className="font-mono text-lg font-black text-[#7a2426] bg-red-50 px-3 py-1 rounded-xl border border-red-200">
                    {rndScore} pt
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={rndScore}
                  onChange={(e) => setRndScore(Number(e.target.value))}
                  className="w-full accent-[#7a2426] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#5c534c] font-mono">
                  <span>50 (Remedial)</span>
                  <span className="font-bold text-[#7a2426]">75 (Batas KKM)</span>
                  <span>90 (Mahir)</span>
                  <span className="font-bold text-emerald-700">100 (Sempurna)</span>
                </div>
                <div className="flex gap-2 pt-1">
                  {[85, 90, 93, 95].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRndScore(preset)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                        rndScore === preset
                          ? 'bg-[#7a2426] text-white border-[#7a2426]'
                          : 'bg-[#faf6f1] text-[#1f1a17] border-black/8 hover:bg-[#f4eee6]'
                      }`}
                    >
                      Preset {preset} pt
                    </button>
                  ))}
                </div>
              </div>

              {/* Survey Kepuasan & Kelulusan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-white border border-black/8 space-y-1.5">
                  <label className="font-bold text-[#1f1a17] block">
                    Survey Kepuasan Karyawan (1-5 Bintang)
                  </label>
                  <HaraSelect
                    value={String(surveyVal)}
                    onChange={(val) => setSurveyVal(Number(val))}
                    options={[
                      { value: '5', label: '★★★★★ 5 Bintang (Sangat Puas & Termotivasi)' },
                      { value: '4', label: '★★★★☆ 4 Bintang (Puas & Paham Standar)' },
                      { value: '3', label: '★★★☆☆ 3 Bintang (Cukup)' },
                      { value: '2', label: '★★☆☆☆ 2 Bintang (Kurang Paham)' },
                      { value: '1', label: '★☆☆☆☆ 1 Bintang (Perlu Refreshment Ulang)' },
                    ]}
                    size="sm"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-black/8 space-y-1.5">
                  <label className="font-bold text-[#1f1a17] block">
                    Status Kelulusan Akhir
                  </label>
                  <HaraSelect
                    value={statusVal}
                    onChange={(val) => setStatusVal(val as any)}
                    options={[
                      { value: 'Lulus', label: 'Lulus (Tersertifikasi Onboarding Penuh)' },
                      { value: 'Sedang Berjalan', label: 'Sedang Berjalan (Belum Selesai)' },
                      { value: 'Remedial', label: 'Remedial (Perlu Praktik Ulang)' },
                    ]}
                    size="sm"
                  />
                </div>
              </div>

              {/* Catatan Trainer */}
              <div className="p-3.5 rounded-2xl bg-white border border-black/8 space-y-1.5">
                <label className="font-bold text-[#1f1a17] block">
                  Catatan Evaluasi Resmi Lead Trainer
                </label>
                <textarea
                  rows={3}
                  value={catatanVal}
                  onChange={(e) => setCatatanVal(e.target.value)}
                  placeholder="Catatan perkembangan khusus kompetensi kru..."
                  className="w-full p-2.5 rounded-xl border border-black/8 text-xs text-[#1f1a17]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-[#faf6f1] border-t border-black/8 flex items-center justify-between gap-3">
          <div className="text-[11px] text-[#5c534c]">
            Penilaian akan otomatis disinkronkan ke Rekap Nilai Batch dan Log Praktik Resmi.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-black/8 text-[#5c534c] text-xs font-semibold hover:bg-[#f4eee6] transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Check size={14} />
              <span>Simpan & Terbitkan Hasil Penilaian</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

