import React, { useState, useEffect, useMemo } from 'react';
import {
  UtensilsCrossed, Clock, CheckCircle2, AlertTriangle, Play,
  Pause, Square, RotateCcw, Award, FileText, Search,
  Filter, Check, X, ShieldAlert,
  Info, ShieldCheck, User, Users, Store, Zap, RefreshCw,
  Thermometer, Scale, BookOpen, Plus, Sparkles,
  Edit2, Edit3, Save, Trash2, Layers, HelpCircle, Eye, Printer, ChevronRight,
  ChevronLeft, ChevronDown, ArrowUp, ArrowDown, UserPlus,
  ClipboardCheck, Building2, Flame, Download, GraduationCap,
  ExternalLink, FileSpreadsheet, Copy
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { db } from '../../lib/storage';
import { matchesSelectedBatch } from '../../lib/batchFilter';
import {
  resolveLiveElapsedSeconds,
  buildStartTimerFields,
  buildStopTimerFields,
  buildAdjustTimerFields,
  tickTimerFields
} from '../../lib/timerPersistence';
import {
  calculateOnboardingPracticeScore,
  computeComposite503020,
  SCORING_WEIGHT_VERSION
} from '../../lib/onboardingScoring';
import {
  Kru, Outlet, Division, OnboardingBatch,
  PenilaianPraktikOnboardingProduk, PenilaianJobdeskStasiun,
  PenilaianSikapKebersihanKru, PenilaianTimStasiun
} from '../../types';
import { exportPenilaianPraktikProdukPDF } from '../../lib/pdfGenerator';
import {
  HARA_ONBOARDING_PRODUCTS_MASTER,
  OnboardingProductItem
} from '../../data/haraOnboardingProducts';
import {
  DAFTAR_PESERTA_ONBOARDING_TC,
  TrainingParticipantItem
} from '../../data/trainingCenterData';
import {
  RUBRIK_PENILAIAN_7_KRITERIA_HARA,
  RubrikKriteriaOnboarding,
  hitungSkorKomposit7Kriteria
} from '../../data/haraObjectiveRubrics';
import { MiniCertificateModal } from './MiniCertificateModal';
import { CrewOnboardingReportModal } from './CrewOnboardingReportModal';
import { TrainerNotesTab } from './TrainerNotesTab';
import { PracticeAnalyticsCharts } from './PracticeAnalyticsCharts';
import { ConfirmModal } from '../ui/ConfirmModal';
import {
  syncPenilaianToGoogleSheets,
  exportPenilaianToCSV,
  resolveRealOutletName,
  getSavedGoogleSheetDocUrl,
  saveGoogleSheetDocUrl,
  getGoogleSheetWebhookUrl,
  saveGoogleSheetWebhookUrl,
  testGoogleSheetWebhook,
  HARA_APPS_SCRIPT_TEMPLATE
} from '../../lib/googleSheetSync';

interface OnboardingProductPracticeViewProps {
  selectedOutletCode: string;
  onOpenFullAuditLog?: () => void;
}

export type SOPProductItem = OnboardingProductItem;
export const OFFICIAL_STATION_PRODUCTS = HARA_ONBOARDING_PRODUCTS_MASTER;
export const SOP_PRODUCTS_LIST = HARA_ONBOARDING_PRODUCTS_MASTER.map(p => ({
  nama: p.nama,
  kode: p.kode,
  day: p.day,
  station: p.station,
  divisi: p.divisi,
  stdDetik: p.stdDetik,
  isDeepFryer: p.requiresOilTemp,
  targetSuhuMinyak: p.targetSuhuMinyak,
  desc: p.deskripsi
}));

export const DAFTAR_PENILAI_DEFAULT = [
  'Onboarding Team',
  'Trainer Operasional',
  'RnD Specialist',
  'Supervisor Outlet',
  'Administrator HQ'
];

/**
 * Pemetaan Resmi 12 Peserta Kru Baru TC Lempongsari ke Outlet Penempatan Riil
 */
export const CANDIDATE_PLACEMENT_MAP: Record<string, string> = {
  // Batch 17-18 November (TC Kantor Lempongsari)
  'galih oktavian': 'Magelang Tidar',
  'dinda nur amelia': 'Patangpuluhan',
  'hasna pramudita': 'Kadisoka',
  'dimas raka': 'Mayungan',
  'marfuah purnamawati': 'Mayungan',
  'nisa nurhayati': 'Krapyak',
  'febbya kusuma devi': 'Krapyak',
  'adhelia nurul azizah': 'Bantul Niten',
  'adry naf’an syakur': 'Baki',
  "adry naf'an syakur": 'Baki',
  'adry nafan syakur': 'Baki',
  'samudra adi wijaya': 'Baki',
  'deva bagus saputra': 'Pooling',
  'andhika raynaldi': 'Palagan',
  // Batch 13-14 November (TC Kantor Lempongsari)
  'lina verda widuri': 'Bantul Niten',
  'lina verda': 'Bantul Niten',
  'talita iftinah salsabila': 'Pleret',
  'talita iftinah': 'Pleret',
  'oktavia dewi rosita': 'Patangpuluhan',
  'oktavia dewi': 'Patangpuluhan',
  'oktalivia nurandriyani': 'Mantrijeron',
  'oktalivia': 'Mantrijeron',
  'ghina houdotul jannah': 'Kertek',
  'ghina houdotul': 'Kertek',
  "saiful mu'id": 'Palagan',
  'saiful muid': 'Palagan',
  'muhammad akhtarrayza': 'Palagan',
  'akhtarrayza': 'Palagan',
  // Batch 10-11 November (TC Kantor Lempongsari)
  'dhimas panji saputro': 'Blok O',
  'dhimas panji': 'Blok O',
  'septian dwi nugroho': 'Condongcatur',
  'septian dwi': 'Condongcatur',
  'galih muhammad': 'Sedayu',
  'shereen putri': 'Cebongan',
  'muhammad iman nugroho': 'Bantul Niten',
  'muhammad iman': 'Bantul Niten',
  'alifia putriana dewi az-zahra': 'Pleret',
  'alifia putriana': 'Pleret',
  'alifia': 'Pleret',
  'yasykur kurnia': 'Office',
  'yasykur': 'Office',
  'muhammad alif alfarizki': 'Damai',
  'muhammad alif': 'Damai',
  'rahmad puji yanto': 'Kalakijo',
  'rahmad puji': 'Kalakijo',
  'banar hibatullah mukti': 'Playen',
  'banar hibatullah': 'Playen',
  'noval adittya': 'Monjali',
  'noval': 'Monjali',
  'muhammad faisal': 'Support Mobile Outlet',
  // Batch 3-4 November (TC Kantor Lempongsari)
  'achmad luthfi khakim': 'Kertek',
  'achmad luthfi': 'Kertek',
  'maulida mega': 'Borobudur',
  'lulu hidayati': 'RSI',
  'muhammad kelvin febrianto': 'RSI',
  'muhammad kelvin': 'RSI',
  'anisyatul azizah': 'Magelang Tidar',
  'elva rahmawati': 'Jakal 13',
  'difa safitri': 'Mobile Outlet',
  'hilda nur mafitiyas': 'Jl Wonosari',
  'arifatul kurniasih': 'Jl Parangtritis',
  'arifatul kurniasih new': 'Jl Parangtritis',
  'reval arfinza putra': 'Jl Parangtritis',
  'reval arfinza': 'Jl Parangtritis',
  'iqfantri mae dinar': 'Event: Jl Parangtritis',
  'farelyno mahesa nugroho': 'Mobile Outlet',
  'farelyno mahesa': 'Mobile Outlet',
  'imron irsyadi': 'Ronggolawe',
  'imron irsyadi new': 'Ronggolawe',
  'teadora mayca syilvina': 'Mobile Outlet',
  'teadora mayca': 'Mobile Outlet',
  // Kru TC Batch Sebelumnya
  'haudy rizky': 'Gito Gati',
  'vino adrian saputra': 'Glagahsari',
  'vino adrian': 'Glagahsari',
  'salwa salsabila': 'Borobudur',
  'evanda nur meilita': 'Pandega',
  'evanda nur': 'Pandega',
  'mahfud attoriq': 'Pandowoharjo',
  'davi dwi eriyanto': 'Jambon',
  'davi dwi': 'Jambon',
  'dimas mahardika': 'Purworejo',
  'muhammad nadziiful affan': 'Sorogenen',
  'kevin irawan': 'Monjali',
  'dhiya aida yumna': 'Support Mobile Outlet',
  'edvin perdana yulianto': 'Area Godean',
  'sigit nur prasetyo': 'Kamdanen',
};

export const getCandidatePlacement = (nama: string, defaultOutlet?: string): string => {
  const clean = (nama || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/new/g, '').trim();
  for (const [key, outlet] of Object.entries(CANDIDATE_PLACEMENT_MAP)) {
    if (clean.includes(key) || key.includes(clean)) return outlet;
  }
  return defaultOutlet || 'Kantor Lempongsari';
};

export interface CompletedProductRecord {
  productNama: string;
  skorAkhir: number;
  durasiDetik: number;
  waktuMulai?: string;
  timestamp: string;
  lulus: boolean;
}

export interface ProductPracticeState {
  timerSeconds: number;
  timerBaseSeconds?: number;
  timerStartedAt?: number | null;
  isTimerRunning: boolean;
  stepChecklist: { nomor: number; langkah: string; tercapai: boolean; isKritis?: boolean }[];
  knowledgeAnswers: Record<number, boolean>;
  skorKnowledge: number;
  skorKebersihan?: number;
  skorKerjasama?: number;
  suhuMinyakProbe: number;
  gramaturAktual: number;
  catatanTrainer?: string;
  catatanKebersihan?: string;
  catatanKerjasama?: string;
  waktuMulai?: string;
}

export interface AssessmentSessionTab {
  id: string;
  kruId: string;
  namaKru: string;
  isManualName: boolean;
  manualNameInput: string;
  outletCode: string;
  day: 'Day 1' | 'Day 2';
  batch: string;
  station: 'Station 1' | 'Station 2';
  productNama: string;
  productQueue?: string[];
  currentProductIndex?: number;
  completedProducts?: CompletedProductRecord[];
  timerSeconds: number;
  timerBaseSeconds?: number;
  timerStartedAt?: number | null;
  isTimerRunning: boolean;
  suhuMinyakProbe: number;
  gramaturAktual: number;
  stepChecklist: { nomor: number; langkah: string; tercapai: boolean; isKritis?: boolean }[];
  knowledgeAnswers: Record<number, boolean>;
  skorKnowledge: number;
  skorKebersihan?: number;
  skorKerjasama?: number;
  catatanTrainer: string;
  catatanKebersihan?: string;
  catatanKerjasama?: string;
  productNotes?: Record<string, string>;
  productStates?: Record<string, ProductPracticeState>;
  isSaved?: boolean;
}

export const OnboardingProductPracticeView: React.FC<OnboardingProductPracticeViewProps> = ({
  selectedOutletCode,
  onOpenFullAuditLog,
}) => {
  // Navigation Sub-Tab: 'produk' | 'jobdesk' (Catatan Trainer Kebersihan & Tim) | 'riwayat' | 'analitik_outlet'
  const [activeSubTab, setActiveSubTab] = useState<'produk' | 'riwayat' | 'jobdesk' | 'tim' | 'analitik_outlet'>(() => {
    try {
      const saved = localStorage.getItem('hara_onboarding_active_subtab');
      if (saved === 'tim') return 'jobdesk';
      if (saved && ['produk', 'riwayat', 'jobdesk', 'analitik_outlet'].includes(saved)) {
        return saved as any;
      }
    } catch {}
    return 'produk';
  });

  useEffect(() => {
    try {
      localStorage.setItem('hara_onboarding_active_subtab', activeSubTab);
    } catch {}
  }, [activeSubTab]);

  // Master lists
  const [kruList, setKruList] = useState<Kru[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [batches, setBatches] = useState<OnboardingBatch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('hara_onboarding_selected_batch_id');
      if (saved) return saved;
    } catch {}
    return 'batch-ob-2026-11-17';
  });

  useEffect(() => {
    try {
      localStorage.setItem('hara_onboarding_selected_batch_id', selectedBatchId);
    } catch {}
  }, [selectedBatchId]);

  // Integrasi Batch Kru Dinamis: Mengambil peserta langsung dari Batch yang dipilih atau seluruh batch
  const candidateKrus = useMemo(() => {
    const listMap = new Map<string, Kru>();

    if (selectedBatchId === 'ALL') {
      // 1. Gather from all batches
      batches.forEach(b => {
        if (Array.isArray(b.peserta)) {
          b.peserta.forEach(p => {
            if (p && p.nama_kru && !p.nama_kru.toLowerCase().includes('ridha')) {
              const kId = p.kru_id || `batch-p-${p.nama_kru}`;
              if (!listMap.has(kId)) {
                listMap.set(kId, {
                  id: kId,
                  nama_kru: p.nama_kru,
                  divisi: p.divisi || 'Kitchen',
                  kode_outlet: p.kode_outlet || 'Kantor Lempongsari',
                  jabatan: p.jabatan || 'Kru (Onboarding TC)',
                  tanggal_masuk: p.tanggal_masuk || '2026-10-30',
                  status_aktif: 'Aktif',
                  created_at: new Date().toISOString(),
                });
              }
            }
          });
        }
      });
      // 2. Add remaining from kruList
      kruList.forEach(k => {
        if (k && k.nama_kru && !k.nama_kru.toLowerCase().includes('ridha')) {
          if (!listMap.has(k.id) && !Array.from(listMap.values()).some(existing => existing.nama_kru.toLowerCase().trim() === k.nama_kru.toLowerCase().trim())) {
            listMap.set(k.id, k);
          }
        }
      });
      return Array.from(listMap.values());
    }

    const currentBatch = batches.find(b => b.id === selectedBatchId);
    if (currentBatch && Array.isArray(currentBatch.peserta) && currentBatch.peserta.length > 0) {
      return currentBatch.peserta
        .filter(p => p && p.nama_kru && !p.nama_kru.toLowerCase().includes('ridha'))
        .map(p => ({
          id: p.kru_id || `batch-p-${p.nama_kru}`,
          nama_kru: p.nama_kru,
          divisi: p.divisi || 'Kitchen',
          kode_outlet: p.kode_outlet || 'Kantor Lempongsari',
          jabatan: p.jabatan || 'Kru (Onboarding TC)',
          tanggal_masuk: p.tanggal_masuk || '2026-10-30',
          status_aktif: 'Aktif' as const,
          created_at: new Date().toISOString(),
        }));
    }

    return kruList.filter(k => k && k.nama_kru && !k.nama_kru.toLowerCase().includes('ridha'));
  }, [batches, selectedBatchId, kruList]);

  // 13 Peserta Monitoring Matrix (Page 5 PDF) & Rubrik 7 Kriteria (Page 6 PDF)
  const [pesertaMatrix, setPesertaMatrix] = useState<TrainingParticipantItem[]>(() => {
    const raw = localStorage.getItem('hara_pd_peserta_matrix_tc');
    if (raw !== null) {
      try {
        return JSON.parse(raw);
      } catch {
        return [];
      }
    }
    db.setTable('peserta_matrix_tc', DAFTAR_PESERTA_ONBOARDING_TC);
    return DAFTAR_PESERTA_ONBOARDING_TC;
  });
  const [editingPeserta7Kriteria, setEditingPeserta7Kriteria] = useState<TrainingParticipantItem | null>(null);
  const [activeRubrikTab, setActiveRubrikTab] = useState<number>(1);
  const [form7Kriteria, setForm7Kriteria] = useState({
    ketepatan: 85,
    langkahSop: 85,
    kecepatan: 85,
    knowledge: 85,
    kerjaSama: 85,
    kebersihan: 85,
    keaktifan: 85,
  });

  // Penilai Globals
  const [namaPenilai, setNamaPenilai] = useState<string>(DAFTAR_PENILAI_DEFAULT[0]);
  const [customPenilai, setCustomPenilai] = useState<string>('');
  const [isCustomPenilai, setIsCustomPenilai] = useState<boolean>(false);
  const [tanggalUji, setTanggalUji] = useState<string>(new Date().toISOString().split('T')[0]);

  const hydrateTimersInSessions = (list: AssessmentSessionTab[], nowMs: number = Date.now()): { next: AssessmentSessionTab[]; changed: boolean } => {
    let anyChanged = false;
    const next = list.map((s) => {
      let sessChanged = false;
      const updatedProdStates: Record<string, ProductPracticeState> = { ...(s.productStates || {}) };

      for (const [prodKey, prodStateRaw] of Object.entries(updatedProdStates)) {
        const prodState = prodStateRaw as ProductPracticeState;
        if (prodState?.isTimerRunning) {
          const ticked = tickTimerFields(prodState, nowMs);
          if (ticked.changed) {
            updatedProdStates[prodKey] = ticked.next;
            sessChanged = true;
          }
        }
      }

      const currProdKey = s.productNama;
      if (s.isTimerRunning) {
        const tickedSession = tickTimerFields(s, nowMs);
        const currSnapshot = updatedProdStates[currProdKey];
        const nextSec = tickedSession.next.timerSeconds;
        if (
          tickedSession.changed ||
          !currSnapshot ||
          !currSnapshot.isTimerRunning ||
          currSnapshot.timerSeconds !== nextSec ||
          currSnapshot.timerStartedAt !== tickedSession.next.timerStartedAt
        ) {
          updatedProdStates[currProdKey] = {
            ...(currSnapshot || {
              stepChecklist: s.stepChecklist,
              knowledgeAnswers: s.knowledgeAnswers,
              skorKnowledge: s.skorKnowledge,
              suhuMinyakProbe: s.suhuMinyakProbe,
              gramaturAktual: s.gramaturAktual,
              catatanTrainer: s.catatanTrainer,
            }),
            timerSeconds: nextSec,
            timerBaseSeconds: tickedSession.next.timerBaseSeconds,
            timerStartedAt: tickedSession.next.timerStartedAt,
            isTimerRunning: true,
          };
          anyChanged = true;
          return {
            ...tickedSession.next,
            productStates: updatedProdStates,
          };
        }
      } else if (updatedProdStates[currProdKey]?.isTimerRunning) {
        const currProd = updatedProdStates[currProdKey];
        anyChanged = true;
        return {
          ...s,
          timerSeconds: currProd.timerSeconds,
          timerBaseSeconds: currProd.timerBaseSeconds,
          timerStartedAt: currProd.timerStartedAt,
          isTimerRunning: true,
          productStates: updatedProdStates,
        };
      }

      if (sessChanged) {
        anyChanged = true;
        return {
          ...s,
          productStates: updatedProdStates,
        };
      }

      return s;
    });

    return { next, changed: anyChanged };
  };

  // Concurrent Multi-Candidate Sessions (Individual Product) - With Resilient Auto-Save Protection
  const [sessions, setSessions] = useState<AssessmentSessionTab[]>(() => {
    try {
      const saved = localStorage.getItem('hara_active_assessment_sessions');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return hydrateTimersInSessions(parsed, Date.now()).next;
        }
      }
    } catch {
      // ignore parse error and fallback
    }
    const k = db.getTable<Kru>('kru').filter(x => x.status_aktif === 'Aktif');
    const firstKru = k[0] || { id: 'init-1', nama_kru: 'Iqbal Muzzaki', kode_outlet: 'Kantor Lempongsari', divisi: 'Kitchen' };
    const prodDef = HARA_ONBOARDING_PRODUCTS_MASTER[0];
    return [{
      id: `session-init-1`,
      kruId: firstKru.id,
      namaKru: firstKru.nama_kru,
      isManualName: false,
      manualNameInput: '',
      outletCode: 'Kantor Lempongsari',
      day: prodDef.day,
      batch: prodDef.batch,
      station: prodDef.station,
      productNama: prodDef.nama,
      timerSeconds: 0,
      timerBaseSeconds: 0,
      timerStartedAt: null,
      isTimerRunning: false,
      suhuMinyakProbe: 0,
      gramaturAktual: prodDef.targetGramatur || 0,
      stepChecklist: prodDef.langkahSOP.map(s => ({ nomor: s.nomor, langkah: s.teks, tercapai: true, isKritis: s.isKritis })),
      knowledgeAnswers: { 0: true, 1: true, 2: true, 3: true, 4: true },
      skorKnowledge: 100,
      catatanTrainer: '',
      catatanKebersihan: '',
      catatanKerjasama: '',
      productNotes: {},
      isSaved: false,
    }];
  });

  const [activeTabId, setActiveTabId] = useState<string>(() => {
    try {
      const savedTab = localStorage.getItem('hara_active_assessment_tab_id');
      if (savedTab) return savedTab;
    } catch {
      // ignore
    }
    return `session-init-1`;
  });

  // Auto-Save Active Assessment Draft to localStorage so page refresh or tab switch NEVER loses data
  useEffect(() => {
    try {
      localStorage.setItem('hara_active_assessment_sessions', JSON.stringify(sessions));
    } catch (e) {
      console.warn('Auto-save assessment sessions failed', e);
    }
  }, [sessions]);

  useEffect(() => {
    try {
      localStorage.setItem('hara_active_assessment_tab_id', activeTabId);
    } catch (e) {
      console.warn('Auto-save activeTabId failed', e);
    }
  }, [activeTabId]);

  // =========================================================================
  // STATE KHUSUS SUB-TAB: PENILAIAN TIM STASIUN (STATION KERJA 1 & 2)
  // =========================================================================
  const [timList, setTimList] = useState<PenilaianTimStasiun[]>(() => db.getPenilaianTimStasiun());
  const [selectedTimStation, setSelectedTimStation] = useState<'Station 1' | 'Station 2' | 'Station Kerja 1' | 'Station Kerja 2'>('Station 1');
  const [selectedTimKruIds, setSelectedTimKruIds] = useState<string[]>([]);
  const [timScoreRitme, setTimScoreRitme] = useState<number>(85);
  const [timScoreKomunikasi, setTimScoreKomunikasi] = useState<number>(85);
  const [timScoreKebersihan, setTimScoreKebersihan] = useState<number>(90);
  const [timScoreSOP, setTimScoreSOP] = useState<number>(85);
  const [timScoreHandover, setTimScoreHandover] = useState<number>(90);
  const [timCeklis, setTimCeklis] = useState({
    ritme_tanpa_bottleneck: true,
    komunikasi_vokal_lancar: true,
    meja_alat_bersih_5s: true,
    alat_kembali_ke_tempat: true,
    zero_kontaminasi_silang: true,
    handover_produk_mulus: true,
    disiplin_fifo_holding: true,
  });
  const [timCatatan, setTimCatatan] = useState<string>('');

  // Searchable Product Picker Modal State
  const [isProductPickerOpen, setIsProductPickerOpen] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [pickerDayFilter, setPickerDayFilter] = useState<'ALL' | 'Day 1' | 'Day 2'>('ALL');
  const [pickerStationFilter, setPickerStationFilter] = useState<string>('ALL');
  const [pickerTypeFilter, setPickerTypeFilter] = useState<'ALL' | 'satuan' | 'gabungan'>('ALL');

  // Custom Produk Gabungan Builder State (di dalam Pilih & Atur Menu SOP)
  const [isGabunganBuilderOpen, setIsGabunganBuilderOpen] = useState(false);
  const [gabunganSelectedIds, setGabunganSelectedIds] = useState<string[]>([]);
  const [gabunganCustomName, setGabunganCustomName] = useState('');
  const [gabunganStation, setGabunganStation] = useState<'Station 1' | 'Station 2'>('Station 1');
  const [gabunganDay, setGabunganDay] = useState<'Day 1' | 'Day 2'>('Day 1');
  const [gabunganTargetMenit, setGabunganTargetMenit] = useState<number>(15);

  // Catatan Trainer (Kebersihan & Kerjasama - Non-Skor) Standalone Form State
  const [noteKebersihanInput, setNoteKebersihanInput] = useState('');
  const [noteKerjasamaInput, setNoteKerjasamaInput] = useState('');
  const [noteTargetMode, setNoteTargetMode] = useState<'individu' | 'tim'>('individu');

  // Upgraded Safe Participant Switcher & Searchable Participant Picker States
  const [isCrewPickerOpen, setIsCrewPickerOpen] = useState(false);
  const [crewPickerMode, setCrewPickerMode] = useState<'replace' | 'new_tab'>('replace');
  const [crewPickerSearch, setCrewPickerSearch] = useState('');
  const [crewPickerFilter, setCrewPickerFilter] = useState<'ALL' | 'UNASSESSED' | 'UNOPENED'>('ALL');
  const [isSessionSwitcherOpen, setIsSessionSwitcherOpen] = useState(false);
  const [sessionSwitcherSearch, setSessionSwitcherSearch] = useState('');
  const [batchCrewSearch, setBatchCrewSearch] = useState('');
  const [batchCrewFilter, setBatchCrewFilter] = useState<'ALL' | 'UNOPENED' | 'UNASSESSED'>('ALL');

  // Google Sheet Link & Sync Modal State
  const [isSheetLinkModalOpen, setIsSheetLinkModalOpen] = useState(false);
  const [sheetDocUrlInput, setSheetDocUrlInput] = useState(() => getSavedGoogleSheetDocUrl());
  const [sheetWebhookUrlInput, setSheetWebhookUrlInput] = useState(() => getGoogleSheetWebhookUrl());
  const [sheetModalTesting, setSheetModalTesting] = useState(false);
  const [sheetModalTestResult, setSheetModalTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [sheetModalCopiedScript, setSheetModalCopiedScript] = useState(false);

  // Custom SOP Products CRUD State
  const [customProducts, setCustomProducts] = useState<OnboardingProductItem[]>(() => {
    return db.getTable<OnboardingProductItem>('bank_sop_products') || [];
  });
  const [isManageProductsOpen, setIsManageProductsOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<OnboardingProductItem | null>(null);
  const [newProdName, setNewProdName] = useState('');
  const [newProdKode, setNewProdKode] = useState('');
  const [newProdDay, setNewProdDay] = useState<'Day 1' | 'Day 2'>('Day 1');
  const [newProdStation, setNewProdStation] = useState<'Station 1' | 'Station 2'>('Station 1');
  const [newProdDivisi, setNewProdDivisi] = useState<Division>('Kitchen');
  const [newProdStdDetik, setNewProdStdDetik] = useState(300);
  const [newProdDeskripsi, setNewProdDeskripsi] = useState('');

  // Batch Management Modal State
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Partial<OnboardingBatch> | null>(null);
  const [batchFormMode, setBatchFormMode] = useState<'create' | 'edit'>('create');
  const [manualNamaInput, setManualNamaInput] = useState('');
  const [manualOutletInput, setManualOutletInput] = useState('HC-GTG01');
  const [manualDivisiInput, setManualDivisiInput] = useState<Division>('Kitchen');
  const [manualTipeInput, setManualTipeInput] = useState<'Karyawan Baru (1-45 Hari)' | 'Retraining Karyawan Lama'>('Karyawan Baru (1-45 Hari)');
  const [isAddingManualParticipant, setIsAddingManualParticipant] = useState(false);

  // SOP Target Waktu Editor Modal State
  const [isSOPTargetModalOpen, setIsSOPTargetModalOpen] = useState(false);
  const [sopEditTargetProd, setSopEditTargetProd] = useState<OnboardingProductItem | null>(null);
  const [sopEditStdDetik, setSopEditStdDetik] = useState(1020);
  const [sopEditPersiapanDetik, setSopEditPersiapanDetik] = useState(180);
  const [sopEditMasakDetik, setSopEditMasakDetik] = useState(720);
  const [sopEditFinishingDetik, setSopEditFinishingDetik] = useState(120);

  const allAvailableProducts = useMemo(() => {
    const customMap: Record<string, OnboardingProductItem> = {};
    customProducts.forEach(cp => {
      customMap[cp.id] = cp;
    });
    return HARA_ONBOARDING_PRODUCTS_MASTER.map(mp => {
      const custom = customMap[mp.id];
      if (custom) {
        return { ...mp, ...custom };
      }
      return mp;
    }).concat(customProducts.filter(cp => !HARA_ONBOARDING_PRODUCTS_MASTER.some(mp => mp.id === cp.id)));
  }, [customProducts]);

  // Certificate and Report Modals
  const [certificateData, setCertificateData] = useState<{
    kruNama: string;
    kodeOutlet: string;
    batchName: string;
    skorAkhir: number;
    statusKelulusan: string;
    trainerNama: string;
  } | null>(null);

  const [crewReportModalKru, setCrewReportModalKru] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [batchCrewModalOpen, setBatchCrewModalOpen] = useState(false);
  const [selectedBatchCrewIds, setSelectedBatchCrewIds] = useState<string[]>([]);

  // =========================================================================
  // STATE KHUSUS SUB-TAB: PENILAIAN KEBERSIHAN, KEAKTIFAN & SIKAP KRU (INDIVIDU)
  // =========================================================================
  const [sikapList, setSikapList] = useState<PenilaianSikapKebersihanKru[]>(() => db.getPenilaianSikapKebersihanKru());
  const [sikapFilterKru, setSikapFilterKru] = useState<string>('ALL');
  const [selectedSikapKruId, setSelectedSikapKruId] = useState<string>('');
  const [formSikapStation, setFormSikapStation] = useState<string>('Station Kerja 1');
  const [isManageQueueOpen, setIsManageQueueOpen] = useState(false);

  // Checklist 4 Dimensi Evaluasi Sikap & Kebersihan Individu (Sesuai SOP HARA: Tanpa Sarung Tangan & Tanpa K3)
  const [formGrooming, setFormGrooming] = useState({
    apron_bersih: true,       // 9 poin
    hairnet_topi_rapi: true,  // 8 poin
    kuku_pendek_bersih: true, // 8 poin
  });

  const [formSanitasi, setFormSanitasi] = useState({
    clean_as_you_go: true,     // 7 poin
    lantai_kering: true,       // 6 poin
    buang_remahan_sampah: true,// 6 poin
    cegah_kontaminasi: true,   // 6 poin
  });

  const [formKeaktifan, setFormKeaktifan] = useState({
    proaktif_bertanya: true,   // 7 poin
    tanggap_rush: true,        // 6 poin
    inisiatif_prep: true,      // 6 poin
    sigap_rotasi: true,        // 6 poin
  });

  const [formKerapianAlat, setFormKerapianAlat] = useState({
    penempatan_tong: true,     // 9 poin
    tata_skimmer_baskom: true, // 8 poin
    botol_saus_bersih: true,   // 8 poin
  });

  const [formCatatanSikap, setFormCatatanSikap] = useState<string>('');

  // Riwayat Penilaian & Filter (sinkron otomatis dengan pilihan Batch utama di atas halaman)
  const [historyList, setHistoryList] = useState<PenilaianPraktikOnboardingProduk[]>(() => db.getPenilaianPraktikProduk());
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyBatchFilter, setHistoryBatchFilter] = useState<string>(() => selectedBatchId || 'ALL');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('ALL');
  const [isSyncingAllSheets, setIsSyncingAllSheets] = useState(false);
  const [outletSearchQuery, setOutletSearchQuery] = useState('');
  const [outletFilterStatus, setOutletFilterStatus] = useState<'ALL' | 'OK' | 'NEED_SUPERVISION'>('ALL');

  // Sinkronisasi otomatis filter batch Rekapitulasi saat pilihan Batch utama berubah
  useEffect(() => {
    setHistoryBatchFilter(selectedBatchId);
  }, [selectedBatchId]);

  // Universal In-App Confirmation Modal State
  const [confirmModalConfig, setConfirmModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    detailText?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Helper to find exact or fuzzy product definition
  const findProductDefinition = (query?: string): OnboardingProductItem => {
    if (!query || typeof query !== 'string') return allAvailableProducts[0];
    const q = query.trim().toLowerCase();

    // 1. Exact match by nama
    const exactNama = allAvailableProducts.find(p => p.nama.toLowerCase().trim() === q);
    if (exactNama) return exactNama;

    // 2. Exact match by kode
    const exactKode = allAvailableProducts.find(p => p.kode.toLowerCase().trim() === q);
    if (exactKode) return exactKode;

    // 3. Normalized string (strip brackets, punctuation, multiple spaces)
    const cleanQ = q.replace(/[\(\)\-\:\,\.]/g, ' ').replace(/\s+/g, ' ').trim();
    const cleanMatch = allAvailableProducts.find(p => {
      const cleanP = p.nama.toLowerCase().replace(/[\(\)\-\:\,\.]/g, ' ').replace(/\s+/g, ' ').trim();
      return cleanP === cleanQ;
    });
    if (cleanMatch) return cleanMatch;

    // 4. Aliases and common shortcuts in HARA Training Center
    if (cleanQ.includes('teh') && (cleanQ.includes('10') || cleanQ.includes('10l'))) {
      const match = allAvailableProducts.find(p => p.nama === 'Teh (10lt)');
      if (match) return match;
    }
    if (cleanQ.includes('teh') && (cleanQ.includes('8') || cleanQ.includes('8l'))) {
      const match = allAvailableProducts.find(p => p.nama === 'Teh (8lt)');
      if (match) return match;
    }
    if (cleanQ.includes('sambal bawang') || cleanQ === 'sambal') {
      const match = allAvailableProducts.find(p => p.nama === 'Sambal (1 Variant)');
      if (match) return match;
    }
    if (cleanQ === 'keju parut') {
      const match = allAvailableProducts.find(p => p.nama === 'Geprek Keju Parut');
      if (match) return match;
    }
    if (cleanQ === 'mentai') {
      const match = allAvailableProducts.find(p => p.nama === 'Krispi Mentai');
      if (match) return match;
    }
    if (cleanQ === 'ayoli') {
      const match = allAvailableProducts.find(p => p.nama === 'Geprek Ayoli');
      if (match) return match;
    }
    if (cleanQ.includes('ayam utuh')) {
      const match = allAvailableProducts.find(p => p.nama === 'Goreng Ayam Utuh');
      if (match) return match;
    }
    if (cleanQ === 'menggoreng ayam') {
      const match = allAvailableProducts.find(p => p.nama === 'Menggoreng Ayam') || allAvailableProducts.find(p => p.nama === 'Goreng Ayam');
      if (match) return match;
    }
    if (cleanQ === 'goreng ayam') {
      const match = allAvailableProducts.find(p => p.nama === 'Goreng Ayam');
      if (match) return match;
    }
    if (cleanQ.includes('indomie')) {
      const match = allAvailableProducts.find(p => p.nama === 'Indomie Geprek');
      if (match) return match;
    }
    if (cleanQ.includes('krisbar') && !cleanQ.includes('ori')) {
      const match = allAvailableProducts.find(p => p.nama === 'Krisbar Geprek');
      if (match) return match;
    }

    // 5. Partial / Substring match
    const partialMatch = allAvailableProducts.find(p => {
      const pLower = p.nama.toLowerCase();
      return pLower.includes(q) || q.includes(pLower);
    });
    if (partialMatch) return partialMatch;

    return allAvailableProducts[0];
  };

  // Helper to reliably construct steps directly from product definition SOP
  const resolveStepsForProduct = (
    targetProduct: OnboardingProductItem,
    savedChecklist?: { nomor: number; langkah?: string; tercapai: boolean; isKritis?: boolean }[]
  ) => {
    const savedStatusMap = new Map<number, boolean>();
    if (Array.isArray(savedChecklist) && savedChecklist.length === targetProduct.langkahSOP.length) {
      savedChecklist.forEach(s => {
        savedStatusMap.set(s.nomor, s.tercapai);
      });
    }

    return targetProduct.langkahSOP.map(s => ({
      nomor: s.nomor,
      langkah: s.teks,
      tercapai: savedStatusMap.has(s.nomor) ? savedStatusMap.get(s.nomor)! : true,
      isKritis: s.isKritis
    }));
  };

  // Helper to initialize steps for a product
  const getInitialStepsForProduct = (productName: string) => {
    const pDef = findProductDefinition(productName);
    return resolveStepsForProduct(pDef);
  };

  // Helper to format duration in decimal minutes (e.g., 12.5 mnt)
  const formatDecimalMinutes = (seconds: number): string => {
    if (!seconds || isNaN(seconds)) return '0.0 mnt';
    const mins = (seconds / 60).toFixed(1);
    return `${mins} mnt`;
  };

  // Helper to resolve full official outlet name instead of code
  const getFullOutletName = (kodeOrName?: string): string => {
    if (!kodeOrName) return 'Hara Chicken Pusat';
    const matched = outlets.find(o => o.kode_outlet === kodeOrName || o.nama_outlet === kodeOrName);
    return matched ? matched.nama_outlet : kodeOrName;
  };

  // Helper to create a new session
  const createNewSession = (initialKru?: Kru, defaultProduct?: string, defaultQueue?: string[]): AssessmentSessionTab => {
    const prodName = defaultProduct || allAvailableProducts[0]?.nama || 'Nasi 4 Cup';
    const prodDef = allAvailableProducts.find(p => p.nama === prodName) || allAvailableProducts[0];
    const newId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;

    const defaultFirstCandidate = candidateKrus[0] || kruList[0];
    const candidateId = initialKru?.id || defaultFirstCandidate?.id || 'kru-ob-3001';
    const candidateName = initialKru?.nama_kru || defaultFirstCandidate?.nama_kru || 'Haudy Rizky';
    const queue = defaultQueue && defaultQueue.length > 0 ? defaultQueue : [prodDef.nama];

    return {
      id: newId,
      kruId: candidateId,
      namaKru: candidateName,
      isManualName: false,
      manualNameInput: '',
      outletCode: 'Kantor Lempongsari',
      day: prodDef.day,
      batch: prodDef.batch,
      station: prodDef.station,
      productNama: prodDef.nama,
      productQueue: queue,
      currentProductIndex: 0,
      completedProducts: [],
      timerSeconds: 0,
      timerBaseSeconds: 0,
      timerStartedAt: null,
      isTimerRunning: false,
      suhuMinyakProbe: 0,
      gramaturAktual: prodDef.targetGramatur || 0,
      stepChecklist: getInitialStepsForProduct(prodDef.nama),
      knowledgeAnswers: { 0: true, 1: true, 2: true, 3: true, 4: true },
      skorKnowledge: 100,
      catatanTrainer: '',
      catatanKebersihan: '',
      catatanKerjasama: '',
      productNotes: {},
      productStates: {},
      isSaved: false,
    };
  };

  // Database Load
  const refreshData = () => {
    const k = db.getTable<Kru>('kru').filter(k => k.status_aktif === 'Aktif');
    const o = db.getTable<Outlet>('outlets');
    const b = db.getOnboardingBatches();

    setKruList(k);
    setOutlets(o);
    setBatches(b);
    setSikapList(db.getPenilaianSikapKebersihanKru());
    setHistoryList(db.getPenilaianPraktikProduk());
    setTimList(db.getPenilaianTimStasiun());
    const rawMatrix = localStorage.getItem('hara_pd_peserta_matrix_tc');
    if (rawMatrix !== null) {
      try {
        setPesertaMatrix(JSON.parse(rawMatrix));
      } catch {}
    }

    // Resilient local draft check: NEVER overwrite active working sessions with initial defaults!
    setSessions(prev => {
      const defaultFirst = candidateKrus[0] || k[0] || { id: 'kru-ob-3001', nama_kru: 'Haudy Rizky', kode_outlet: 'Kantor Lempongsari', divisi: 'Kitchen' };
      if (prev && prev.length > 0) {
        return prev.map(s => {
          if (!s.namaKru || s.namaKru.toLowerCase().includes('ridha') || s.namaKru === 'Iqbal Muzzaki') {
            return {
              ...s,
              kruId: defaultFirst.id,
              namaKru: defaultFirst.nama_kru,
            };
          }
          return s;
        });
      }
      try {
        const saved = localStorage.getItem('hara_active_assessment_sessions');
        if (saved) {
          const parsed: AssessmentSessionTab[] = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const hydrated = hydrateTimersInSessions(parsed, Date.now()).next;
            return hydrated.map(s => {
              if (!s.namaKru || s.namaKru.toLowerCase().includes('ridha') || s.namaKru === 'Iqbal Muzzaki') {
                return {
                  ...s,
                  kruId: defaultFirst.id,
                  namaKru: defaultFirst.nama_kru,
                };
              }
              return s;
            });
          }
        }
      } catch {}
      const init = createNewSession(defaultFirst as Kru);
      setActiveTabId(init.id);
      return [init];
    });
  };

  useEffect(() => {
    refreshData();
    const unsub = db.subscribe('*', () => {
      refreshData();
    });
    return () => unsub();
  }, [selectedOutletCode]);

  // Active Session Object
  const activeSession = useMemo(() => {
    const found = sessions.find(s => s.id === activeTabId) || sessions[0];
    if (found) return found;
    const defaultKru = kruList[0];
    if (defaultKru) {
      return createNewSession(defaultKru);
    }
    return null;
  }, [sessions, activeTabId, kruList]);

  // Current Product Definition (Always resolves accurately via fuzzy/exact match)
  const currentProductDef = useMemo(() => {
    if (!activeSession) return allAvailableProducts[0];
    return findProductDefinition(activeSession.productNama);
  }, [activeSession?.productNama, allAvailableProducts]);

  // Synchronized Active Step Checklist: Always guarantees the steps strictly match currentProductDef
  const activeChecklist = useMemo(() => {
    if (!activeSession || !currentProductDef) return [];
    const currentSteps = activeSession.stepChecklist;
    const expectedSteps = currentProductDef.langkahSOP;

    // Check if the current steps in state accurately belong to currentProductDef (strictly verify every step)
    const isMatched = Array.isArray(currentSteps) &&
      currentSteps.length === expectedSteps.length &&
      expectedSteps.every((s, idx) => currentSteps[idx]?.langkah === s.teks);

    if (isMatched) {
      return currentSteps;
    }

    // If out of sync, immediately resolve using target product definition
    const targetState = activeSession.productStates?.[currentProductDef.nama];
    return resolveStepsForProduct(currentProductDef, targetState?.stepChecklist);
  }, [activeSession?.stepChecklist, activeSession?.productStates, currentProductDef]);

  // Auto-heal / synchronize checklist if stepChecklist got out of sync with currentProductDef
  useEffect(() => {
    if (!activeSession || !currentProductDef) return;
    const currentSteps = activeSession.stepChecklist;
    const expectedSteps = currentProductDef.langkahSOP;

    const isOutOfSync = !Array.isArray(currentSteps) ||
      currentSteps.length !== expectedSteps.length ||
      !expectedSteps.every((s, idx) => currentSteps[idx]?.langkah === s.teks);

    if (isOutOfSync) {
      const targetState = activeSession.productStates?.[currentProductDef.nama];
      const reconciled = resolveStepsForProduct(currentProductDef, targetState?.stepChecklist);
      updateActiveSession({
        stepChecklist: reconciled,
        productNama: currentProductDef.nama,
        day: currentProductDef.day,
        batch: currentProductDef.batch,
        station: currentProductDef.station,
      });
    }
  }, [activeSession?.id, activeSession?.productNama, currentProductDef]);

  const persistSessionsNow = (nextSessions: AssessmentSessionTab[]) => {
    try {
      localStorage.setItem('hara_active_assessment_sessions', JSON.stringify(nextSessions));
    } catch {
      // ignore storage quota errors
    }
  };

  // Auto-Update Active Session Helper (disertai flush sinkron agar timerStartedAt aman sebelum layar mati/tab ditutup)
  const updateActiveSession = (patch: Partial<AssessmentSessionTab>) => {
    setSessions(prev => {
      const next = prev.map(s => {
        if (s.id === (activeSession?.id || activeTabId)) {
          return { ...s, ...patch };
        }
        return s;
      });
      persistSessionsNow(next);
      return next;
    });
  };

  // Background Multi-Session Timestamp Stopwatch Engine
  // Menggunakan wall-clock epoch timestamp sehingga tetap berjalan akurat walaupun layar HP mati, pindah aplikasi, atau tab browser ditutup lalu dibuka ulang.
  useEffect(() => {
    const syncRunningTimersFromClock = () => {
      const nowMs = Date.now();
      setSessions(prev => {
        const hasRunning = prev.some(
          s => s.isTimerRunning || Object.values(s.productStates || {}).some((ps: any) => ps?.isTimerRunning)
        );
        if (!hasRunning) return prev;

        const { next, changed } = hydrateTimersInSessions(prev, nowMs);
        return changed ? next : prev;
      });
    };

    syncRunningTimersFromClock();
    const interval = setInterval(syncRunningTimersFromClock, 500);

    const handleResumeSync = () => {
      if (document.visibilityState === 'visible' || document.visibilityState === undefined) {
        syncRunningTimersFromClock();
      }
    };

    const handlePageHidePersist = () => {
      setSessions(prev => {
        const { next } = hydrateTimersInSessions(prev, Date.now());
        persistSessionsNow(next);
        return prev;
      });
    };

    document.addEventListener('visibilitychange', handleResumeSync);
    window.addEventListener('focus', handleResumeSync);
    window.addEventListener('pageshow', handleResumeSync);
    window.addEventListener('pagehide', handlePageHidePersist);
    window.addEventListener('beforeunload', handlePageHidePersist);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleResumeSync);
      window.removeEventListener('focus', handleResumeSync);
      window.removeEventListener('pageshow', handleResumeSync);
      window.removeEventListener('pagehide', handlePageHidePersist);
      window.removeEventListener('beforeunload', handlePageHidePersist);
    };
  }, []); // Mounts once: timestamp calculation never drifts or stops

  // Switch product safely with INDEPENDENT timestamp stopwatch timer per product
  const switchSessionProduct = (targetProdName: string, targetIdx?: number, explicitQueue?: string[]) => {
    if (!activeSession) return;
    const nowMs = Date.now();
    const currentProd = activeSession.productNama;
    const targetProd = findProductDefinition(targetProdName);
    if (!targetProd) return;

    const wasTimerRunning = !!activeSession.isTimerRunning;
    const currentElapsed = resolveLiveElapsedSeconds(activeSession, nowMs);

    // 1. Snapshot current active product state with its individual timestamp timer fields
    const currentSnapshot: ProductPracticeState = {
      timerSeconds: currentElapsed,
      timerBaseSeconds: wasTimerRunning
        ? (typeof activeSession.timerBaseSeconds === 'number' ? activeSession.timerBaseSeconds : currentElapsed)
        : currentElapsed,
      timerStartedAt: wasTimerRunning ? (activeSession.timerStartedAt || nowMs) : null,
      isTimerRunning: wasTimerRunning,
      stepChecklist: activeChecklist,
      knowledgeAnswers: activeSession.knowledgeAnswers,
      skorKnowledge: activeSession.skorKnowledge,
      suhuMinyakProbe: 0,
      gramaturAktual: activeSession.gramaturAktual,
      catatanTrainer: activeSession.catatanTrainer,
      catatanKebersihan: activeSession.catatanKebersihan || '',
      catatanKerjasama: activeSession.catatanKerjasama || '',
    };

    const updatedProductStates: Record<string, ProductPracticeState> = {
      ...(activeSession.productStates || {}),
      [currentProd]: currentSnapshot,
    };

    // 2. Retrieve target product state if previously worked on, or initialize fresh
    const targetState = updatedProductStates[targetProd.nama];

    const existingQueue = explicitQueue || (activeSession.productQueue && activeSession.productQueue.length > 0
      ? [...activeSession.productQueue]
      : [activeSession.productNama]);

    let updatedQueue = existingQueue;
    let newIndex = targetIdx !== undefined ? targetIdx : existingQueue.indexOf(targetProd.nama);
    if (newIndex === -1) {
      updatedQueue = [...existingQueue, targetProd.nama];
      newIndex = updatedQueue.length - 1;
    }

    const nextSteps = resolveStepsForProduct(targetProd, targetState?.stepChecklist);

    const nextTimerSeconds = targetState ? resolveLiveElapsedSeconds(targetState, nowMs) : 0;
    const nextIsTimerRunning = targetState ? !!targetState.isTimerRunning : false;
    const nextTimerBaseSeconds = targetState
      ? (typeof targetState.timerBaseSeconds === 'number' ? targetState.timerBaseSeconds : nextTimerSeconds)
      : 0;
    const nextTimerStartedAt = nextIsTimerRunning ? (targetState?.timerStartedAt || nowMs) : null;

    updateActiveSession({
      productQueue: updatedQueue,
      currentProductIndex: newIndex,
      productNama: targetProd.nama,
      day: targetProd.day,
      batch: targetProd.batch,
      station: targetProd.station === 'Station 2' ? 'Station 2' : 'Station 1',
      timerSeconds: nextTimerSeconds,
      timerBaseSeconds: nextTimerBaseSeconds,
      timerStartedAt: nextTimerStartedAt,
      isTimerRunning: nextIsTimerRunning,
      stepChecklist: nextSteps,
      knowledgeAnswers: targetState ? targetState.knowledgeAnswers : { 0: true, 1: true, 2: true, 3: true, 4: true },
      skorKnowledge: targetState ? targetState.skorKnowledge : 100,
      suhuMinyakProbe: 0,
      gramaturAktual: targetState ? targetState.gramaturAktual : (targetProd.targetGramatur || 0),
      catatanTrainer: targetState ? (targetState.catatanTrainer || '') : (activeSession.productNotes?.[targetProd.nama] || ''),
      catatanKebersihan: targetState ? (targetState.catatanKebersihan || '') : '',
      catatanKerjasama: targetState ? (targetState.catatanKerjasama || '') : '',
      productStates: updatedProductStates,
      isSaved: false,
    });

    showToast(`Beralih ke: ${targetProd.nama} ${nextIsTimerRunning ? '(Timer berjalan)' : ''}`);
  };

  // Eksekusi penghapusan menu dari antrean produk secara aman & sinkron
  const executeRemoveProductFromQueue = (idxToRemove: number) => {
    if (!activeSession) return;
    const currentQueue = activeSession.productQueue && activeSession.productQueue.length > 0
      ? [...activeSession.productQueue]
      : [activeSession.productNama];

    if (currentQueue.length <= 1) {
      showToast('Minimal harus ada 1 menu SOP dalam antrean praktik.');
      return;
    }

    if (idxToRemove < 0 || idxToRemove >= currentQueue.length) return;

    const removedProductName = currentQueue[idxToRemove];
    const newQueue = currentQueue.filter((_, qIdx) => qIdx !== idxToRemove);
    const currentActiveIdx = activeSession.currentProductIndex || 0;

    if (idxToRemove === currentActiveIdx || removedProductName === activeSession.productNama) {
      const nextIdx = Math.min(idxToRemove, newQueue.length - 1);
      const nextProdName = newQueue[nextIdx];
      switchSessionProduct(nextProdName, nextIdx, newQueue);
    } else {
      const newActiveIdx = newQueue.indexOf(activeSession.productNama);
      updateActiveSession({
        productQueue: newQueue,
        currentProductIndex: newActiveIdx >= 0 ? newActiveIdx : 0,
      });
    }

    showToast(`Menu "${removedProductName}" dihapus dari antrean.`);
  };

  // Hapus menu dari antrean dengan proteksi konfirmasi jika timer sudah berjalan
  const handleRemoveProductFromQueue = (idxToRemove: number, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!activeSession) return;

    const currentQueue = activeSession.productQueue && activeSession.productQueue.length > 0
      ? [...activeSession.productQueue]
      : [activeSession.productNama];

    if (currentQueue.length <= 1) {
      showToast('Minimal harus ada 1 menu SOP dalam antrean praktik.');
      return;
    }
    if (idxToRemove < 0 || idxToRemove >= currentQueue.length) return;

    const targetName = currentQueue[idxToRemove];
    const isCurrentProd = targetName === activeSession.productNama;
    const savedProdState = activeSession.productStates?.[targetName];
    const elapsedSecs = isCurrentProd
      ? activeSession.timerSeconds
      : (savedProdState?.timerSeconds || 0);
    const isRunning = isCurrentProd
      ? activeSession.isTimerRunning
      : Boolean(savedProdState?.isTimerRunning);

    if (elapsedSecs > 0 || isRunning) {
      setConfirmModalConfig({
        isOpen: true,
        title: `Hapus Menu "${targetName}" dari Antrean?`,
        message: `Menu ini sudah memiliki catatan waktu stopwatch (${formatTime(elapsedSecs)})${isRunning ? ' dan timer masih berjalan' : ''}. Menghapusnya akan mengeluarkan menu dari antrean aktif peserta.`,
        detailText: 'Data nilai yang sudah pernah disimpan ke riwayat tetap aman.',
        onConfirm: () => {
          executeRemoveProductFromQueue(idxToRemove);
          setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
        },
      });
      return;
    }

    executeRemoveProductFromQueue(idxToRemove);
  };

  // Ubah urutan antrean produk (Naik / Turun) secara aman
  const handleMoveProductInQueue = (idx: number, direction: -1 | 1) => {
    if (!activeSession) return;
    const currentQueue = activeSession.productQueue && activeSession.productQueue.length > 0
      ? [...activeSession.productQueue]
      : [activeSession.productNama];
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= currentQueue.length) return;

    const swapped = [...currentQueue];
    [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];
    const newActiveIdx = swapped.indexOf(activeSession.productNama);

    updateActiveSession({
      productQueue: swapped,
      currentProductIndex: newActiveIdx >= 0 ? newActiveIdx : 0,
    });
  };

  // Terapkan paket preset menu SOP dalam 1 klik (Day 1 / Day 2 / Station 1 / Station 2 / Gabungan)
  const handleApplyProductPreset = (presetKey: 'DAY1' | 'DAY2' | 'ST1' | 'ST2' | 'GABUNGAN') => {
    if (!activeSession) return;
    const matched = allAvailableProducts.filter((p) => {
      if (presetKey === 'DAY1') return p.day === 'Day 1' && (p.tipeProduk || 'satuan') === 'satuan';
      if (presetKey === 'DAY2') return p.day === 'Day 2' && (p.tipeProduk || 'satuan') === 'satuan';
      if (presetKey === 'ST1') return p.station === 'Station 1';
      if (presetKey === 'ST2') return p.station === 'Station 2';
      if (presetKey === 'GABUNGAN') return p.tipeProduk === 'gabungan';
      return false;
    });
    if (matched.length === 0) return;

    const currentQueue = activeSession.productQueue && activeSession.productQueue.length > 0
      ? [...activeSession.productQueue]
      : [activeSession.productNama];
    const toAdd = matched.map((m) => m.nama).filter((n) => !currentQueue.includes(n));
    if (toAdd.length === 0) {
      showToast('Semua menu dalam paket ini sudah ada di antrean.');
      return;
    }
    const mergedQueue = [...currentQueue, ...toAdd];
    updateActiveSession({ productQueue: mergedQueue });
    showToast(`${toAdd.length} menu SOP ditambahkan ke antrean (${mergedQueue.length} total).`);
  };

  // Buat Produk Gabungan Custom (menggabungkan 2+ produk satuan menjadi 1 paket uji terpadu)
  const handleCreateCustomGabunganProduct = () => {
    const selectedItems = allAvailableProducts.filter(
      (p) => gabunganSelectedIds.includes(p.id) && (p.tipeProduk || 'satuan') === 'satuan'
    );
    if (selectedItems.length < 2) {
      showToast('Pilih minimal 2 produk satuan untuk digabungkan.');
      return;
    }

    const defaultCombinedName = `Gabungan: ${selectedItems.map((i) => i.nama).join(' + ')}`;
    const finalName = gabunganCustomName.trim() || defaultCombinedName;
    const totalDetik = Math.max(60, Math.round((gabunganTargetMenit || 10) * 60));

    // Gabungkan langkah SOP & pertanyaan knowledge dari seluruh komponen produk
    const mergedSteps: { nomor: number; teks: string; isKritis?: boolean }[] = [];
    let stepCounter = 1;
    selectedItems.forEach((item) => {
      const topSteps = (item.langkahSOP || []).filter((s) => s.isKritis).slice(0, 2);
      const fallbackSteps = topSteps.length > 0 ? topSteps : (item.langkahSOP || []).slice(0, 2);
      fallbackSteps.forEach((st) => {
        mergedSteps.push({
          nomor: stepCounter++,
          teks: `[${item.nama}] ${st.teks}`,
          isKritis: Boolean(st.isKritis),
        });
      });
    });

    const mergedQuestions = selectedItems
      .flatMap((item) => (item.autoQuestions || []).slice(0, 1).map((q) => ({
        tanya: `[${item.nama}] ${q.tanya}`,
        kunci: q.kunci,
      })))
      .slice(0, 4);

    const mergedTitikKritis = selectedItems.flatMap((item) => (item.titikKritis || []).slice(0, 2));

    const newGabungan: OnboardingProductItem = {
      id: `gab-custom-${Date.now()}`,
      nama: finalName,
      kode: `HC-GAB-${gabunganStation === 'Station 1' ? 'S1' : 'S2'}-${String(customProducts.length + 1).padStart(2, '0')}`,
      day: gabunganDay,
      batch: gabunganDay === 'Day 1' ? 'Batch 1' : 'Batch 2',
      station: gabunganStation,
      stationLabel: gabunganStation,
      tipeProduk: 'gabungan',
      komponenProduk: selectedItems.map((i) => i.nama),
      divisi: selectedItems[0].divisi || 'Kitchen',
      stdDetik: totalDetik,
      targetWaktuMenit: Number((totalDetik / 60).toFixed(1)),
      requiresOilTemp: false,
      requiresGramatur: selectedItems.some((i) => i.requiresGramatur),
      deskripsi: `Simulasi produk gabungan ${selectedItems.length} menu di ${gabunganStation}: ${selectedItems.map((i) => i.nama).join(', ')}.`,
      titikKritis: mergedTitikKritis,
      langkahSOP: mergedSteps,
      autoQuestions: mergedQuestions.length > 0 ? mergedQuestions : [
        {
          tanya: `Apa prioritas urutan pengerjaan pada paket gabungan ${selectedItems.map((i) => i.nama).join(' + ')}?`,
          kunci: 'Dahulukan proses dengan durasi pemasakan terlama agar seluruh menu matang tepat waktu dan disajikan hangat bersamaan.',
        },
      ],
      tahapanWaktu: {
        persiapanDetik: Math.round(totalDetik * 0.2),
        prosesMasakDetik: Math.round(totalDetik * 0.65),
        finishingPlatingDetik: Math.round(totalDetik * 0.15),
        persiapanMenit: Number(((totalDetik * 0.2) / 60).toFixed(1)),
        prosesMasakMenit: Number(((totalDetik * 0.65) / 60).toFixed(1)),
        finishingPlatingMenit: Number(((totalDetik * 0.15) / 60).toFixed(1)),
        keterangan: `Simulasi gabungan ${selectedItems.length} menu (${Math.round(totalDetik / 60)} menit total)`,
      },
    };

    const updatedCustom = [...customProducts, newGabungan];
    setCustomProducts(updatedCustom);
    db.setTable('bank_sop_products', updatedCustom);
    import('../../lib/supabase').then(({ syncRecordToSupabase }) => {
      syncRecordToSupabase('bank_sop_products', newGabungan).catch(() => {});
    }).catch(() => {});

    // Tambahkan langsung ke antrean dan jadikan produk aktif
    if (activeSession) {
      const existingQueue = activeSession.productQueue && activeSession.productQueue.length > 0
        ? [...activeSession.productQueue]
        : [activeSession.productNama];
      const nextQueue = existingQueue.includes(newGabungan.nama)
        ? existingQueue
        : [...existingQueue, newGabungan.nama];
      updateActiveSession({
        productQueue: nextQueue,
        currentProductIndex: nextQueue.indexOf(newGabungan.nama),
        productNama: newGabungan.nama,
        day: newGabungan.day,
        batch: newGabungan.batch,
        station: newGabungan.station,
        timerSeconds: 0,
        timerBaseSeconds: 0,
        timerStartedAt: null,
        isTimerRunning: false,
        stepChecklist: newGabungan.langkahSOP.map((s) => ({
          nomor: s.nomor,
          langkah: s.teks,
          tercapai: true,
          isKritis: s.isKritis,
        })),
        knowledgeAnswers: { 0: true, 1: true, 2: true, 3: true },
        skorKnowledge: 100,
        suhuMinyakProbe: 0,
        gramaturAktual: 0,
        catatanTrainer: '',
        catatanKebersihan: '',
        catatanKerjasama: '',
        isSaved: false,
      });
    }

    setGabunganSelectedIds([]);
    setGabunganCustomName('');
    setIsGabunganBuilderOpen(false);
    setIsProductPickerOpen(false);
    showToast(`Produk gabungan "${newGabungan.nama}" dibuat & siap diuji!`);
  };

  // Format Time mm:ss
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Filter products for Searchable Modal
  const filteredModalProducts = useMemo(() => {
    return allAvailableProducts.filter(p => {
      if (productSearchQuery.trim()) {
        const q = productSearchQuery.toLowerCase();
        const matchName = p.nama.toLowerCase().includes(q);
        const matchStation = p.stationLabel.toLowerCase().includes(q);
        const matchDesc = p.deskripsi.toLowerCase().includes(q);
        const matchKomponen = (p.komponenProduk || []).some((k) => k.toLowerCase().includes(q));
        if (!matchName && !matchStation && !matchDesc && !matchKomponen) return false;
      }
      if (pickerDayFilter !== 'ALL' && p.day !== pickerDayFilter) return false;
      if (pickerStationFilter !== 'ALL' && p.station !== pickerStationFilter) return false;
      if (pickerTypeFilter !== 'ALL' && (p.tipeProduk || 'satuan') !== pickerTypeFilter) return false;
      return true;
    });
  }, [allAvailableProducts, productSearchQuery, pickerDayFilter, pickerStationFilter, pickerTypeFilter]);

  // Add new concurrent session tab
  const handleAddNewSession = () => {
    const activeKruIds = sessions.map(s => s.kruId);
    const candidateKru = kruList.find(k => !activeKruIds.includes(k.id)) || kruList[0];
    const newSess = createNewSession(candidateKru);
    setSessions(prev => [...prev, newSess]);
    setActiveTabId(newSess.id);
    showToast(`Tab kru baru dibuka (${newSess.namaKru}).`);
  };

  // Open multiple crew sessions at once
  const handleOpenSelectedBatchCrews = () => {
    if (selectedBatchCrewIds.length === 0) {
      showToast('Pilih minimal 1 kru.');
      return;
    }
    const currentProduct = activeSession?.productNama || allAvailableProducts[0]?.nama || 'Nasi 4 Cup';
    const existingKruIds = sessions.map(s => s.kruId);
    
    const newSessionsToAdd: AssessmentSessionTab[] = [];
    selectedBatchCrewIds.forEach(kruId => {
      if (!existingKruIds.includes(kruId)) {
        const k = candidateKrus.find(item => item.id === kruId) || kruList.find(item => item.id === kruId);
        if (k) {
          newSessionsToAdd.push(createNewSession(k, currentProduct));
        }
      }
    });

    if (newSessionsToAdd.length > 0) {
      setSessions(prev => [...prev, ...newSessionsToAdd]);
      setActiveTabId(newSessionsToAdd[0].id);
      showToast(`${newSessionsToAdd.length} kru dibuka serentak untuk diobservasi.`);
    } else {
      showToast('Kru yang dipilih sudah memiliki tab aktif.');
    }
    setBatchCrewModalOpen(false);
    setSelectedBatchCrewIds([]);
  };

  // Close a session tab safely with confirmation so swiping/switching never accidentally deletes a participant
  const handleCloseSession = (sessionId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (sessions.length <= 1) {
      showToast('Minimal harus ada 1 sesi penilaian aktif.');
      return;
    }
    const target = sessions.find(s => s.id === sessionId);
    if (!target) return;
    const displayName = target.isManualName
      ? (target.manualNameInput.trim() || 'Peserta Mandiri')
      : target.namaKru;

    setConfirmModalConfig({
      isOpen: true,
      title: `Tutup Tab Peserta "${displayName}"?`,
      message: target.isTimerRunning
        ? `Timer peserta ini sedang berjalan (${formatTime(target.timerSeconds)}). Yakin ingin menutup tab penilaian ini?`
        : target.timerSeconds > 0 && !target.isSaved
        ? `Draft stopwatch (${formatTime(target.timerSeconds)}) untuk "${target.productNama}" belum disimpan. Yakin ingin menutup tab ini?`
        : `Tab sesi untuk ${displayName} akan ditutup dari daftar aktif.`,
      detailText: 'Penilaian yang sudah disimpan ke riwayat tidak akan terhapus.',
      onConfirm: () => {
        setSessions(prev => {
          if (prev.length <= 1) return prev;
          const remaining = prev.filter(s => s.id !== sessionId);
          if (activeTabId === sessionId && remaining.length > 0) {
            setActiveTabId(remaining[0].id);
          }
          return remaining;
        });
        setIsSessionSwitcherOpen(false);
        showToast(`Tab peserta "${displayName}" ditutup.`);
        setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
      },
    });
  };

  // Switch active participant tab cleanly with Prev/Next navigation
  const handleStepSession = (delta: -1 | 1) => {
    if (sessions.length <= 1) return;
    const curIdx = sessions.findIndex(s => s.id === activeTabId);
    if (curIdx < 0) return;
    const nextIdx = (curIdx + delta + sessions.length) % sessions.length;
    setActiveTabId(sessions[nextIdx].id);
  };

  // Select a crew member from the upgraded Searchable Participant Picker Modal
  const handleSelectCrewFromPicker = (k: Kru, mode: 'replace' | 'new_tab') => {
    const existingTab = sessions.find(s => !s.isManualName && s.kruId === k.id);
    if (mode === 'new_tab') {
      if (existingTab) {
        setActiveTabId(existingTab.id);
        setIsCrewPickerOpen(false);
        showToast(`Beralih ke tab aktif ${k.nama_kru}.`);
        return;
      }
      const currentProduct = activeSession?.productNama || allAvailableProducts[0]?.nama || 'Nasi 4 Cup';
      const newSess = createNewSession(k, currentProduct);
      setSessions(prev => [...prev, newSess]);
      setActiveTabId(newSess.id);
      setIsCrewPickerOpen(false);
      showToast(`Tab baru dibuka untuk ${k.nama_kru}.`);
      return;
    }

    // Replace active session's participant
    updateActiveSession({
      isManualName: false,
      manualNameInput: '',
      kruId: k.id,
      namaKru: k.nama_kru,
      outletCode: k.kode_outlet,
    });
    setIsCrewPickerOpen(false);
    showToast(`Peserta aktif diganti ke ${k.nama_kru}.`);
  };

  // =========================================================================
  // BATCH MANAGEMENT CRUD HANDLERS
  // =========================================================================
  // =========================================================================
  // BATCH MANAGEMENT CRUD HANDLERS
  // =========================================================================
  const handleOpenCreateBatch = () => {
    setEditingBatch({
      id: `batch-ob-${Date.now()}`,
      nomor_batch: `B0${batches.length + 1}`,
      nama_batch: `Batch Onboarding TC ${new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}`,
      tanggal_mulai: new Date().toISOString().split('T')[0],
      tanggal_selesai: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
      status: 'Berjalan',
      kode_outlet_lokasi: 'Kantor Lempongsari',
      lead_trainer: isCustomPenilai ? (customPenilai || 'Haikal') : namaPenilai,
      peserta: [],
    });
    setBatchFormMode('create');
    setIsAddingManualParticipant(false);
    setIsBatchModalOpen(true);
  };

  const handleOpenEditBatch = () => {
    const currentBatch = batches.find(b => b.id === selectedBatchId);
    if (!currentBatch) {
      showToast('Pilih batch yang ingin diedit terlebih dahulu.');
      return;
    }
    setEditingBatch({ ...currentBatch });
    setBatchFormMode('edit');
    setIsAddingManualParticipant(false);
    setIsBatchModalOpen(true);
  };

  const handleDeleteCurrentBatch = () => {
    const currentBatch = batches.find(b => b.id === selectedBatchId);
    if (!currentBatch) {
      showToast('Pilih batch yang ingin dihapus.');
      return;
    }
    setConfirmModalConfig({
      isOpen: true,
      title: 'Hapus Batch Onboarding',
      message: 'Apakah Anda yakin ingin menghapus kelas batch ini? Data peserta akan tetap aman di master kru.',
      detailText: `Batch: ${currentBatch.nama_batch} (${currentBatch.nomor_batch})`,
      onConfirm: () => {
        db.deleteOnboardingBatch(currentBatch.id);
        const updatedBatches = db.getOnboardingBatches();
        setBatches(updatedBatches);
        setSelectedBatchId('ALL');
        showToast(`Batch "${currentBatch.nama_batch}" berhasil dihapus.`);
        setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleAddManualParticipantToBatch = () => {
    if (!manualNamaInput.trim()) {
      showToast('Nama peserta manual wajib diisi.');
      return;
    }
    const cleanNama = manualNamaInput.trim();
    const newParticipant = {
      kru_id: `kru-m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      nama_kru: cleanNama,
      kode_outlet: manualOutletInput || 'HC-GTG01',
      divisi: manualDivisiInput || 'Kitchen',
      tipe: manualTipeInput,
      tanggal_masuk: new Date().toISOString().split('T')[0],
      hari_kerja: 1,
      absensi: { 1: true, 2: true },
      nilai_evaluasi: {},
      nilai_praktik_rnd: 0,
      survey_kepuasan: 5,
      status_kelulusan: 'Sedang Berjalan' as const,
      catatan: `Peserta Manual Batch`,
    };

    setEditingBatch(prev => {
      if (!prev) return null;
      const currentPeserta = Array.isArray(prev.peserta) ? prev.peserta : [];
      return {
        ...prev,
        peserta: [...currentPeserta, newParticipant]
      };
    });

    setManualNamaInput('');
    setIsAddingManualParticipant(false);
    showToast(`Peserta "${cleanNama}" ditambahkan ke daftar batch.`);
  };

  const handleRemoveParticipantFromBatch = (kruNama: string) => {
    setEditingBatch(prev => {
      if (!prev) return null;
      const currentPeserta = Array.isArray(prev.peserta) ? prev.peserta : [];
      return {
        ...prev,
        peserta: currentPeserta.filter(p => p.nama_kru !== kruNama)
      };
    });
    showToast(`Peserta "${kruNama}" dikeluarkan dari batch.`);
  };

  const handleSaveBatchForm = () => {
    if (!editingBatch || !editingBatch.nama_batch?.trim()) {
      showToast('Nama batch wajib diisi.');
      return;
    }

    const fullBatch: OnboardingBatch = {
      id: editingBatch.id || `batch-ob-${Date.now()}`,
      nomor_batch: editingBatch.nomor_batch || `B0${batches.length + 1}`,
      nama_batch: editingBatch.nama_batch.trim(),
      tanggal_mulai: editingBatch.tanggal_mulai || new Date().toISOString().split('T')[0],
      tanggal_selesai: editingBatch.tanggal_selesai || new Date().toISOString().split('T')[0],
      kuota_min: editingBatch.kuota_min || 11,
      kuota_max: editingBatch.kuota_max || 17,
      status: editingBatch.status || 'Berjalan',
      kode_outlet_lokasi: editingBatch.kode_outlet_lokasi || 'Kantor Lempongsari',
      lead_trainer: editingBatch.lead_trainer || 'Haikal Abi',
      peserta: Array.isArray(editingBatch.peserta) ? editingBatch.peserta : [],
      created_at: editingBatch.created_at || new Date().toISOString(),
    };

    // Auto save any new manual participants into Master Kru (kru table)
    const existingKrus = db.getTable<Kru>('kru');
    const newKrusToSave: Kru[] = [];
    fullBatch.peserta.forEach(p => {
      const exists = existingKrus.some(k => k.nama_kru.toLowerCase().trim() === p.nama_kru.toLowerCase().trim());
      if (!exists) {
        const newKruItem: Kru = {
          id: p.kru_id || `kru-m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          nama_kru: p.nama_kru,
          divisi: p.divisi || 'Kitchen',
          kode_outlet: p.kode_outlet || 'HC-GTG01',
          tanggal_masuk: p.tanggal_masuk || new Date().toISOString().split('T')[0],
          status_aktif: 'Aktif',
          catatan: `Manual dimasukkan via Batch ${fullBatch.nama_batch}`,
          created_at: new Date().toISOString(),
        };
        newKrusToSave.push(newKruItem);
      }
    });

    if (newKrusToSave.length > 0) {
      const updatedKruList = [...existingKrus, ...newKrusToSave];
      db.setTable('kru', updatedKruList);
      setKruList(updatedKruList);
    }

    db.saveOnboardingBatch(fullBatch);
    const refreshed = db.getOnboardingBatches();
    setBatches(refreshed);
    setSelectedBatchId(fullBatch.id);
    setIsBatchModalOpen(false);
    showToast(`Batch "${fullBatch.nama_batch}" berhasil ${batchFormMode === 'create' ? 'dibuat' : 'diperbarui'}!`);
  };

  // =========================================================================
  // SOP TARGET TIME EDITOR HANDLERS
  // =========================================================================
  const handleOpenSOPTargetEditor = () => {
    setSopEditTargetProd(currentProductDef);
    setSopEditStdDetik(currentProductDef.stdDetik);
    setSopEditPersiapanDetik(currentProductDef.tahapanWaktu?.persiapanDetik || (currentProductDef.stdDetik >= 600 ? 180 : 45));
    setSopEditMasakDetik(currentProductDef.tahapanWaktu?.prosesMasakDetik || (currentProductDef.stdDetik >= 600 ? 720 : (currentProductDef.stdDetik - 90)));
    setSopEditFinishingDetik(currentProductDef.tahapanWaktu?.finishingPlatingDetik || (currentProductDef.stdDetik >= 600 ? 120 : 45));
    setIsSOPTargetModalOpen(true);
  };

  const handleSaveSOPTarget = () => {
    if (!sopEditTargetProd) return;
    const computedTotal = Number(sopEditPersiapanDetik) + Number(sopEditMasakDetik) + Number(sopEditFinishingDetik);
    const finalTotal = computedTotal > 0 ? computedTotal : Number(sopEditStdDetik);

    const updatedProductItem: OnboardingProductItem = {
      ...sopEditTargetProd,
      stdDetik: finalTotal,
      tahapanWaktu: {
        persiapanDetik: Number(sopEditPersiapanDetik),
        prosesMasakDetik: Number(sopEditMasakDetik),
        finishingPlatingDetik: Number(sopEditFinishingDetik),
        keterangan: `Akumulasi ${Math.round(finalTotal / 60)} mnt: Persiapan ${Math.round(sopEditPersiapanDetik / 60)}m + Masak ${Math.round(sopEditMasakDetik / 60)}m + Tiris/Plating ${Math.round(sopEditFinishingDetik / 60)}m`
      },
    };

    const existingIdx = customProducts.findIndex(p => p.id === sopEditTargetProd.id);
    let updatedList: OnboardingProductItem[];
    if (existingIdx >= 0) {
      updatedList = [...customProducts];
      updatedList[existingIdx] = updatedProductItem;
    } else {
      updatedList = [...customProducts, updatedProductItem];
    }

    setCustomProducts(updatedList);
    db.setTable('bank_sop_products', updatedList);

    // Auto-sync ke Supabase
    import('../../lib/supabase').then(({ syncRecordToSupabase }) => {
      syncRecordToSupabase('bank_sop_products', updatedProductItem).catch(() => {});
    }).catch(() => {});

    setIsSOPTargetModalOpen(false);
    showToast(`Target waktu SOP "${sopEditTargetProd.nama}" diperbarui ke ${finalTotal} detik (${Math.round(finalTotal / 60)} menit).`);
  };

  // Toggle checklist step
  const handleToggleStep = (nomor: number) => {
    if (!activeSession) return;
    const baseSteps = activeChecklist.length > 0 ? activeChecklist : activeSession.stepChecklist;
    const nextSteps = baseSteps.map(s => {
      if (s.nomor === nomor) return { ...s, tercapai: !s.tercapai };
      return s;
    });
    updateActiveSession({ stepChecklist: nextSteps });
  };

  // Toggle Knowledge oral question answer
  const handleToggleKnowledgeQuestion = (idx: number, passed: boolean) => {
    if (!activeSession) return;
    const nextAnswers = { ...activeSession.knowledgeAnswers, [idx]: passed };
    const totalQ = currentProductDef.autoQuestions.length;
    let passedCount = 0;
    for (let i = 0; i < totalQ; i++) {
      if (nextAnswers[i] ?? true) passedCount++;
    }
    const calculatedKnowledgeScore = totalQ > 0 ? Math.round((passedCount / totalQ) * 100) : 100;
    updateActiveSession({
      knowledgeAnswers: nextAnswers,
      skorKnowledge: calculatedKnowledgeScore,
    });
  };

  // =========================================================================
  // KALKULASI SKOR INDIVIDU BAKU (PROSEDUR 50%, WAKTU SOS 30%, KNOWLEDGE SOP 20%)
  // Knowledge terikat langsung pada langkah prosedur & batas titik kritis
  // =========================================================================
  const calculatedScores = useMemo(() => {
    if (!activeSession || !currentProductDef) {
      return calculateOnboardingPracticeScore({
        checklist: [],
        actualSeconds: 0,
        targetSeconds: 300,
        knowledgeAnswers: {},
        rawKnowledgeFallback: 100,
      });
    }

    return calculateOnboardingPracticeScore({
      checklist: activeChecklist,
      actualSeconds: activeSession.timerSeconds,
      targetSeconds: currentProductDef.stdDetik,
      knowledgeAnswers: activeSession.knowledgeAnswers || {},
      rawKnowledgeFallback: activeSession.skorKnowledge,
      product: currentProductDef,
      suhuMinyakProbe: activeSession.suhuMinyakProbe,
      skorKebersihan: activeSession.skorKebersihan ?? 90,
      skorKerjasama: activeSession.skorKerjasama ?? 90,
    });
  }, [activeSession, currentProductDef, activeChecklist]);

  // Handle Save / Submit Individual Assessment (Otomatis menyelesaikan/menghentikan timer produk yang dinilai)
  const handleSaveAssessment = () => {
    if (!activeSession) return;
    const nowMs = Date.now();
    const actualTimerSeconds = resolveLiveElapsedSeconds(activeSession, nowMs);
    const stoppedFields = buildStopTimerFields(activeSession, nowMs);

    const finalPenilai = isCustomPenilai ? (customPenilai.trim() || 'Haikal') : namaPenilai;
    const effectiveKruNama = activeSession.isManualName
      ? (activeSession.manualNameInput.trim() || 'Peserta Mandiri')
      : activeSession.namaKru;

    const matchedKru = candidateKrus.find(k => k.id === activeSession.kruId) || kruList.find(k => k.id === activeSession.kruId);
    const targetOutletPenempatan = resolveRealOutletName(getCandidatePlacement(effectiveKruNama, matchedKru?.outlet_penempatan || matchedKru?.kode_outlet || 'Gito Gati'));

    const cleanKebersihanNote = (activeSession.catatanKebersihan || '').trim();
    const cleanKerjasamaNote = (activeSession.catatanKerjasama || '').trim();
    const baseCatatan = (activeSession.catatanTrainer || '').trim();
    const mergedCatatanParts: string[] = [];
    if (baseCatatan) mergedCatatanParts.push(baseCatatan);
    if (cleanKebersihanNote) mergedCatatanParts.push(`Kebersihan: ${cleanKebersihanNote}`);
    if (cleanKerjasamaNote) mergedCatatanParts.push(`Kerjasama: ${cleanKerjasamaNote}`);
    const finalCatatan = mergedCatatanParts.length > 0
      ? mergedCatatanParts.join(' | ')
      : (calculatedScores.isKompetenMandiri ? 'Praktik rapi dan sesuai SOP.' : 'Dibutuhkan pendampingan lanjutan.');

    const newRecord: PenilaianPraktikOnboardingProduk = {
      id: `prak-${Date.now()}`,
      tanggal: tanggalUji,
      batch_id: selectedBatchId !== 'ALL' ? selectedBatchId : (matchedKru?.batch_id || 'batch-ob-2026-10-30'),
      nama_batch: selectedBatchId !== 'ALL' ? (batches.find(b => b.id === selectedBatchId)?.nama_batch || 'Batch Onboarding TC') : 'Batch Onboarding TC',
      kode_outlet: activeSession.outletCode,
      nama_outlet: targetOutletPenempatan,
      lokasi_tc: 'Kantor Lempongsari',
      outlet_penempatan: targetOutletPenempatan,
      kru_id: activeSession.isManualName ? `manual-${Date.now()}` : activeSession.kruId,
      nama_kru: effectiveKruNama,
      divisi: currentProductDef.divisi,
      day: activeSession.day,
      batch_name: activeSession.batch,
      station: currentProductDef.station,
      station_label: currentProductDef.station,
      produk_nama: activeSession.productNama,
      tipe_produk: currentProductDef.tipeProduk || 'satuan',
      produk_gabungan_items: currentProductDef.komponenProduk,
      waktu_detik: actualTimerSeconds,
      target_detik: currentProductDef.stdDetik,
      suhu_minyak_aktual: 0,
      gramatur_aktual: currentProductDef.requiresGramatur ? activeSession.gramaturAktual : 0,
      bobot_versi: SCORING_WEIGHT_VERSION,
      skor_prosedur: calculatedScores.skorProsedur,
      skor_waktu: calculatedScores.skorWaktu,
      skor_knowledge_awal: calculatedScores.skorKnowledgeAwal,
      skor_knowledge: calculatedScores.skorKnowledge,
      penalti_knowledge_kritis: calculatedScores.knowledgeCappedByCritical,
      subskor_teknis: calculatedScores.subskorTeknis,
      skor_akhir: calculatedScores.skorAkhir,
      status: calculatedScores.statusKelulusan,
      status_kelulusan: calculatedScores.statusKelulusan,
      gagal_titik_kritis: calculatedScores.hasTitikKritisViolation,
      titik_kritis_gagal_detail: calculatedScores.failedCriticalPoints,
      knowledge_questions: calculatedScores.linkedQuestions.map((lq) => ({
        question: lq.tanya,
        answerKey: lq.kunci,
        passed: activeSession.knowledgeAnswers?.[lq.index] ?? true,
        linkedStepNomor: lq.linkedStepNomor ?? undefined,
        linkedStepTeks: lq.linkedStepTeks ?? undefined,
        isLinkedKritis: lq.isLinkedKritis,
      })),
      penilai_nama: finalPenilai,
      catatan: finalCatatan,
      catatan_kebersihan: cleanKebersihanNote || undefined,
      catatan_kerjasama: cleanKerjasamaNote || undefined,
      checklist_langkah: (activeChecklist || []).map(s => ({
        nomor: s.nomor,
        langkah: s.langkah,
        tercapai: !!s.tercapai,
        isKritis: !!s.isKritis,
      })),
      created_at: new Date().toISOString(),
    };

    const currProd = activeSession.productNama;
    const currState = activeSession.productStates?.[currProd];
    const stoppedProdSnapshot: ProductPracticeState = {
      ...(currState || {
        stepChecklist: activeChecklist,
        knowledgeAnswers: activeSession.knowledgeAnswers,
        skorKnowledge: activeSession.skorKnowledge,
        suhuMinyakProbe: 0,
        gramaturAktual: activeSession.gramaturAktual,
        catatanTrainer: activeSession.catatanTrainer,
        catatanKebersihan: activeSession.catatanKebersihan || '',
        catatanKerjasama: activeSession.catatanKerjasama || '',
      }),
      ...stoppedFields,
    };

    // 1. Simpan ke Local Storage & Supabase Database
    db.savePenilaianPraktikProduk(newRecord);
    setHistoryList(db.getPenilaianPraktikProduk());
    updateActiveSession({
      ...stoppedFields,
      isSaved: true,
      productStates: {
        ...(activeSession.productStates || {}),
        [currProd]: stoppedProdSnapshot,
      },
    });

    // 2. Kirim otomatis ke Google Spreadsheet Webhook
    syncPenilaianToGoogleSheets(newRecord).then((sheetRes) => {
      if (sheetRes.success) {
        showToast(`Tersimpan ke Supabase & Google Spreadsheet! (${effectiveKruNama} - ${calculatedScores.statusKelulusan})`);
      } else {
        showToast(`Tersimpan ke Supabase! Info: ${sheetRes.message}`);
      }
    });

    if (calculatedScores.isKompetenMandiri) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });
    }
  };

  // Handle Save and Advance to next product in queue
  const handleSaveAndAdvanceProduct = () => {
    if (!activeSession) return;
    const nowMs = Date.now();
    const actualSeconds = resolveLiveElapsedSeconds(activeSession, nowMs);
    handleSaveAssessment();

    const queue = activeSession.productQueue && activeSession.productQueue.length > 0
      ? activeSession.productQueue
      : [activeSession.productNama];
    const currentIndex = activeSession.currentProductIndex || 0;
    const nextIndex = currentIndex + 1;

    const newCompleted: CompletedProductRecord[] = [
      ...(activeSession.completedProducts || []).filter(cp => cp.productNama !== activeSession.productNama),
      {
        productNama: activeSession.productNama,
        skorAkhir: calculatedScores.skorAkhir,
        durasiDetik: actualSeconds,
        timestamp: new Date().toISOString(),
        lulus: calculatedScores.isKompetenMandiri,
      }
    ];

    const stoppedCurrent = buildStopTimerFields(activeSession, nowMs);
    const currentCompletedState: ProductPracticeState = {
      ...stoppedCurrent,
      stepChecklist: activeChecklist,
      knowledgeAnswers: activeSession.knowledgeAnswers,
      skorKnowledge: activeSession.skorKnowledge,
      suhuMinyakProbe: 0,
      gramaturAktual: activeSession.gramaturAktual,
      catatanTrainer: activeSession.catatanTrainer,
      catatanKebersihan: activeSession.catatanKebersihan || '',
      catatanKerjasama: activeSession.catatanKerjasama || '',
    };

    const updatedProductStates = {
      ...(activeSession.productStates || {}),
      [activeSession.productNama]: currentCompletedState,
    };

    if (nextIndex < queue.length) {
      const nextProdName = queue[nextIndex];
      const nextProdDef = findProductDefinition(nextProdName);
      const nextSavedState = updatedProductStates[nextProdDef.nama];

      const nextTimerSeconds = nextSavedState ? resolveLiveElapsedSeconds(nextSavedState, nowMs) : 0;
      const nextIsTimerRunning = nextSavedState ? !!nextSavedState.isTimerRunning : false;
      const nextTimerBaseSeconds = nextSavedState
        ? (typeof nextSavedState.timerBaseSeconds === 'number' ? nextSavedState.timerBaseSeconds : nextTimerSeconds)
        : 0;
      const nextTimerStartedAt = nextIsTimerRunning ? (nextSavedState?.timerStartedAt || nowMs) : null;

      updateActiveSession({
        currentProductIndex: nextIndex,
        productNama: nextProdDef.nama,
        day: nextProdDef.day,
        batch: nextProdDef.batch,
        station: nextProdDef.station === 'Station 2' ? 'Station 2' : 'Station 1',
        suhuMinyakProbe: 0,
        gramaturAktual: nextSavedState ? nextSavedState.gramaturAktual : (nextProdDef.targetGramatur || 0),
        stepChecklist: resolveStepsForProduct(nextProdDef, nextSavedState?.stepChecklist),
        knowledgeAnswers: nextSavedState ? nextSavedState.knowledgeAnswers : { 0: true, 1: true, 2: true, 3: true, 4: true },
        skorKnowledge: nextSavedState ? nextSavedState.skorKnowledge : 100,
        timerSeconds: nextTimerSeconds,
        timerBaseSeconds: nextTimerBaseSeconds,
        timerStartedAt: nextTimerStartedAt,
        isTimerRunning: nextIsTimerRunning,
        catatanTrainer: nextSavedState ? (nextSavedState.catatanTrainer || '') : (activeSession.productNotes?.[nextProdDef.nama] || ''),
        catatanKebersihan: nextSavedState ? (nextSavedState.catatanKebersihan || '') : '',
        catatanKerjasama: nextSavedState ? (nextSavedState.catatanKerjasama || '') : '',
        isSaved: false,
        completedProducts: newCompleted,
        productStates: updatedProductStates,
      });

      showToast(`Nilai ${activeSession.productNama} tersimpan! Beralih ke menu #${nextIndex + 1}: ${nextProdDef.nama}`);
    } else {
      updateActiveSession({
        ...stoppedCurrent,
        completedProducts: newCompleted,
        productStates: updatedProductStates,
        isSaved: true,
      });
      showToast(`Seluruh antrean (${queue.length} menu) untuk ${activeSession.namaKru} telah selesai dinilai dan tersimpan!`);
    }
  };

  // Helper filter riwayat penilaian praktik (cocokkan ID/nama batch, rentang tanggal, & daftar peserta batch)
  const filteredHistoryList = useMemo(() => {
    return historyList.filter(item => {
      if (!matchesSelectedBatch(item, historyBatchFilter, batches)) {
        return false;
      }
      if (historyStatusFilter !== 'ALL') {
        if (historyStatusFilter === 'GRADE_A' && !item.status.includes('GRADE A') && item.skor_akhir < 85) return false;
        if (historyStatusFilter === 'GRADE_B' && !item.status.includes('GRADE B') && (item.skor_akhir < 70 || item.skor_akhir >= 85)) return false;
        if (historyStatusFilter === 'REMEDIAL' && !item.status.includes('REMEDIAL') && !item.gagal_titik_kritis && item.skor_akhir >= 70) return false;
      }
      if (historySearchQuery.trim()) {
        const q = historySearchQuery.toLowerCase();
        const matchKru = item.nama_kru?.toLowerCase().includes(q);
        const matchProduk = item.produk_nama?.toLowerCase().includes(q);
        const matchOutlet = item.kode_outlet?.toLowerCase().includes(q) || item.nama_outlet?.toLowerCase().includes(q);
        const matchPenilai = item.penilai_nama?.toLowerCase().includes(q);
        if (!matchKru && !matchProduk && !matchOutlet && !matchPenilai) return false;
      }
      return true;
    });
  }, [historyList, historyBatchFilter, historyStatusFilter, historySearchQuery, batches]);

  const handleOpenDeleteHistoryModal = (item: PenilaianPraktikOnboardingProduk) => {
    setConfirmModalConfig({
      isOpen: true,
      title: 'Hapus Riwayat Penilaian Praktik?',
      message: `Apakah Anda yakin ingin menghapus data penilaian ${item.nama_kru} (${item.produk_nama})?`,
      detailText: `Skor Akhir: ${item.skor_akhir} • Tanggal: ${item.tanggal}. Tindakan ini akan menghapus data dari memori lokal dan cloud Supabase.`,
      onConfirm: () => {
        db.deletePenilaianPraktikProduk(item.id);
        setHistoryList(db.getPenilaianPraktikProduk());
        setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
        showToast(`Penilaian "${item.nama_kru} - ${item.produk_nama}" berhasil dihapus.`);
      }
    });
  };

  const handleSyncAllToGoogleSheets = async () => {
    if (historyList.length === 0) {
      showToast('Belum ada data penilaian untuk disinkronkan.');
      return;
    }
    setIsSyncingAllSheets(true);
    showToast(`Mengirim ${historyList.length} rekaman penilaian ke Google Spreadsheet...`);
    let successCount = 0;
    for (const record of historyList) {
      try {
        const res = await syncPenilaianToGoogleSheets(record);
        if (res.success) successCount++;
      } catch {
        // continue
      }
    }
    setIsSyncingAllSheets(false);
    showToast(`Sinkronisasi selesai: ${successCount} dari ${historyList.length} data terkirim ke Spreadsheet.`);
  };

  // =========================================================================
  // PERHITUNGAN SKOR EVALUASI INDIVIDU (KEBERSIHAN, KEAKTIFAN & SIKAP KRU)
  // =========================================================================
  const skorGrooming = useMemo(() => {
    let s = 0;
    if (formGrooming.apron_bersih) s += 9;
    if (formGrooming.hairnet_topi_rapi) s += 8;
    if (formGrooming.kuku_pendek_bersih) s += 8;
    return s;
  }, [formGrooming]);

  const skorSanitasi = useMemo(() => {
    let s = 0;
    if (formSanitasi.clean_as_you_go) s += 7;
    if (formSanitasi.lantai_kering) s += 6;
    if (formSanitasi.buang_remahan_sampah) s += 6;
    if (formSanitasi.cegah_kontaminasi) s += 6;
    return s;
  }, [formSanitasi]);

  const skorKeaktifan = useMemo(() => {
    let s = 0;
    if (formKeaktifan.proaktif_bertanya) s += 7;
    if (formKeaktifan.tanggap_rush) s += 6;
    if (formKeaktifan.inisiatif_prep) s += 6;
    if (formKeaktifan.sigap_rotasi) s += 6;
    return s;
  }, [formKeaktifan]);

  const skorKerapianAlat = useMemo(() => {
    let s = 0;
    if (formKerapianAlat.penempatan_tong) s += 9;
    if (formKerapianAlat.tata_skimmer_baskom) s += 8;
    if (formKerapianAlat.botol_saus_bersih) s += 8;
    return s;
  }, [formKerapianAlat]);

  const skorTotalSikap = useMemo(() => {
    return skorGrooming + skorSanitasi + skorKeaktifan + skorKerapianAlat;
  }, [skorGrooming, skorSanitasi, skorKeaktifan, skorKerapianAlat]);

  const predikatSikap: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Perlu Pembinaan' = useMemo(() => {
    if (skorTotalSikap >= 85) return 'Sangat Baik';
    if (skorTotalSikap >= 75) return 'Baik';
    if (skorTotalSikap >= 65) return 'Cukup';
    return 'Perlu Pembinaan';
  }, [skorTotalSikap]);

  const statusSikap: 'Lulus' | 'Catatan Perbaikan' = useMemo(() => {
    return skorTotalSikap >= 75 ? 'Lulus' : 'Catatan Perbaikan';
  }, [skorTotalSikap]);

  const handleSaveSikapKru = () => {
    const available = candidateKrus.length > 0 ? candidateKrus : kruList;
    const targetId = selectedSikapKruId || available[0]?.id;
    const candidateKru = available.find(k => k.id === targetId) || available[0] || kruList[0];
    if (!candidateKru) {
      showToast('Pilih peserta kru yang dinilai.');
      return;
    }

    const finalPenilai = isCustomPenilai ? (customPenilai.trim() || 'Haikal') : namaPenilai;
    const batchObj = batches.find(b => b.id === selectedBatchId);

    const newRecord: PenilaianSikapKebersihanKru = {
      id: `psk-${Date.now()}`,
      tanggal: tanggalUji,
      kru_id: candidateKru.id,
      nama_kru: candidateKru.nama_kru,
      batch_id: selectedBatchId !== 'ALL' ? selectedBatchId : (candidateKru.batch_id || ''),
      batch_name: batchObj ? batchObj.nama_batch : 'Onboarding Reguler',
      kode_outlet: selectedOutletCode !== 'ALL' ? selectedOutletCode : candidateKru.kode_outlet,
      station: formSikapStation.includes('2') ? 'Station 2' : 'Station 1',
      skor_grooming: 0,
      skor_sanitasi: 0,
      skor_keaktifan: 0,
      skor_k3_disiplin: 0,
      skor_kerapian_alat: 0,
      skor_total: 0,
      predikat: 'Baik',
      status: 'Lulus',
      catatan: formCatatanSikap.trim() || 'Catatan kebersihan area kerja telah direkam trainer.',
      penilai_nama: finalPenilai,
      created_at: new Date().toISOString(),
    };

    db.savePenilaianSikapKebersihanKru(newRecord);
    setSikapList(db.getPenilaianSikapKebersihanKru());
    setFormCatatanSikap('');
    showToast(`Catatan kebersihan untuk "${candidateKru.nama_kru}" tersimpan!`);
  };

  const handleOpenDeleteSikapModal = (item: PenilaianSikapKebersihanKru) => {
    setConfirmModalConfig({
      isOpen: true,
      title: 'Hapus Penilaian Sikap & Kebersihan',
      message: 'Apakah Anda yakin ingin menghapus data penilaian sikap & kebersihan ini?',
      detailText: `Kru: ${item.nama_kru} — Skor: ${item.skor_total} (${item.tanggal})`,
      onConfirm: () => {
        db.deletePenilaianSikapKebersihanKru(item.id);
        setSikapList(db.getPenilaianSikapKebersihanKru());
        showToast(`Catatan penilaian sikap "${item.nama_kru}" berhasil dihapus.`);
        setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const filteredSikapList = useMemo(() => {
    return sikapList.filter(item => {
      if (!matchesSelectedBatch(item, selectedBatchId, batches)) return false;
      if (sikapFilterKru !== 'ALL' && item.kru_id !== sikapFilterKru) return false;
      return true;
    });
  }, [sikapList, sikapFilterKru, selectedBatchId, batches]);

  const filteredTimList = useMemo(() => {
    return timList.filter(item => matchesSelectedBatch(item, selectedBatchId, batches));
  }, [timList, selectedBatchId, batches]);

  // =========================================================================
  // PERHITUNGAN SKOR & LOGIKA PENILAIAN KERJA SAMA TIM (STATION KERJA 1 & 2)
  // =========================================================================
  const timScoreTotal = useMemo(() => {
    return Math.round(
      timScoreRitme * 0.25 +
      timScoreKomunikasi * 0.25 +
      timScoreKebersihan * 0.20 +
      timScoreSOP * 0.15 +
      timScoreHandover * 0.15
    );
  }, [timScoreRitme, timScoreKomunikasi, timScoreKebersihan, timScoreSOP, timScoreHandover]);

  const timPredikat: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Perlu Perbaikan' = useMemo(() => {
    if (timScoreTotal >= 85) return 'Sangat Baik';
    if (timScoreTotal >= 75) return 'Baik';
    if (timScoreTotal >= 65) return 'Cukup';
    return 'Perlu Perbaikan';
  }, [timScoreTotal]);

  const handleSavePenilaianTim = () => {
    const available = candidateKrus.length > 0 ? candidateKrus : kruList;
    const selectedKrus = available.filter(k => selectedTimKruIds.includes(k.id));
    if (selectedKrus.length === 0) {
      showToast('Pilih minimal 1 anggota kru yang bertugas di stasiun ini.');
      return;
    }

    const finalPenilai = isCustomPenilai ? (customPenilai.trim() || 'Haikal') : namaPenilai;
    const batchObj = batches.find(b => b.id === selectedBatchId);

    const normalizedSt: 'Station 1' | 'Station 2' = selectedTimStation.includes('2') ? 'Station 2' : 'Station 1';
    const newRecord: PenilaianTimStasiun = {
      id: `pts-${Date.now()}`,
      tanggal: tanggalUji,
      batch_id: selectedBatchId !== 'ALL' ? selectedBatchId : '',
      batch_name: batchObj ? batchObj.nama_batch : 'Onboarding Kantor Lempongsari',
      kode_outlet: 'Kantor Lempongsari',
      stasiun: normalizedSt,
      anggota_kru_ids: selectedKrus.map(k => k.id),
      anggota_kru_nama: selectedKrus.map(k => k.nama_kru),
      skor_ritme_kecepatan: 0,
      skor_komunikasi_koordinasi: 0,
      skor_kebersihan_sanitasi: 0,
      skor_kepatuhan_sop: 0,
      skor_handover_estafet: 0,
      skor_total: 0,
      predikat: 'Baik',
      ceklis_tim: { ...timCeklis },
      catatan_trainer: timCatatan.trim() || `Catatan koordinasi tim ${normalizedSt} telah direkam trainer.`,
      penilai_nama: finalPenilai,
      created_at: new Date().toISOString(),
    };

    db.savePenilaianTimStasiun(newRecord);
    setTimList(db.getPenilaianTimStasiun());
    setTimCatatan('');
    showToast(`Catatan kerjasama tim "${normalizedSt}" tersimpan!`);
  };

  const handleDeletePenilaianTim = (id: string) => {
    setConfirmModalConfig({
      isOpen: true,
      title: 'Hapus Penilaian Tim Stasiun',
      message: 'Apakah Anda yakin ingin menghapus data penilaian kerja sama tim ini?',
      detailText: `ID: ${id}`,
      onConfirm: () => {
        db.deletePenilaianTimStasiun(id);
        setTimList(db.getPenilaianTimStasiun());
        showToast('Data penilaian tim stasiun berhasil dihapus.');
        setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleResetActiveDraft = () => {
    setConfirmModalConfig({
      isOpen: true,
      title: 'Reset Form Penilaian Aktif',
      message: 'Apakah Anda yakin ingin mengosongkan form draft sesi ini dan memulai lembar penilaian baru?',
      detailText: 'Data riwayat yang sudah pernah disimpan tetap aman di database.',
      onConfirm: () => {
        const k = candidateKrus[0] || kruList[0] || { id: 'init-1', nama_kru: 'Peserta 1', kode_outlet: 'Kantor Lempongsari', divisi: 'Kitchen' };
        const prodDef = allAvailableProducts[0];
        const freshSession: AssessmentSessionTab = {
          id: `session-${Date.now()}`,
          kruId: k.id,
          namaKru: k.nama_kru,
          isManualName: false,
          manualNameInput: '',
          outletCode: 'Kantor Lempongsari',
          day: prodDef.day,
          batch: prodDef.batch,
          station: prodDef.station,
          productNama: prodDef.nama,
          timerSeconds: 0,
          timerBaseSeconds: 0,
          timerStartedAt: null,
          isTimerRunning: false,
          suhuMinyakProbe: 0,
          gramaturAktual: prodDef.targetGramatur || 0,
          stepChecklist: getInitialStepsForProduct(prodDef.nama),
          knowledgeAnswers: { 0: true, 1: true, 2: true, 3: true, 4: true },
          skorKnowledge: 100,
          catatanTrainer: '',
          catatanKebersihan: '',
          catatanKerjasama: '',
          productNotes: {},
          isSaved: false,
        };
        setSessions([freshSession]);
        setActiveTabId(freshSession.id);
        localStorage.setItem('hara_active_assessment_sessions', JSON.stringify([freshSession]));
        localStorage.setItem('hara_active_assessment_tab_id', freshSession.id);
        showToast('Form draft telah dibersihkan. Memulai sesi baru.');
        setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // Sync to Supabase & Server
  const handleSyncCohort = async () => {
    showToast('Menyinkronkan data onboarding ke Cloud Supabase & Server...');
    try {
      const { pullAllFromSupabase } = await import('../../lib/supabase');
      const { pushToServer } = await import('../../lib/serverSync');
      await pullAllFromSupabase();
      await pushToServer('penilaian_praktik_onboarding_produk', historyList, 'UPSERT');
      showToast('Sinkronisasi data ke Cloud Supabase & Server berhasil!');
    } catch {
      showToast('Data tersimpan secara lokal dan otomatis disinkronkan saat terhubung.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-[#181411] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-semibold border border-neutral-700 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 size={16} className="text-[#96171B] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ===================================================================
          SUB-TAB NAVIGATION BAR: PRAKTIK PRODUK, CATATAN TRAINER, REKAPITULASI & ANALITIK OUTLET
          =================================================================== */}
      <div className="p-1.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth w-full">
          {[
            { id: 'produk' as const, label: 'Praktik Produk', icon: UtensilsCrossed, suffix: '' },
            { id: 'jobdesk' as const, label: 'Catatan Trainer (Kebersihan & Tim)', icon: ClipboardCheck, suffix: `(${filteredSikapList.length + filteredTimList.length})` },
            { id: 'riwayat' as const, label: 'Rekapitulasi Nilai', icon: FileText, suffix: `(${filteredHistoryList.length})` },
            { id: 'analitik_outlet' as const, label: 'Analitik Outlet', icon: Store, suffix: `(${candidateKrus.length > 0 ? candidateKrus.length : 12})` },
          ].map((t) => {
            const Icon = t.icon;
            const isAct = activeSubTab === t.id || (t.id === 'jobdesk' && activeSubTab === 'tim');
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSubTab(t.id)}
                className={`min-h-[40px] shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isAct
                    ? 'bg-[#96171B] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
                {t.suffix && (
                  <span className={`font-mono tabular-nums text-[11px] ${isAct ? 'text-white/85' : 'text-slate-400'}`}>
                    {t.suffix}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================================================================
          BAR ATAS: LOKASI TETAP KANTOR LEMPONGSARI, PENILAI, BATCH, TANGGAL & AUTO-SAVE
          =================================================================== */}
      <div className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Badge Lokasi Permanen */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 text-[#96171B] border border-red-200 text-xs font-bold shrink-0">
            <Building2 size={13} className="text-[#96171B]" />
            <span>Kantor Lempongsari (TC)</span>
          </div>

          <div className="h-3.5 w-px bg-slate-200 hidden sm:block" />

          {/* Penilai Selector */}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-500 text-[11px]">Trainer:</span>
            {!isCustomPenilai ? (
              <select
                value={namaPenilai}
                onChange={(e) => {
                  if (e.target.value === 'custom') {
                    setIsCustomPenilai(true);
                  } else {
                    setNamaPenilai(e.target.value);
                  }
                }}
                className="py-1 px-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800 text-xs focus:border-[#96171B] outline-none"
              >
                {DAFTAR_PENILAI_DEFAULT.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
                <option value="custom">+ Nama Lain...</option>
              </select>
            ) : (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={customPenilai}
                  onChange={(e) => setCustomPenilai(e.target.value)}
                  placeholder="Ketik nama penilai..."
                  className="py-1 px-2 rounded-lg border border-slate-200 text-xs font-semibold focus:border-[#96171B] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setIsCustomPenilai(false)}
                  className="p-1 rounded text-slate-400 hover:text-slate-700"
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>

          <div className="h-3.5 w-px bg-slate-200 hidden sm:block" />

          {/* Batch Selector */}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-500 text-[11px]">Batch:</span>
            <select
              value={selectedBatchId}
              onChange={(e) => {
                const bId = e.target.value;
                setSelectedBatchId(bId);
                const chosenBatch = batches.find(b => b.id === bId);
                if (chosenBatch) {
                  updateActiveSession({
                    batch: `${chosenBatch.nomor_batch} - ${chosenBatch.nama_batch}`,
                  });
                }
              }}
              className="py-1 px-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold max-w-[200px] truncate focus:border-[#96171B] outline-none"
            >
              <option value="ALL">Onboarding Umum (Semua Kru)</option>
              {batches.map(b => (
                <option key={b.id} value={b.id}>{b.nomor_batch} - {b.nama_batch} ({b.peserta?.length || 0} Kru)</option>
              ))}
            </select>
          </div>

          <div className="h-3.5 w-px bg-slate-200 hidden sm:block" />

          {/* Tanggal Pelaksanaan */}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-500 text-[11px]">Tanggal:</span>
            <input
              type="date"
              value={tanggalUji}
              onChange={(e) => setTanggalUji(e.target.value)}
              className="py-1 px-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:border-[#96171B] outline-none"
            >
            </input>
          </div>
        </div>

        {/* Action Shortcuts & Anti-Reset Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Status Auto-Save Proteksi Refresh */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold" title="Draft disimpan otomatis">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Auto-Save</span>
          </div>

          <button
            type="button"
            onClick={() => {
              const docUrl = getSavedGoogleSheetDocUrl();
              if (docUrl) {
                window.open(docUrl, '_blank');
              } else {
                setIsSheetLinkModalOpen(true);
              }
            }}
            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            title="Buka Spreadsheet di Google Drive"
          >
            <FileSpreadsheet size={13} className="text-emerald-700" />
            <span>Google Sheet</span>
            <ExternalLink size={10} className="opacity-70" />
          </button>

          <button
            type="button"
            onClick={handleOpenSOPTargetEditor}
            className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            title="Ubah Target Waktu Baku"
          >
            <Clock size={13} className="text-amber-700" />
            <span>Target SOP</span>
          </button>

          <button
            type="button"
            onClick={handleResetActiveDraft}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-800 text-xs transition-colors cursor-pointer"
            title="Reset draft form ini"
          >
            <RotateCcw size={13} />
          </button>

          <button
            type="button"
            onClick={handleSyncCohort}
            className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            title="Sinkronkan Cloud"
          >
            <RefreshCw size={12} />
            <span>Sinkron</span>
          </button>
        </div>
      </div>

      {/* ===================================================================
          SUB-TAB 1: PRAKTIK PRODUK (INDIVIDU)
          =================================================================== */}
      {activeSubTab === 'produk' && (
        <div className="w-full space-y-5">
          {/* CONCURRENT MULTI-KRU SAFE SWITCHER & CANDIDATE/PRODUCT SELECTOR RIBBON */}
          <div className="p-4 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
            {/* Row 1: Safe Participant Navigation Bar (ZERO inline delete X inside swipeable tabs!) */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Left: Prev/Next + Searchable Quick Switcher Dropdown */}
                <div className="flex items-center gap-1.5 relative">
                  <button
                    type="button"
                    onClick={() => handleStepSession(-1)}
                    disabled={sessions.length <= 1}
                    className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border text-xs font-bold transition-colors ${
                      sessions.length > 1
                        ? 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer'
                        : 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed'
                    }`}
                    title="Peserta Sebelumnya"
                    aria-label="Peserta Sebelumnya"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSessionSwitcherSearch('');
                      setIsSessionSwitcherOpen((prev) => !prev);
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 inline-flex items-center gap-2 cursor-pointer transition-colors"
                    title="Cari & Pindah Peserta Terbuka"
                  >
                    <Users size={14} className="text-[#96171B] shrink-0" />
                    <span className="tabular-nums">
                      Peserta {Math.max(1, sessions.findIndex(s => s.id === activeTabId) + 1)}/{sessions.length}
                    </span>
                    <ChevronDown size={14} className="text-slate-400 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStepSession(1)}
                    disabled={sessions.length <= 1}
                    className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border text-xs font-bold transition-colors ${
                      sessions.length > 1
                        ? 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer'
                        : 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed'
                    }`}
                    title="Peserta Berikutnya"
                    aria-label="Peserta Berikutnya"
                  >
                    <ChevronRight size={16} />
                  </button>

                  {/* Searchable Open-Tabs Quick Switcher Popover */}
                  {isSessionSwitcherOpen && (
                    <div className="absolute left-0 top-12 z-40 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-slate-200 shadow-xl p-3 space-y-2.5">
                      <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                        <span className="text-xs font-bold text-slate-900">
                          Pindah Cepat Tab Peserta ({sessions.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsSessionSwitcherOpen(false)}
                          className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {sessions.length > 3 && (
                        <div className="relative">
                          <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
                          <input
                            type="text"
                            value={sessionSwitcherSearch}
                            onChange={(e) => setSessionSwitcherSearch(e.target.value)}
                            placeholder="Cari nama peserta di tab aktif..."
                            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:border-[#96171B] outline-none"
                            autoFocus
                          />
                        </div>
                      )}

                      <div className="max-h-60 overflow-y-auto space-y-1">
                        {sessions
                          .filter((s) => {
                            if (!sessionSwitcherSearch.trim()) return true;
                            const nm = s.isManualName ? s.manualNameInput : s.namaKru;
                            return nm.toLowerCase().includes(sessionSwitcherSearch.toLowerCase());
                          })
                          .map((sess, sIdx) => {
                            const isAct = sess.id === activeTabId;
                            const nm = sess.isManualName
                              ? (sess.manualNameInput.trim() || `Peserta ${sIdx + 1}`)
                              : sess.namaKru;
                            const plc = getCandidatePlacement(nm);
                            return (
                              <button
                                key={sess.id}
                                type="button"
                                onClick={() => {
                                  setActiveTabId(sess.id);
                                  setIsSessionSwitcherOpen(false);
                                }}
                                className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  isAct
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-100'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="font-bold text-xs truncate">{nm}</div>
                                  <div className={`text-[10.5px] truncate ${isAct ? 'text-slate-300' : 'text-slate-500'}`}>
                                    {plc} · {sess.productNama}
                                  </div>
                                </div>
                                <div className="text-right shrink-0 font-mono tabular-nums text-[10.5px]">
                                  {sess.isTimerRunning ? (
                                    <span className={isAct ? 'text-amber-300 font-bold' : 'text-amber-700 font-bold'}>
                                      {formatTime(sess.timerSeconds)}
                                    </span>
                                  ) : sess.isSaved ? (
                                    <span className={isAct ? 'text-emerald-300' : 'text-emerald-700'}>Tersimpan</span>
                                  ) : (
                                    <span className={isAct ? 'text-slate-400' : 'text-slate-400'}>Siap</span>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right: Separated Safe Actions (Open Batch, Add Tab, Confirmed Close Active Tab) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setBatchCrewSearch('');
                      setBatchCrewFilter('ALL');
                      setBatchCrewModalOpen(true);
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Buka banyak kru sekaligus dari daftar batch"
                  >
                    <Users size={14} className="text-[#96171B]" />
                    <span>Buka Sekaligus</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCrewPickerMode('new_tab');
                      setCrewPickerSearch('');
                      setCrewPickerFilter('ALL');
                      setIsCrewPickerOpen(true);
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#96171B]/30 bg-red-50/50 text-[#96171B] hover:bg-red-50 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Tambah tab peserta baru"
                  >
                    <UserPlus size={14} />
                    <span>+ Tab Peserta</span>
                  </button>

                  {sessions.length > 1 && activeSession && (
                    <button
                      type="button"
                      onClick={(e) => handleCloseSession(activeSession.id, e)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Tutup tab peserta yang sedang aktif (dengan konfirmasi aman)"
                    >
                      <Trash2 size={13} />
                      <span className="hidden sm:inline">Tutup Tab</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Swipe-Safe Participant Tab Strip (ONLY switches active participant — NEVER deletes on tap/swipe!) */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                {sessions.map((sess, idx) => {
                  const isActive = sess.id === activeTabId;
                  const displayName = sess.isManualName
                    ? (sess.manualNameInput.trim() || `Peserta ${idx + 1}`)
                    : sess.namaKru;
                  const placement = getCandidatePlacement(displayName);
                  const doneCount = (sess.completedProducts || []).length;

                  return (
                    <button
                      key={sess.id}
                      type="button"
                      onClick={() => setActiveTabId(sess.id)}
                      className={`min-h-[48px] px-3.5 py-2 rounded-xl text-left transition-all border shrink-0 flex items-center gap-2.5 cursor-pointer select-none ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${
                          isActive
                            ? 'bg-[#96171B] text-white'
                            : sess.isTimerRunning
                            ? 'bg-amber-100 text-amber-800'
                            : sess.isSaved
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {sess.isSaved ? '✓' : idx + 1}
                      </span>

                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate max-w-[140px] flex items-center gap-1.5">
                          <span className="truncate">{displayName}</span>
                          {sess.isTimerRunning && (
                            <span className="font-mono tabular-nums text-[10px] text-amber-400 shrink-0">
                              {formatTime(sess.timerSeconds)}
                            </span>
                          )}
                        </div>
                        <div className={`text-[10.5px] truncate max-w-[150px] ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {placement} · {sess.productNama}
                          {doneCount > 0 ? ` (${doneCount} selesai)` : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Active Session Kru Selector & Safe SOP Product Queue */}
            {activeSession && (() => {
              const queue = activeSession.productQueue && activeSession.productQueue.length > 0
                ? activeSession.productQueue
                : [activeSession.productNama];
              const currentIdx = activeSession.currentProductIndex || 0;
              const activeDisplayName = activeSession.isManualName
                ? (activeSession.manualNameInput.trim() || 'Peserta Mandiri')
                : activeSession.namaKru;
              const activePlacement = getCandidatePlacement(activeDisplayName);

              return (
                <div className="pt-3.5 border-t border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
                  {/* Left: Upgraded Searchable Participant Selector Trigger */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    {!activeSession.isManualName ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCrewPickerMode('replace');
                          setCrewPickerSearch('');
                          setCrewPickerFilter('ALL');
                          setIsCrewPickerOpen(true);
                        }}
                        className="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#96171B]/50 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                        title="Klik untuk memilih atau mengganti peserta dari daftar searchable"
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#96171B] text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {(activeDisplayName || 'K')[0].toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-slate-900 truncate max-w-[180px] flex items-center gap-1.5">
                            <span className="truncate">{activeDisplayName}</span>
                            <ChevronDown size={13} className="text-slate-400 shrink-0" />
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                            <Store size={11} className="text-[#96171B] shrink-0" />
                            <span>Penempatan: <strong className="text-slate-700">{activePlacement}</strong></span>
                          </div>
                        </div>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={activeSession.manualNameInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateActiveSession({
                              manualNameInput: val,
                              namaKru: val.trim() || 'Peserta Mandiri',
                              outletCode: 'Kantor Lempongsari',
                            });
                          }}
                          placeholder="Ketik nama lengkap kru..."
                          className="min-h-[42px] px-3 py-1.5 rounded-xl border border-red-300 text-xs font-bold text-slate-800 bg-red-50/20 focus:border-[#96171B] outline-none"
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        updateActiveSession({
                          isManualName: !activeSession.isManualName,
                          manualNameInput: activeSession.isManualName ? '' : activeSession.namaKru,
                        });
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg text-[11px] text-[#96171B] font-semibold hover:bg-red-50 cursor-pointer transition-colors"
                    >
                      {activeSession.isManualName ? 'Pilih dari Daftar' : 'Ketik Manual'}
                    </button>
                  </div>

                  {/* Right: Active SOP Product, Quick Prev/Next & Safe Queue Switcher (ZERO inline X!) */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* Prominent Button: Pilih & Atur Menu SOP */}
                      <button
                        type="button"
                        onClick={() => {
                          setProductSearchQuery('');
                          setIsProductPickerOpen(true);
                        }}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#96171B] hover:bg-[#7D1216] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
                        title="Pilih, tambah paket preset, urutkan, atau hapus menu SOP"
                      >
                        <UtensilsCrossed size={14} />
                        <span>Pilih &amp; Atur Menu SOP</span>
                        <span className="text-[10.5px] bg-white/20 px-1.5 py-0.5 rounded-md font-mono tabular-nums">
                          {queue.length}
                        </span>
                      </button>

                      {/* Prev/Next Product Quick Buttons */}
                      {queue.length > 1 && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const prevIdx = (currentIdx - 1 + queue.length) % queue.length;
                              switchSessionProduct(queue[prevIdx], prevIdx);
                            }}
                            className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                            title="Menu Sebelumnya"
                            aria-label="Menu Sebelumnya"
                          >
                            <ChevronLeft size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextIdx = (currentIdx + 1) % queue.length;
                              switchSessionProduct(queue[nextIdx], nextIdx);
                            }}
                            className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                            title="Menu Berikutnya"
                            aria-label="Menu Berikutnya"
                          >
                            <ChevronRight size={15} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Swipe-Safe Product Queue Chips (ONLY switches active product — NEVER deletes on swipe!) */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 max-w-full">
                      {queue.map((prodName, pIdx) => {
                        const isCurrent = pIdx === currentIdx;
                        const completedRecord = (activeSession.completedProducts || []).find(cp => cp.productNama === prodName);
                        const isDone = !!completedRecord;

                        return (
                          <button
                            key={`${prodName}-${pIdx}`}
                            type="button"
                            onClick={() => switchSessionProduct(prodName, pIdx)}
                            className={`min-h-[38px] shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 border cursor-pointer select-none ${
                              isCurrent
                                ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                                : isDone
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                            }`}
                            title={`Beralih ke ${prodName}`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono tabular-nums ${
                                isCurrent
                                  ? 'bg-white/20 text-white'
                                  : isDone
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {isDone ? '✓' : pIdx + 1}
                            </span>
                            <span className="truncate max-w-[125px]">{prodName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* MAIN ASSESSMENT COCKPIT: BALANCED 5 : 7 SPLIT */}
          {activeSession && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* LEFT COLUMN: STOPWATCH SOS, KONTROL, PARAMETER TEKNIS & HASIL SKOR */}
              <div className="lg:col-span-5 space-y-5">
                {/* DIGITAL SOS STOPWATCH CARD */}
                <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E6E1DA] shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      <Clock size={14} className="text-[#96171B]" />
                      <span>Pengukuran Waktu Praktik (SOS)</span>
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Target: <strong className="text-slate-800">{(currentProductDef.stdDetik / 60).toFixed(1)} menit</strong> ({currentProductDef.stdDetik}s)
                    </span>
                  </div>

                  {/* Stopwatch Digits & Controls */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <span>Durasi Berjalan</span>
                          {activeSession.isTimerRunning && (
                            <span className="text-[9.5px] font-semibold text-emerald-700 normal-case tracking-normal">
                              • Aktif di latar belakang
                            </span>
                          )}
                        </span>
                        <div className="text-3xl sm:text-4xl font-black font-mono tabular-nums tracking-tight text-slate-900 mt-0.5">
                          {formatTime(activeSession.timerSeconds)}
                          <span className="text-xs font-normal text-slate-500 ml-1.5">
                            ({(activeSession.timerSeconds / 60).toFixed(1)} menit)
                          </span>
                        </div>
                      </div>

                      {/* Realtime Status Indicator */}
                      <div className="text-right">
                        {activeSession.timerSeconds === 0 ? (
                          <span className="text-[10.5px] font-semibold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded">
                            Belum dimulai
                          </span>
                        ) : activeSession.timerSeconds <= currentProductDef.stdDetik ? (
                          <span className="text-[10.5px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                            ✓ Memenuhi SOS
                          </span>
                        ) : activeSession.timerSeconds <= currentProductDef.stdDetik + 30 ? (
                          <span className="text-[10.5px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                            ⚠️ Deviasi +{activeSession.timerSeconds - currentProductDef.stdDetik}s
                          </span>
                        ) : (
                          <span className="text-[10.5px] font-bold text-rose-800 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                            ⛔ Overtime +{activeSession.timerSeconds - currentProductDef.stdDetik}s
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 rounded-full ${
                          activeSession.timerSeconds <= currentProductDef.stdDetik
                            ? 'bg-emerald-600'
                            : activeSession.timerSeconds <= currentProductDef.stdDetik + 30
                            ? 'bg-amber-500'
                            : 'bg-rose-600'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.round((activeSession.timerSeconds / currentProductDef.stdDetik) * 100))}%`,
                        }}
                      />
                    </div>

                    {/* Button Group */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const nowMs = Date.now();
                          const currProd = activeSession.productNama;
                          const currState = activeSession.productStates?.[currProd];
                          const nextRunning = !activeSession.isTimerRunning;
                          const timerFields = nextRunning
                            ? buildStartTimerFields(resolveLiveElapsedSeconds(activeSession, nowMs), nowMs)
                            : buildStopTimerFields(activeSession, nowMs);

                          const updatedSnapshot: ProductPracticeState = {
                            ...(currState || {
                              stepChecklist: activeChecklist,
                              knowledgeAnswers: activeSession.knowledgeAnswers,
                              skorKnowledge: activeSession.skorKnowledge,
                              suhuMinyakProbe: activeSession.suhuMinyakProbe,
                              gramaturAktual: activeSession.gramaturAktual,
                              catatanTrainer: activeSession.catatanTrainer,
                            }),
                            ...timerFields,
                          };
                          updateActiveSession({
                            ...timerFields,
                            productStates: {
                              ...(activeSession.productStates || {}),
                              [currProd]: updatedSnapshot,
                            },
                          });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer ${
                          activeSession.isTimerRunning
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-[#96171B] hover:bg-[#7A1216]'
                        }`}
                      >
                        {activeSession.isTimerRunning ? <Pause size={13} /> : <Play size={13} />}
                        <span>
                          {activeSession.isTimerRunning
                            ? 'Jeda'
                            : activeSession.timerSeconds > 0
                            ? 'Lanjut'
                            : 'Mulai'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={!activeSession.isTimerRunning && activeSession.timerSeconds === 0}
                        onClick={() => {
                          const nowMs = Date.now();
                          const currProd = activeSession.productNama;
                          const currState = activeSession.productStates?.[currProd];
                          const stoppedFields = buildStopTimerFields(activeSession, nowMs);

                          const updatedSnapshot: ProductPracticeState = {
                            ...(currState || {
                              stepChecklist: activeChecklist,
                              knowledgeAnswers: activeSession.knowledgeAnswers,
                              skorKnowledge: activeSession.skorKnowledge,
                              suhuMinyakProbe: activeSession.suhuMinyakProbe,
                              gramaturAktual: activeSession.gramaturAktual,
                              catatanTrainer: activeSession.catatanTrainer,
                            }),
                            ...stoppedFields,
                          };
                          updateActiveSession({
                            ...stoppedFields,
                            productStates: {
                              ...(activeSession.productStates || {}),
                              [currProd]: updatedSnapshot,
                            },
                          });
                          showToast(`Timer "${currProd}" selesai pada ${formatTime(stoppedFields.timerSeconds)}.`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        title="Hentikan timer dan kunci durasi selesai"
                      >
                        <Square size={11} className="fill-current" />
                        <span>Selesai</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nowMs = Date.now();
                          const currProd = activeSession.productNama;
                          const currState = activeSession.productStates?.[currProd];
                          const adjusted = buildAdjustTimerFields(currentProductDef.stdDetik, false, nowMs);
                          const updatedSnapshot: ProductPracticeState = {
                            ...(currState || {
                              stepChecklist: activeChecklist,
                              knowledgeAnswers: activeSession.knowledgeAnswers,
                              skorKnowledge: activeSession.skorKnowledge,
                              suhuMinyakProbe: activeSession.suhuMinyakProbe,
                              gramaturAktual: activeSession.gramaturAktual,
                              catatanTrainer: activeSession.catatanTrainer,
                            }),
                            ...adjusted,
                          };
                          updateActiveSession({
                            ...adjusted,
                            productStates: {
                              ...(activeSession.productStates || {}),
                              [currProd]: updatedSnapshot,
                            },
                          });
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                        title="Set tepat target"
                      >
                        Target ({(currentProductDef.stdDetik / 60).toFixed(1)}m)
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nowMs = Date.now();
                          const liveSec = resolveLiveElapsedSeconds(activeSession, nowMs);
                          const newSec = Math.max(0, liveSec + 30);
                          const adjusted = buildAdjustTimerFields(newSec, !!activeSession.isTimerRunning, nowMs);
                          const currProd = activeSession.productNama;
                          const currState = activeSession.productStates?.[currProd];
                          const updatedSnapshot: ProductPracticeState = {
                            ...(currState || {
                              stepChecklist: activeChecklist,
                              knowledgeAnswers: activeSession.knowledgeAnswers,
                              skorKnowledge: activeSession.skorKnowledge,
                              suhuMinyakProbe: activeSession.suhuMinyakProbe,
                              gramaturAktual: activeSession.gramaturAktual,
                              catatanTrainer: activeSession.catatanTrainer,
                            }),
                            ...adjusted,
                          };
                          updateActiveSession({
                            ...adjusted,
                            productStates: {
                              ...(activeSession.productStates || {}),
                              [currProd]: updatedSnapshot,
                            },
                          });
                        }}
                        className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-xs font-mono font-bold transition-colors cursor-pointer"
                      >
                        +30s
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nowMs = Date.now();
                          const liveSec = resolveLiveElapsedSeconds(activeSession, nowMs);
                          const newSec = Math.max(0, liveSec - 30);
                          const adjusted = buildAdjustTimerFields(newSec, !!activeSession.isTimerRunning, nowMs);
                          const currProd = activeSession.productNama;
                          const currState = activeSession.productStates?.[currProd];
                          const updatedSnapshot: ProductPracticeState = {
                            ...(currState || {
                              stepChecklist: activeChecklist,
                              knowledgeAnswers: activeSession.knowledgeAnswers,
                              skorKnowledge: activeSession.skorKnowledge,
                              suhuMinyakProbe: activeSession.suhuMinyakProbe,
                              gramaturAktual: activeSession.gramaturAktual,
                              catatanTrainer: activeSession.catatanTrainer,
                            }),
                            ...adjusted,
                          };
                          updateActiveSession({
                            ...adjusted,
                            productStates: {
                              ...(activeSession.productStates || {}),
                              [currProd]: updatedSnapshot,
                            },
                          });
                        }}
                        className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-xs font-mono font-bold transition-colors cursor-pointer"
                      >
                        -30s
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nowMs = Date.now();
                          const adjusted = buildAdjustTimerFields(0, false, nowMs);
                          const currProd = activeSession.productNama;
                          const currState = activeSession.productStates?.[currProd];
                          const updatedSnapshot: ProductPracticeState = {
                            ...(currState || {
                              stepChecklist: activeChecklist,
                              knowledgeAnswers: activeSession.knowledgeAnswers,
                              skorKnowledge: activeSession.skorKnowledge,
                              suhuMinyakProbe: activeSession.suhuMinyakProbe,
                              gramaturAktual: activeSession.gramaturAktual,
                              catatanTrainer: activeSession.catatanTrainer,
                            }),
                            ...adjusted,
                          };
                          updateActiveSession({
                            ...adjusted,
                            productStates: {
                              ...(activeSession.productStates || {}),
                              [currProd]: updatedSnapshot,
                            },
                          });
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-800 text-xs transition-colors cursor-pointer"
                        title="Reset stopwatch ke 0"
                      >
                        <RotateCcw size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Info Produk Gabungan / Gramatur (Tanpa Penilaian Suhu Minyak) */}
                  {currentProductDef.tipeProduk === 'gabungan' && currentProductDef.komponenProduk && currentProductDef.komponenProduk.length > 0 && (
                    <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-amber-950 text-[11px] uppercase tracking-wider">
                          Produk Gabungan ({currentProductDef.komponenProduk.length} Menu)
                        </span>
                        <span className="text-[10.5px] font-bold text-slate-700 font-mono">
                          {currentProductDef.station}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {currentProductDef.komponenProduk.map((item) => (
                          <span
                            key={item}
                            className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-[11px] font-semibold text-slate-800"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* LIVE COMPOSITE SCORING CARD */}
                <div className="p-5 sm:p-6 rounded-2xl bg-[#181411] text-white shadow-md space-y-4 border border-neutral-800">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <div>
                      <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider block">
                        SKOR KOMPOSIT AKTIF
                      </span>
                      <span className="text-xs font-bold text-white">
                        {activeSession.isManualName ? activeSession.manualNameInput : activeSession.namaKru}
                      </span>
                    </div>

                    <div className={`px-2 py-0.5 rounded text-[11px] font-bold border flex items-center gap-1 ${
                      calculatedScores.isKompetenMandiri
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : calculatedScores.isLulusKompeten
                        ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}>
                      {calculatedScores.isKompetenMandiri ? (
                        <>
                          <CheckCircle2 size={12} />
                          <span>LULUS MAHIR (GRADE A)</span>
                        </>
                      ) : calculatedScores.isLulusKompeten ? (
                        <>
                          <CheckCircle2 size={12} />
                          <span>LULUS KOMPETEN (≥70)</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle size={12} />
                          <span>REMEDIAL (&lt;70)</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between py-1 gap-3">
                    <div>
                      <div className="text-4xl font-black font-mono tabular-nums tracking-tight text-white">
                        {calculatedScores.skorAkhir}
                        <span className="text-sm font-normal text-slate-400 ml-1">/ 100</span>
                      </div>
                      <span className="text-[10.5px] text-slate-400">Standar Bobot 50/30/20 · KKM 70</span>
                    </div>

                    {/* 3-Pillar Breakdown (50 / 30 / 20) */}
                    <div className="space-y-1 text-[11px] font-mono tabular-nums text-slate-300 text-right">
                      <div>Prosedur (50%): <strong className="text-white">{calculatedScores.skorProsedur}</strong></div>
                      <div>Waktu SOS (30%): <strong className="text-white">{calculatedScores.skorWaktu}</strong></div>
                      <div>
                        Knowledge (20%):{' '}
                        <strong className={calculatedScores.knowledgeCappedByCritical ? 'text-amber-300' : 'text-white'}>
                          {calculatedScores.skorKnowledge}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Titik Kritis Warning */}
                  {calculatedScores.hasTitikKritisViolation && (
                    <div className="p-2.5 rounded-lg bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-start gap-2">
                      <ShieldAlert size={15} className="shrink-0 text-rose-400 mt-0.5" />
                      <span>
                        Pelanggaran Titik Kritis: Skor Prosedur &amp; Knowledge dibatasi maks. 60, Skor Akhir maks. 69 (Remedial otomatis).
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: SOP PROCEDURE CHECKLIST, KNOWLEDGE QUESTIONS & NOTES */}
              <div className="lg:col-span-7 space-y-5">
                {/* SOP CHECKLIST STEPS */}
                <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E6E1DA] shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-xs text-slate-800">
                        Langkah Prosedur SOP ({activeChecklist.length} Langkah)
                      </h3>
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-50 text-[#96171B] border border-rose-200">
                        {currentProductDef.nama}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const allChecked = activeChecklist.map(s => ({ ...s, tercapai: true }));
                          updateActiveSession({ stepChecklist: allChecked });
                        }}
                        className="text-[10.5px] font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                      >
                        ✓ Centang Semua
                      </button>
                      <span className="text-slate-300">|</span>
                      <span className="text-[10.5px] font-bold text-[#96171B] font-mono tabular-nums">
                        Bobot: 50%
                      </span>
                    </div>
                  </div>

                  {/* Scrollable Step Items Container */}
                  <div className="max-h-[380px] overflow-y-auto pr-1 space-y-2">
                    {activeChecklist.map((step) => (
                      <div
                        key={step.nomor}
                        onClick={() => handleToggleStep(step.nomor)}
                        className={`min-h-[48px] p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                          step.tercapai
                            ? 'bg-white border-slate-200 hover:border-emerald-300'
                            : 'bg-rose-50/50 border-rose-200'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                          step.tercapai
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white border-rose-300 text-transparent'
                        }`}>
                          <Check size={12} strokeWidth={3} />
                        </div>

                        <div className="flex-1 text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900 font-mono tabular-nums">#{step.nomor}</span>
                            {step.isKritis && (
                              <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                TITIK KRITIS
                              </span>
                            )}
                          </div>
                          <p className={`mt-0.5 leading-relaxed text-xs ${
                            step.tercapai ? 'text-slate-800' : 'text-rose-800 line-through'
                          }`}>
                            {step.langkah}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* KNOWLEDGE SOP LISAN QUESTIONS (20% — TERIKAT PROSEDUR & TITIK KRITIS) */}
                <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div>
                      <span className="font-bold text-slate-900 text-sm font-['Outfit'] block">
                        Knowledge SOP Terikat Prosedur (Bobot: 20%)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Tiap soal tersinkron ke langkah SOP produk; kegagalan titik kritis otomatis membatasi skor Knowledge ≤ 60.
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-mono tabular-nums font-bold text-[#96171B] block">
                        {calculatedScores.skorKnowledge} / 100
                      </span>
                      {calculatedScores.knowledgeCappedByCritical && (
                        <span className="text-[10px] font-semibold text-rose-700">
                          Dibatasi ≤60 (awal {calculatedScores.skorKnowledgeAwal})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-0.5">
                    {calculatedScores.linkedQuestions.map((lq) => {
                      const isPassed = activeSession.knowledgeAnswers[lq.index] ?? true;
                      return (
                        <div
                          key={lq.index}
                          className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                            lq.linkedStepFailed
                              ? 'border-rose-200 bg-rose-50/40'
                              : 'border-slate-200 bg-slate-50/70'
                          }`}
                        >
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap text-[10.5px]">
                              {lq.linkedStepNomor !== null && (
                                <span
                                  className={`font-semibold ${
                                    lq.linkedStepFailed
                                      ? 'text-rose-700'
                                      : lq.isLinkedKritis
                                      ? 'text-amber-800'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  Sinkron Langkah #{lq.linkedStepNomor}
                                  {lq.isLinkedKritis ? ' · Titik Kritis' : ''}
                                  {lq.linkedStepFailed ? ' · Belum Tercapai di Praktik' : ''}
                                </span>
                              )}
                            </div>
                            <span className="font-semibold text-slate-900 text-xs block leading-snug">
                              {lq.index + 1}. {lq.tanya}
                            </span>
                            <span className="text-[11px] text-slate-600 block leading-snug">
                              Kunci SOP: {lq.kunci}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleKnowledgeQuestion(lq.index, true)}
                              className={`min-h-[44px] sm:min-h-[34px] flex-1 sm:flex-none px-3.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                                isPassed
                                  ? 'bg-emerald-600 text-white shadow-2xs'
                                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              ✓ Paham
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleKnowledgeQuestion(lq.index, false)}
                              className={`min-h-[44px] sm:min-h-[34px] flex-1 sm:flex-none px-3.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                                !isPassed
                                  ? 'bg-rose-600 text-white shadow-2xs'
                                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              ✕ Belum
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* CATATAN TRAINER: KEBERSIHAN, KERJASAMA & EVALUASI UMUM (NON-NILAI) */}
                <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4 text-xs">
                  <div className="pb-2.5 border-b border-slate-100">
                    <h3 className="font-['Outfit'] font-bold text-sm text-slate-900">
                      Catatan Trainer
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Catatan kebersihan dan kerjasama hanya untuk pegangan trainer, tidak memengaruhi nilai akhir 50/30/20.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="font-semibold text-slate-700 text-xs block mb-1.5">
                        Kebersihan Meja &amp; Alat (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={activeSession.catatanKebersihan || ''}
                        onChange={(e) => updateActiveSession({ catatanKebersihan: e.target.value })}
                        placeholder="Contoh: Meja rapi, alat masak bersih, seragam dan celemek lengkap..."
                        className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#96171B] resize-y"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 text-xs block mb-1.5">
                        Kerjasama Tim di {currentProductDef.station} (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={activeSession.catatanKerjasama || ''}
                        onChange={(e) => updateActiveSession({ catatanKerjasama: e.target.value })}
                        placeholder="Contoh: Kompak dengan rekan, saling bantu saat ramai, koordinasi lancar..."
                        className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#96171B] resize-y"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 text-xs block mb-1.5">
                      Catatan Evaluasi Menu ({currentProductDef.nama})
                    </label>
                    <textarea
                      value={activeSession.catatanTrainer || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        const pNotes = { ...(activeSession.productNotes || {}) };
                        pNotes[activeSession.productNama] = val;
                        updateActiveSession({
                          catatanTrainer: val,
                          productNotes: pNotes,
                        });
                      }}
                      placeholder={`Tulis saran atau catatan khusus untuk praktik ${currentProductDef.nama}...`}
                      rows={2}
                      className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#96171B] resize-y"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DOCKED STICKY BOTTOM ACTION BAR (ERGONOMIC SINGLE-SCREEN SAVE) */}
          {activeSession && (() => {
            const queue = activeSession.productQueue && activeSession.productQueue.length > 0
              ? activeSession.productQueue
              : [activeSession.productNama];
            const currentIdx = activeSession.currentProductIndex || 0;
            const hasNext = (currentIdx + 1) < queue.length;
            const effName = activeSession.isManualName
              ? (activeSession.manualNameInput.trim() || 'Peserta')
              : activeSession.namaKru;
            const placement = getCandidatePlacement(effName);

            return (
              <div className="sticky bottom-16 md:bottom-2 z-30 bg-white/95 backdrop-blur-md border border-slate-200 py-3 px-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md rounded-2xl">
                {/* Left: Summary of active evaluation */}
                <div className="flex items-center gap-2 text-xs flex-wrap">
                  <span className="font-bold text-slate-900">{effName}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600">{placement}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-bold text-[#96171B]">{currentProductDef.nama}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    Skor {calculatedScores.skorAkhir} ({calculatedScores.statusKelulusan})
                  </span>
                </div>

                {/* Right: Action Buttons */}
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleSaveAssessment}
                    className="min-h-[44px] sm:min-h-[38px] flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs transition-colors cursor-pointer"
                    title="Simpan menu ini saja tanpa berpindah"
                  >
                    Simpan Menu
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveAndAdvanceProduct}
                    className="min-h-[44px] sm:min-h-[38px] flex-1 sm:flex-none px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 size={15} />
                    <span>
                      {hasNext ? 'Simpan & Lanjut' : 'Simpan & Selesai'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const finalPenilai = isCustomPenilai ? (customPenilai.trim() || 'Haikal') : namaPenilai;
                      const recordToExport: PenilaianPraktikOnboardingProduk = {
                        id: `prak-${Date.now()}`,
                        tanggal: tanggalUji,
                        batch_id: selectedBatchId !== 'ALL' ? selectedBatchId : '',
                        nama_batch: selectedBatchId !== 'ALL' ? (batches.find(b => b.id === selectedBatchId)?.nama_batch || '') : '',
                        kode_outlet: activeSession.outletCode,
                        kru_id: activeSession.isManualName ? `manual-${Date.now()}` : activeSession.kruId,
                        nama_kru: effName,
                        divisi: currentProductDef.divisi,
                        day: activeSession.day,
                        batch_name: activeSession.batch,
                        station: currentProductDef.station,
                        station_label: currentProductDef.station,
                        produk_nama: activeSession.productNama,
                        tipe_produk: currentProductDef.tipeProduk || 'satuan',
                        produk_gabungan_items: currentProductDef.komponenProduk,
                        waktu_detik: resolveLiveElapsedSeconds(activeSession),
                        target_detik: currentProductDef.stdDetik,
                        suhu_minyak_aktual: 0,
                        gramatur_aktual: currentProductDef.requiresGramatur ? activeSession.gramaturAktual : 0,
                        skor_prosedur: calculatedScores.skorProsedur,
                        skor_waktu: calculatedScores.skorWaktu,
                        skor_knowledge: calculatedScores.skorKnowledge,
                        skor_akhir: calculatedScores.skorAkhir,
                        status: calculatedScores.statusKelulusan,
                        gagal_titik_kritis: calculatedScores.hasTitikKritisViolation,
                        titik_kritis_gagal_detail: calculatedScores.failedCriticalPoints,
                        penilai_nama: finalPenilai,
                        catatan: activeSession.catatanTrainer || (calculatedScores.isKompetenMandiri ? 'Praktik sangat rapi dan sesuai SOP.' : 'Dibutuhkan pendampingan lanjutan.'),
                        catatan_kebersihan: activeSession.catatanKebersihan || undefined,
                        catatan_kerjasama: activeSession.catatanKerjasama || undefined,
                        checklist_langkah: (activeChecklist || []).map(s => ({
                          nomor: s.nomor,
                          langkah: s.langkah,
                          tercapai: !!s.tercapai,
                        })),
                        created_at: new Date().toISOString(),
                      };
                      exportPenilaianPraktikProdukPDF(recordToExport);
                    }}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                    title="Unduh PDF Lembar Evaluasi Resmi"
                  >
                    <Download size={15} />
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ===================================================================
          SUB-TAB 2: REKAPITULASI NILAI PRAKTIK ONBOARDING (50/30/20 + CATATAN TRAINER)
          =================================================================== */}
      {activeSubTab === 'riwayat' && (
        <div className="w-full space-y-5">
          {/* Header Card */}
          <div className="p-6 rounded-2xl bg-white border border-[#E6E1DA] shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E6E1DA] pb-4">
              <div>
                <span className="text-[11px] font-bold text-[#96171B] uppercase tracking-wider block">
                  Rekapitulasi Evaluasi Kru · Standar Bobot 50/30/20 · KKM 70
                </span>
                <h3 className="text-lg font-black text-[#181411] tracking-tight mt-0.5">
                  Rekapitulasi Nilai Praktik Produk (Station 1 &amp; Station 2)
                </h3>
                <p className="text-xs text-[#645D55] mt-1 leading-relaxed">
                  Menampilkan hasil penilaian Prosedur Kerja (50%), Waktu SOS (30%), dan Knowledge SOP (20%) untuk produk satuan maupun gabungan, disertai catatan kebersihan &amp; kerjasama dari trainer.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const docUrl = getSavedGoogleSheetDocUrl();
                    if (docUrl) {
                      window.open(docUrl, '_blank');
                    } else {
                      setIsSheetLinkModalOpen(true);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
                  title="Buka Spreadsheet di Google Drive Anda"
                >
                  <FileSpreadsheet size={14} className="text-emerald-100" />
                  <span>Buka Google Sheet ↗</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsSheetLinkModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-[#E6E1DA] text-xs font-bold text-[#645D55] hover:text-[#181411] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  title="Tautkan file Google Sheet & Webhook Apps Script"
                >
                  <ExternalLink size={13} className="text-[#96171B]" />
                  <span>Link & Pengaturan Sheet</span>
                </button>

                <button
                  type="button"
                  onClick={() => exportPenilaianToCSV(filteredHistoryList)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E6E1DA] text-xs font-bold text-[#181411] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <Download size={14} className="text-[#96171B]" />
                  <span>Ekspor CSV / Excel</span>
                </button>

                <button
                  type="button"
                  onClick={handleSyncAllToGoogleSheets}
                  disabled={isSyncingAllSheets}
                  className="px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                  title="Kirim seluruh riwayat ke Webhook Google Sheets sekarang"
                >
                  <RefreshCw size={14} className={isSyncingAllSheets ? 'animate-spin' : ''} />
                  <span>{isSyncingAllSheets ? 'Menyinkronkan...' : 'Sinkron Google Sheet'}</span>
                </button>
              </div>
            </div>

            {/* Summary KPI Statistics */}
            {(() => {
              const total = filteredHistoryList.length;
              const sumScores = filteredHistoryList.reduce((acc, curr) => acc + curr.skor_akhir, 0);
              const avgScore = total > 0 ? (sumScores / total).toFixed(1) : '0';
              const passedCount = filteredHistoryList.filter(item => item.skor_akhir >= 70 && !item.gagal_titik_kritis).length;
              const passPct = total > 0 ? Math.round((passedCount / total) * 100) : 0;
              const gradeACount = filteredHistoryList.filter(item => item.skor_akhir >= 85 && !item.gagal_titik_kritis).length;
              const remedialCount = filteredHistoryList.filter(item => item.skor_akhir < 70 || item.gagal_titik_kritis).length;

              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1DA]">
                    <span className="text-[10px] font-bold text-[#645D55] uppercase block">Total Sesi Ujian</span>
                    <span className="text-2xl font-black text-[#181411] font-mono mt-0.5 block">{total}</span>
                    <span className="text-[10px] text-[#645D55]">Observasi Lapangan</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                    <span className="text-[10px] font-bold text-amber-900 uppercase block">Rata-rata Komposit</span>
                    <span className="text-2xl font-black text-[#96171B] font-mono mt-0.5 block">{avgScore}</span>
                    <span className="text-[10px] text-amber-800">Skor 50/30/20 (KKM 70)</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase block">Kelulusan (≥70)</span>
                    <span className="text-2xl font-black text-emerald-900 font-mono mt-0.5 block">
                      {passPct}%
                    </span>
                    <span className="text-[10px] text-emerald-700">{passedCount} lulus ({gradeACount} Grade A)</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200">
                    <span className="text-[10px] font-bold text-rose-800 uppercase block">Remedial Kritis</span>
                    <span className="text-2xl font-black text-rose-900 font-mono mt-0.5 block">{remedialCount}</span>
                    <span className="text-[10px] text-rose-700">&lt; 70 atau titik kritis</span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Table Card with Filter & Search */}
          <div className="p-6 rounded-2xl bg-white border border-[#E6E1DA] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E1DA] pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <FileText size={18} className="text-[#96171B]" />
                <h4 className="font-bold text-sm text-[#181411]">
                  Data Observasi ({filteredHistoryList.length} Catatan)
                </h4>
                {historyBatchFilter !== 'ALL' && (
                  <span className="text-[11px] font-semibold text-[#96171B]">
                    • {batches.find(b => b.id === historyBatchFilter)?.nama_batch || historyBatchFilter}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {/* Search */}
                <div className="relative">
                  <input
                    type="text"
                    value={historySearchQuery}
                    onChange={(e) => setHistorySearchQuery(e.target.value)}
                    placeholder="Cari kru / produk..."
                    className="p-2 pl-7 rounded-lg border border-[#E6E1DA] text-xs font-semibold bg-[#FAF8F5] focus:bg-white focus:border-[#96171B] w-40 sm:w-52"
                  />
                  <Search size={13} className="absolute left-2.5 top-3 text-neutral-400" />
                </div>

                {/* Filter Batch (Tersinkronisasi dengan pilihan Batch di atas halaman) */}
                <select
                  value={historyBatchFilter}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setHistoryBatchFilter(nextVal);
                    setSelectedBatchId(nextVal);
                  }}
                  className="p-2 rounded-lg border border-[#E6E1DA] text-xs font-semibold bg-white focus:border-[#96171B]"
                >
                  <option value="ALL">Semua Batch</option>
                  {batches.map(b => (
                    <option key={b.id} value={b.id}>{b.nomor_batch} - {b.nama_batch}</option>
                  ))}
                </select>

                {/* Filter Status */}
                <select
                  value={historyStatusFilter}
                  onChange={(e) => setHistoryStatusFilter(e.target.value)}
                  className="p-2 rounded-lg border border-[#E6E1DA] text-xs font-semibold bg-white focus:border-[#96171B]"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="GRADE_A">Grade A (Mahir ≥85)</option>
                  <option value="GRADE_B">Grade B (Kompeten 70-84.9)</option>
                  <option value="REMEDIAL">Remedial (&lt;70 / Kritis)</option>
                </select>
              </div>
            </div>

            {/* Mobile Responsive Card List (< md) */}
            <div className="md:hidden space-y-3">
              {filteredHistoryList.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                  Belum ada riwayat penilaian praktik yang cocok dengan filter.
                </div>
              ) : (
                filteredHistoryList.map((item) => {
                  const comp = computeComposite503020(
                    item.skor_prosedur ?? item.skor_langkah_sop ?? item.skor_akhir,
                    item.skor_waktu ?? 85,
                    item.skor_knowledge ?? 85,
                    Boolean(item.gagal_titik_kritis)
                  );
                  const isGradeA = comp.skorAkhir >= 85 && !item.gagal_titik_kritis;
                  const isPass = comp.skorAkhir >= 70 && !item.gagal_titik_kritis;

                  return (
                    <div key={item.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h5 className="font-bold text-sm text-slate-900 truncate">{item.nama_kru}</h5>
                          <p className="text-[11px] text-slate-500">
                            {getFullOutletName(item.outlet_penempatan || item.nama_outlet || item.kode_outlet)} · {item.tanggal}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-lg font-black font-mono tabular-nums text-[#96171B] block leading-none">
                            {comp.skorAkhir}
                          </span>
                          <span
                            className={`text-[10px] font-bold ${
                              isGradeA ? 'text-emerald-700' : isPass ? 'text-sky-700' : 'text-rose-700'
                            }`}
                          >
                            {isGradeA ? 'Grade A' : isPass ? 'Kompeten' : 'Remedial'}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs text-slate-700 font-semibold flex items-center flex-wrap gap-1.5">
                        <span>{item.produk_nama}</span>
                        {item.tipe_produk === 'gabungan' && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9.5px] font-bold">Gabungan</span>
                        )}
                        <span className="font-normal text-slate-500 font-mono tabular-nums">
                          ({formatDecimalMinutes(item.waktu_detik)} / {formatDecimalMinutes(item.target_detik)})
                        </span>
                      </div>
                      {(item.catatan_kebersihan || item.catatan_kerjasama) && (
                        <div className="text-[11px] text-slate-600 bg-amber-50/50 border border-amber-100 rounded-lg px-2.5 py-1.5 space-y-0.5">
                          {item.catatan_kebersihan && (
                            <p><strong className="text-emerald-800">Kebersihan:</strong> {item.catatan_kebersihan}</p>
                          )}
                          {item.catatan_kerjasama && (
                            <p><strong className="text-blue-800">Kerjasama:</strong> {item.catatan_kerjasama}</p>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-2 rounded-lg border border-slate-100 text-[11px] font-mono tabular-nums">
                        <div>
                          <span className="text-[9.5px] text-slate-500 block font-sans">Prosedur 50%</span>
                          <strong className="text-slate-900">{comp.skorProsedur}</strong>
                        </div>
                        <div>
                          <span className="text-[9.5px] text-slate-500 block font-sans">Waktu 30%</span>
                          <strong className="text-slate-900">{comp.skorWaktu}</strong>
                        </div>
                        <div>
                          <span className="text-[9.5px] text-slate-500 block font-sans">Know 20%</span>
                          <strong className="text-slate-900">{comp.skorKnowledge}</strong>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <span className="text-[11px] text-slate-500">Penilai: {item.penilai_nama || 'Trainer'}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => exportPenilaianPraktikProdukPDF(item)}
                            className="min-h-[40px] px-3 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Download size={13} />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDeleteHistoryModal(item)}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-rose-200 text-rose-600 cursor-pointer"
                            title="Hapus rekaman"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Dense Data Table (>= md) */}
            <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600 uppercase text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="p-3">Tanggal &amp; Penilai</th>
                    <th className="p-3">Peserta Kru &amp; Batch</th>
                    <th className="p-3">Outlet &amp; Station</th>
                    <th className="p-3">Produk SOP &amp; Waktu</th>
                    <th className="p-3 text-center">Prosedur (50%)</th>
                    <th className="p-3 text-center">Waktu (30%) · Know (20%)</th>
                    <th className="p-3 text-center bg-red-50/50 text-[#96171B]">Skor Akhir</th>
                    <th className="p-3 text-center">Status Kelulusan</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredHistoryList.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-500">
                        Belum ada riwayat penilaian praktik yang cocok dengan filter.
                      </td>
                    </tr>
                  ) : (
                    filteredHistoryList.map((item) => {
                      const comp = computeComposite503020(
                        item.skor_prosedur ?? item.skor_langkah_sop ?? item.skor_akhir,
                        item.skor_waktu ?? 85,
                        item.skor_knowledge ?? 85,
                        Boolean(item.gagal_titik_kritis)
                      );
                      const isGradeA = comp.skorAkhir >= 85 && !item.gagal_titik_kritis;
                      const isPass = comp.skorAkhir >= 70 && !item.gagal_titik_kritis;

                      return (
                        <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3">
                            <span className="font-bold text-slate-900 font-mono tabular-nums block">{item.tanggal}</span>
                            <span className="text-[10.5px] text-slate-500">{item.penilai_nama}</span>
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-slate-900 block">{item.nama_kru}</span>
                            <span className="text-[10.5px] text-slate-500">{item.nama_batch || 'Onboarding'}</span>
                          </td>
                          <td className="p-3">
                            <span className="font-semibold text-slate-900 block">{getFullOutletName(item.outlet_penempatan || item.nama_outlet || item.kode_outlet)}</span>
                            <span className="text-[10.5px] text-slate-500">{item.station_label || item.station}</span>
                          </td>
                          <td className="p-3">
                            <span className="font-semibold text-slate-900 flex items-center gap-1.5 flex-wrap">
                              <span>{item.produk_nama}</span>
                              {item.tipe_produk === 'gabungan' && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9.5px] font-bold">Gabungan</span>
                              )}
                            </span>
                            <span className="text-[10.5px] font-mono tabular-nums text-slate-500 block">
                              {formatDecimalMinutes(item.waktu_detik)} / {formatDecimalMinutes(item.target_detik)}
                            </span>
                            {(item.catatan_kebersihan || item.catatan_kerjasama) && (
                              <span className="text-[10px] text-slate-600 block mt-0.5 truncate max-w-[240px]" title={[item.catatan_kebersihan && `Kebersihan: ${item.catatan_kebersihan}`, item.catatan_kerjasama && `Kerjasama: ${item.catatan_kerjasama}`].filter(Boolean).join(' | ')}>
                                {[item.catatan_kebersihan && `Kebersihan: ${item.catatan_kebersihan}`, item.catatan_kerjasama && `Tim: ${item.catatan_kerjasama}`].filter(Boolean).join(' · ')}
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center font-mono tabular-nums">
                            <span className="font-bold text-slate-900 block">{comp.skorProsedur}</span>
                            <span className="text-[10px] text-slate-500">×50%</span>
                          </td>
                          <td className="p-3 text-center font-mono tabular-nums">
                            <span className="font-bold text-slate-900 block">
                              W {comp.skorWaktu} · K {comp.skorKnowledge}
                            </span>
                            <span className="text-[10px] text-slate-500">30% · 20%</span>
                          </td>
                          <td className="p-3 text-center font-mono tabular-nums bg-red-50/30">
                            <span className="font-black text-sm text-[#96171B] block">{comp.skorAkhir}</span>
                            {item.gagal_titik_kritis && (
                              <span className="text-[9.5px] font-bold text-rose-700 block">Titik Kritis</span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                              isGradeA
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : isPass
                                ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                : 'bg-rose-50 text-rose-800 border border-rose-200'
                            }`}>
                              {comp.statusKelulusan}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => exportPenilaianPraktikProdukPDF(item)}
                                className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                title="Unduh Lembar Evaluasi PDF"
                              >
                                <Download size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenDeleteHistoryModal(item)}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Hapus rekaman evaluasi"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {(activeSubTab === 'jobdesk' || activeSubTab === 'tim') && (
        <TrainerNotesTab
          candidateKrus={candidateKrus}
          kruList={kruList}
          selectedSikapKruId={selectedSikapKruId}
          setSelectedSikapKruId={setSelectedSikapKruId}
          formSikapStation={formSikapStation}
          setFormSikapStation={setFormSikapStation}
          formCatatanSikap={formCatatanSikap}
          setFormCatatanSikap={setFormCatatanSikap}
          handleSaveSikapKru={handleSaveSikapKru}
          handleOpenDeleteSikapModal={handleOpenDeleteSikapModal}
          filteredSikapList={filteredSikapList}
          selectedTimStation={selectedTimStation}
          setSelectedTimStation={setSelectedTimStation}
          selectedTimKruIds={selectedTimKruIds}
          setSelectedTimKruIds={setSelectedTimKruIds}
          timCatatan={timCatatan}
          setTimCatatan={setTimCatatan}
          handleSavePenilaianTim={handleSavePenilaianTim}
          handleDeletePenilaianTim={handleDeletePenilaianTim}
          filteredTimList={filteredTimList}
          filteredHistoryList={filteredHistoryList}
        />
      )}

      {/* ===================================================================
          SUB-TAB 3: MONITORING 12 PESERTA & 7 KRITERIA OBJEKTIF (KKM 75)
          Sesuai Dokumen Master HARA Halaman 5 & 6
          =================================================================== */}
      {/* ===================================================================
          SUB-TAB: ANALITIK KINERJA ONBOARDING PER OUTLET PENEMPATAN
          TC: Kantor Lempongsari • Evaluasi 12 Kru ke 12 Outlet Penempatan
          =================================================================== */}
      {activeSubTab === 'analitik_outlet' && (() => {
        // Ambil kandidat secara dinamis berdasarkan batch yang aktif (atau candidateKrus)
        const candidatesToAnalyze = candidateKrus.length > 0
          ? candidateKrus.map(c => {
              const realOutlet = resolveRealOutletName((c as any).outlet_penempatan || c.kode_outlet || 'Kantor Lempongsari');
              return {
                id: c.id,
                nama: c.nama_kru,
                outlet: realOutlet === 'Kantor Lempongsari' && (c as any).outlet_penempatan ? resolveRealOutletName((c as any).outlet_penempatan) : realOutlet,
                defaultTeknis: 85,
                default5S: 88,
                defaultTim: 86
              };
            })
          : [
              { id: 'kru-ob-1101', nama: 'Achmad Luthfi Khakim', outlet: 'Kertek', defaultTeknis: 86, default5S: 88, defaultTim: 86 },
              { id: 'kru-ob-1102', nama: 'Maulida Mega', outlet: 'Borobudur', defaultTeknis: 88, default5S: 90, defaultTim: 88 },
              { id: 'kru-ob-1103', nama: 'Lulu Hidayati', outlet: 'RSI', defaultTeknis: 85, default5S: 88, defaultTim: 86 },
              { id: 'kru-ob-1104', nama: 'Muhammad Kelvin Febrianto', outlet: 'RSI', defaultTeknis: 85, default5S: 88, defaultTim: 86 },
              { id: 'kru-ob-1105', nama: 'Anisyatul Azizah', outlet: 'Magelang Tidar', defaultTeknis: 87, default5S: 90, defaultTim: 88 },
              { id: 'kru-ob-1106', nama: 'Elva Rahmawati', outlet: 'Jakal 13', defaultTeknis: 84, default5S: 86, defaultTim: 85 },
              { id: 'kru-ob-1107', nama: 'Difa Safitri', outlet: 'Mobile Outlet', defaultTeknis: 88, default5S: 90, defaultTim: 90 },
              { id: 'kru-ob-1108', nama: 'Hilda Nur Mafitiyas', outlet: 'Jl Wonosari', defaultTeknis: 86, default5S: 88, defaultTim: 86 },
              { id: 'kru-ob-1109', nama: 'Arifatul Kurniasih New', outlet: 'Jl Parangtritis', defaultTeknis: 85, default5S: 87, defaultTim: 86 },
              { id: 'kru-ob-1110', nama: 'Reval Arfinza Putra New', outlet: 'Jl Parangtritis', defaultTeknis: 86, default5S: 88, defaultTim: 87 },
              { id: 'kru-ob-1111', nama: 'Iqfantri Mae Dinar', outlet: 'Event : Jl Parangtritis', defaultTeknis: 88, default5S: 89, defaultTim: 88 },
              { id: 'kru-ob-1112', nama: 'Farelyno Mahesa Nugroho New', outlet: 'Mobile Outlet', defaultTeknis: 85, default5S: 88, defaultTim: 86 },
              { id: 'kru-ob-1113', nama: 'Imron Irsyadi New', outlet: 'Ronggolawe', defaultTeknis: 87, default5S: 89, defaultTim: 88 },
              { id: 'kru-ob-1114', nama: 'Teadora Mayca Syilvina Sebastian New', outlet: 'Mobile Outlet', defaultTeknis: 86, default5S: 88, defaultTim: 86 },
            ];

        // Hitung metrik riil dari historyList untuk setiap kandidat
        const outletRows = candidatesToAnalyze.map(c => {
          const cNameLower = c.nama.toLowerCase();
          const matched = historyList.filter(h => {
            if (!matchesSelectedBatch(h, selectedBatchId, batches)) return false;
            const hName = (h.nama_kru || '').toLowerCase();
            return h.kru_id === c.id || hName.includes(cNameLower) || cNameLower.includes(hName);
          });

          const totalUji = matched.length;
          const avgProsedur = totalUji > 0
            ? Math.round(matched.reduce((acc, curr) => acc + (curr.skor_prosedur ?? curr.skor_langkah_sop ?? curr.skor_akhir ?? 0), 0) / totalUji)
            : 0;
          const avgWaktu = totalUji > 0
            ? Math.round(matched.reduce((acc, curr) => acc + (curr.skor_waktu ?? curr.skor_kecepatan ?? 0), 0) / totalUji)
            : 0;
          const avgKnowledge = totalUji > 0
            ? Math.round(matched.reduce((acc, curr) => acc + (curr.skor_knowledge ?? 0), 0) / totalUji)
            : 0;

          const sosPass = totalUji > 0
            ? matched.filter(m => (m.waktu_detik ?? m.durasi_detik ?? 0) <= (m.target_detik ?? m.standar_durasi_detik ?? 9999)).length
            : 0;
          const sosPct = totalUji > 0 ? Math.round((sosPass / totalUji) * 100) : 0;

          const skorKomposit = totalUji > 0
            ? Math.round(matched.reduce((acc, curr) => acc + (curr.skor_akhir || 0), 0) / totalUji)
            : 0;
          const isOke = totalUji > 0 && skorKomposit >= 70;

          const latestTrainerNote =
            matched.find((m) => m.catatan_kebersihan || m.catatan_kerjasama)?.catatan_kebersihan ||
            matched.find((m) => m.catatan_kerjasama)?.catatan_kerjasama ||
            sikapList.find((s) => (s.nama_kru || '').toLowerCase().includes(cNameLower))?.catatan ||
            '';

          return {
            ...c,
            lokasiTC: 'Kantor Lempongsari',
            totalUji,
            avgTeknis: avgProsedur,
            avg5S: avgWaktu,
            avgTim: avgKnowledge,
            sosPct,
            skorKomposit,
            isOke,
            latestTrainerNote,
            statusLabel: totalUji === 0 ? 'BELUM DIUJI' : isOke ? 'OKE • SIAP OPERASIONAL' : 'KURANG • BUTUH SUPERVISI',
            rekomendasi: latestTrainerNote
              ? `Catatan Trainer: ${latestTrainerNote}`
              : totalUji === 0
              ? 'Belum ada sesi praktik tercatat pada batch ini.'
              : isOke
              ? (skorKomposit >= 85
                  ? 'Performa sangat baik. Prosedur kerja, waktu, dan pemahaman SOP sudah memenuhi standar untuk bekerja mandiri.'
                  : 'Lulus KKM 70. Disarankan pendampingan ringan pada awal shift di outlet penempatan.')
              : 'Nilai masih di bawah KKM 70. Perlu latihan ulang dan review langkah SOP utama.'
          };
        });

        // Metrik Ringkasan (hanya hitung rata-rata dari peserta yang sudah diuji)
        const totalOutlet = outletRows.length;
        const evaluatedRows = outletRows.filter(r => r.totalUji > 0);
        const totalOke = evaluatedRows.filter(r => r.isOke).length;
        const totalKurang = evaluatedRows.length - totalOke;
        const rataRataKomposit = evaluatedRows.length > 0
          ? Math.round(evaluatedRows.reduce((acc, r) => acc + r.skorKomposit, 0) / evaluatedRows.length)
          : 0;

        // Filter rows
        const filteredOutletRows = outletRows.filter(row => {
          if (outletFilterStatus === 'OK' && !row.isOke) return false;
          if (outletFilterStatus === 'NEED_SUPERVISION' && row.isOke) return false;
          if (outletSearchQuery.trim()) {
            const q = outletSearchQuery.toLowerCase();
            const matchOutlet = row.outlet.toLowerCase().includes(q);
            const matchNama = row.nama.toLowerCase().includes(q);
            const matchStatus = row.statusLabel.toLowerCase().includes(q);
            if (!matchOutlet && !matchNama && !matchStatus) return false;
          }
          return true;
        });

        // Handler Ekspor CSV
        const handleExportAnalitikCSV = () => {
          const headers = [
            'No',
            'Nama Kru Onboarding',
            'Lokasi Pelatihan (TC)',
            'Outlet Penempatan',
            'Total Uji SOP',
            'Rata-rata Prosedur (50%)',
            'Rata-rata Waktu SOS (30%)',
            'Rata-rata Knowledge (20%)',
            'Kepatuhan Waktu SOS (%)',
            'Skor Akhir 50/30/20 (KKM 70)',
            'Status Kesiapan Outlet',
            'Catatan Trainer (Kebersihan & Kerjasama)'
          ];

          const rows = outletRows.map((r, idx) => [
            idx + 1,
            `"${r.nama}"`,
            `"${r.lokasiTC}"`,
            `"${r.outlet}"`,
            r.totalUji,
            r.avgTeknis,
            r.avg5S,
            r.avgTim,
            `"${r.sosPct}%"`,
            r.skorKomposit,
            `"${r.statusLabel}"`,
            `"${r.rekomendasi.replace(/"/g, '""')}"`
          ]);

          const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\r\n');
          const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.setAttribute('href', url);
          link.setAttribute('download', `analitik_onboarding_outlet_penempatan_${new Date().toISOString().split('T')[0]}.csv`);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          showToast('File analitik outlet penempatan berhasil diekspor!');
        };

        const handleStartAssessmentForCandidate = (cand: typeof candidatesToAnalyze[0]) => {
          const existingSession = sessions.find(s => s.kruId === cand.id || s.namaKru.toLowerCase().includes(cand.nama.toLowerCase()));
          if (existingSession) {
            setActiveTabId(existingSession.id);
          } else {
            const foundKru = candidateKrus.find(k => k.id === cand.id) || kruList.find(k => k.id === cand.id) || {
              id: cand.id,
              nama_kru: cand.nama,
              kode_outlet: 'Kantor Lempongsari',
              outlet_penempatan: cand.outlet,
              lokasi_tc: 'Kantor Lempongsari',
              divisi: 'Kitchen' as Division
            };
            const newSess = createNewSession(foundKru as Kru);
            setSessions(prev => [...prev, newSess]);
            setActiveTabId(newSess.id);
          }
          setActiveSubTab('produk');
          showToast(`Membuka form penilaian praktik untuk ${cand.nama} (Penempatan: ${cand.outlet}).`);
        };

        return (
          <div className="w-full space-y-5">
            {/* Header Card */}
            <div className="p-6 rounded-2xl bg-white border border-[#E6E1DA] shadow-xs space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E6E1DA] pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-[#96171B] border border-rose-200">
                      Training Center (TC): Kantor Lempongsari
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      Bobot 50/30/20 · KKM 70
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-[#181411] tracking-tight">
                    Analitik Kinerja Onboarding per Outlet Penempatan
                  </h3>
                  <p className="text-xs text-[#645D55] mt-1 leading-relaxed max-w-3xl">
                    Pemetaan kesiapan <strong>{totalOutlet} kru onboarding</strong> yang sedang menjalani pelatihan di <strong>Kantor Lempongsari</strong> berdasarkan bobot nilai praktik <strong>Prosedur 50% · Waktu 30% · Knowledge 20%</strong>. Kebersihan &amp; kerjasama tampil sebagai catatan trainer.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleExportAnalitikCSV}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E6E1DA] text-[#181411] text-xs font-bold flex items-center gap-2 shadow-2xs hover:border-[#96171B] transition-colors cursor-pointer"
                  >
                    <Download size={15} className="text-[#96171B]" />
                    <span>Ekspor Analitik CSV / Excel</span>
                  </button>
                </div>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E6E1DA]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#645D55] uppercase tracking-wider">Total Peserta / Outlet</span>
                    <Building2 size={16} className="text-[#645D55]" />
                  </div>
                  <span className="text-2xl font-black text-[#181411] font-mono mt-1 block">{totalOutlet}</span>
                  <span className="text-[11px] text-[#645D55]">Lokasi TC: Kantor Lempongsari</span>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">Siap Operasional</span>
                    <CheckCircle2 size={16} className="text-emerald-600" />
                  </div>
                  <span className="text-2xl font-black text-emerald-900 font-mono mt-1 block">
                    {totalOke} <span className="text-xs font-normal text-emerald-700">({Math.round((totalOke / (totalOutlet || 1)) * 100)}%)</span>
                  </span>
                  <span className="text-[11px] text-emerald-700 font-semibold">Status OKE • Nilai ≥ 70</span>
                </div>

                <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider">Butuh Supervisi</span>
                    <AlertTriangle size={16} className="text-rose-600" />
                  </div>
                  <span className="text-2xl font-black text-rose-900 font-mono mt-1 block">
                    {totalKurang} <span className="text-xs font-normal text-rose-700">({Math.round((totalKurang / (totalOutlet || 1)) * 100)}%)</span>
                  </span>
                  <span className="text-[11px] text-rose-700 font-semibold">Status KURANG • Nilai &lt; 70</span>
                </div>

                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">Rata-rata Nilai</span>
                    <Award size={16} className="text-amber-600" />
                  </div>
                  <span className="text-2xl font-black text-amber-950 font-mono mt-1 block">
                    {rataRataKomposit} <span className="text-xs font-normal text-amber-800">/ 100</span>
                  </span>
                  <span className="text-[11px] text-amber-800">Prosedur 50% · Waktu 30% · Know 20%</span>
                </div>
              </div>
            </div>

            {/* Grafik Analitik Lengkap: Per Outlet, Per Produk, Waktu & Station 1/2 */}
            <PracticeAnalyticsCharts assessments={filteredHistoryList} />

            {/* Tabel Detail Peserta per Outlet */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E6E1DA] shadow-xs space-y-4">
              {/* Filter & Search Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3.5 top-3 text-neutral-400" />
                  <input
                    type="text"
                    value={outletSearchQuery}
                    onChange={(e) => setOutletSearchQuery(e.target.value)}
                    placeholder="Cari outlet penempatan, nama kru, atau status..."
                    className="w-full pl-9 pr-4 py-2.5 bg-[#FAF8F5] border border-[#E6E1DA] rounded-xl text-xs font-medium focus:outline-none focus:border-[#96171B] focus:bg-white transition-all"
                  />
                  {outletSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setOutletSearchQuery('')}
                      className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-700 text-xs"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setOutletFilterStatus('ALL')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      outletFilterStatus === 'ALL'
                        ? 'bg-[#181411] text-white shadow-2xs'
                        : 'bg-[#FAF8F5] text-[#645D55] hover:bg-neutral-200'
                    }`}
                  >
                    Semua ({totalOutlet})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutletFilterStatus('OK')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                      outletFilterStatus === 'OK'
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <CheckCircle2 size={13} />
                    <span>Siap Operasional ({totalOke})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutletFilterStatus('NEED_SUPERVISION')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                      outletFilterStatus === 'NEED_SUPERVISION'
                        ? 'bg-rose-600 text-white shadow-2xs'
                        : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                    }`}
                  >
                    <AlertTriangle size={13} />
                    <span>Butuh Supervisi ({totalKurang})</span>
                  </button>
                </div>
              </div>
            </div>

            {/* List / Grid of Outlets */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredOutletRows.map((row) => (
                <div
                  key={row.id}
                  className={`p-5 rounded-2xl bg-white border transition-all shadow-xs flex flex-col justify-between gap-4 ${
                    row.totalUji === 0
                      ? 'border-slate-200 hover:border-slate-300'
                      : row.isOke
                      ? 'border-[#E6E1DA] hover:border-emerald-400'
                      : 'border-rose-300 bg-rose-50/20 hover:border-rose-400'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Header Row: Outlet & Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wide bg-[#181411] text-white">
                            {row.outlet}
                          </span>
                          <span className="text-[10px] text-[#645D55] font-mono">
                            {row.totalUji} menu dinilai
                          </span>
                        </div>
                        <h4 className="text-base font-black text-[#181411] mt-1.5 flex items-center gap-2">
                          <span>{row.nama}</span>
                        </h4>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#645D55] mt-0.5">
                          <span className="font-semibold text-[#96171B]">Pelatihan TC:</span>
                          <span>{row.lokasiTC}</span>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div className="shrink-0 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black tracking-wide border shadow-2xs ${
                            row.totalUji === 0
                              ? 'bg-slate-100 text-slate-600 border-slate-200'
                              : row.isOke
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                        >
                          {row.totalUji === 0 ? (
                            <Clock size={14} className="text-slate-500" />
                          ) : row.isOke ? (
                            <CheckCircle2 size={14} className="text-emerald-600" />
                          ) : (
                            <AlertTriangle size={14} className="text-rose-600" />
                          )}
                          <span>
                            {row.totalUji === 0 ? 'BELUM DIUJI' : row.isOke ? 'OKE / SIAP' : 'KURANG / SUPERVISI'}
                          </span>
                        </span>
                        <div className="text-[10px] text-[#645D55] font-mono mt-1">
                          Skor: <strong className="text-[#181411] text-xs font-black">{row.totalUji > 0 ? row.skorKomposit : '—'}</strong> / 100
                        </div>
                      </div>
                    </div>

                    {/* Breakdown Score 50 / 30 / 20 */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E6E1DA]">
                      <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1DA]">
                        <span className="text-[10px] font-bold text-[#645D55] uppercase block">Prosedur (50%)</span>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className="text-base font-black text-[#181411] font-mono">{row.avgTeknis}</span>
                          <span className="text-[10px] text-[#645D55]">{row.totalUji} uji</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1DA]">
                        <span className="text-[10px] font-bold text-[#645D55] uppercase block">Waktu (30%)</span>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className="text-base font-black text-[#181411] font-mono">{row.avg5S}</span>
                          <span className="text-[10px] text-emerald-700 font-semibold">{row.sosPct}% SOS</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1DA]">
                        <span className="text-[10px] font-bold text-[#645D55] uppercase block">Knowledge (20%)</span>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className="text-base font-black text-[#181411] font-mono">{row.avgTim}</span>
                          <span className="text-[10px] text-blue-700 font-semibold">SOP</span>
                        </div>
                      </div>
                    </div>

                    {/* Catatan Trainer (Kebersihan & Kerjasama) */}
                    <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1DA] text-xs">
                      <span className="text-[10px] font-bold text-[#96171B] uppercase tracking-wider block mb-0.5">
                        Catatan Trainer (Kebersihan &amp; Kerjasama):
                      </span>
                      <p className="text-[#181411] leading-relaxed text-[11px]">
                        {row.rekomendasi}
                      </p>
                    </div>
                  </div>

                  {/* Action Button: Jump to Practice Assessment */}
                  <div className="pt-2 border-t border-[#E6E1DA] flex items-center justify-between">
                    <span className="text-[10px] text-[#645D55] font-mono">
                      SOS Compliance: <strong>{row.sosPct}%</strong>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleStartAssessmentForCandidate(row)}
                      className="px-3.5 py-2 rounded-xl bg-[#96171B] hover:bg-[#7D1216] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                    >
                      <UtensilsCrossed size={13} />
                      <span>Buka Form Penilaian Kru</span>
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {filteredOutletRows.length === 0 && (
              <div className="p-12 text-center rounded-2xl bg-white border border-[#E6E1DA] text-[#645D55]">
                <Store size={36} className="mx-auto mb-2 opacity-40 text-[#96171B]" />
                <p className="text-sm font-bold text-[#181411]">Tidak ada outlet atau kru yang cocok</p>
                <p className="text-xs text-[#645D55] mt-1">Coba ubah filter status atau kata kunci pencarian</p>
              </div>
            )}
          </div>
        );
      })()}


      {/* ===================================================================
          MODAL UNIFIKASI: PILIH & ATUR MENU SOP PRAKTIK (PRESET + REORDER + SAFE REMOVE)
          =================================================================== */}
      {isProductPickerOpen && activeSession && (() => {
        const queue = activeSession.productQueue && activeSession.productQueue.length > 0
          ? activeSession.productQueue
          : [activeSession.productNama];

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col text-slate-900 overflow-hidden">
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 text-[#96171B] flex items-center justify-center border border-red-100 shrink-0">
                    <UtensilsCrossed size={17} />
                  </div>
                  <div>
                    <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
                      Pilih &amp; Atur Menu SOP Praktik
                    </h3>
                    <p className="text-xs text-slate-500">
                      Peserta: <strong className="text-slate-800">{activeSession.namaKru}</strong> · Penempatan: <strong className="text-slate-800">{resolveRealOutletName(activeSession.outletCode)}</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsProductPickerOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* SECTION 1: ANTREAN MENU AKTIF (URUTKAN & HAPUS AMAN) */}
              <div className="p-4 border-b border-slate-200 bg-slate-50 shrink-0 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers size={13} className="text-[#96171B]" />
                    <span>Antrean Aktif ({queue.length} Menu)</span>
                  </span>
                  <span className="text-[11px] text-slate-500">Gunakan ↑↓ untuk urutkan · Klik untuk aktifkan</span>
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {queue.map((item, idx) => {
                    const isCurrent = item === activeSession.productNama;
                    const completedRecord = (activeSession.completedProducts || []).find(cp => cp.productNama === item);
                    const isDone = !!completedRecord;

                    return (
                      <div
                        key={`${item}-${idx}`}
                        className={`px-3 py-2 rounded-xl text-xs border transition-colors flex items-center justify-between gap-2 ${
                          isCurrent
                            ? 'bg-slate-900 text-white border-slate-900'
                            : isDone
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                            : 'bg-white text-slate-800 border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => switchSessionProduct(item, idx)}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                              isCurrent
                                ? 'bg-[#96171B] text-white'
                                : isDone
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {isDone ? '✓' : idx + 1}
                          </span>
                          <span className="font-bold truncate">{item}</span>
                          {isCurrent && (
                            <span className="text-[10px] text-slate-300 font-normal shrink-0">· Aktif</span>
                          )}
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {queue.length > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveProductInQueue(idx, -1)}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  idx === 0
                                    ? 'opacity-30 cursor-not-allowed'
                                    : isCurrent
                                    ? 'hover:bg-white/15 text-white cursor-pointer'
                                    : 'hover:bg-slate-100 text-slate-600 cursor-pointer'
                                }`}
                                title="Geser ke atas"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === queue.length - 1}
                                onClick={() => handleMoveProductInQueue(idx, 1)}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  idx === queue.length - 1
                                    ? 'opacity-30 cursor-not-allowed'
                                    : isCurrent
                                    ? 'hover:bg-white/15 text-white cursor-pointer'
                                    : 'hover:bg-slate-100 text-slate-600 cursor-pointer'
                                }`}
                                title="Geser ke bawah"
                              >
                                <ArrowDown size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleRemoveProductFromQueue(idx, e)}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  isCurrent
                                    ? 'hover:bg-rose-500/30 text-rose-200 hover:text-white'
                                    : 'hover:bg-rose-50 text-slate-400 hover:text-rose-600'
                                }`}
                                title={`Hapus "${item}" dari antrean`}
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 1-Tap Preset Packs (Station 1, Station 2, Satuan & Gabungan) */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                  <span className="text-[10.5px] font-bold text-slate-500 shrink-0">Paket Cepat:</span>
                  {[
                    { key: 'DAY1' as const, label: '+ Satuan Day 1' },
                    { key: 'DAY2' as const, label: '+ Satuan Day 2' },
                    { key: 'ST1' as const, label: '+ Station 1' },
                    { key: 'ST2' as const, label: '+ Station 2' },
                    { key: 'GABUNGAN' as const, label: '+ Semua Gabungan' },
                  ].map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleApplyProductPreset(preset.key)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 border border-slate-200 hover:border-[#96171B]/40 text-[11px] font-semibold text-slate-700 hover:text-[#96171B] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setIsGabunganBuilderOpen((v) => !v)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isGabunganBuilderOpen
                        ? 'bg-[#96171B] text-white border-[#96171B]'
                        : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                    }`}
                  >
                    {isGabunganBuilderOpen ? 'Tutup Builder Gabungan' : '+ Buat Gabungan Custom'}
                  </button>
                </div>

                {/* CUSTOM GABUNGAN BUILDER PANEL */}
                {isGabunganBuilderOpen && (
                  <div className="mt-2 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-amber-950 block">Buat Sesi Produk Gabungan Custom</span>
                        <span className="text-[11px] text-amber-800">
                          Centang 2+ produk satuan untuk digabung menjadi 1 paket ujian terpadu (SOP &amp; knowledge otomatis tergabung).
                        </span>
                      </div>
                      <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-white border border-amber-200 text-amber-900 shrink-0">
                        {gabunganSelectedIds.length} dipilih
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        value={gabunganCustomName}
                        onChange={(e) => setGabunganCustomName(e.target.value)}
                        placeholder="Nama paket (otomatis jika kosong)"
                        className="sm:col-span-2 min-h-[36px] px-2.5 py-1.5 rounded-lg border border-amber-200 bg-white text-xs focus:outline-none focus:border-[#96171B]"
                      />
                      <select
                        value={gabunganStation}
                        onChange={(e) => setGabunganStation(e.target.value as 'Station 1' | 'Station 2')}
                        className="min-h-[36px] px-2 py-1.5 rounded-lg border border-amber-200 bg-white text-xs font-semibold"
                      >
                        <option value="Station 1">Station 1</option>
                        <option value="Station 2">Station 2</option>
                      </select>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={2}
                          max={120}
                          value={gabunganTargetMenit}
                          onChange={(e) => setGabunganTargetMenit(Number(e.target.value))}
                          className="w-full min-h-[36px] px-2 py-1.5 rounded-lg border border-amber-200 bg-white text-xs font-mono font-bold text-center"
                        />
                        <span className="text-[11px] font-semibold text-amber-900 shrink-0">mnt</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-lg bg-white border border-amber-200">
                      {allAvailableProducts
                        .filter((p) => (p.tipeProduk || 'satuan') === 'satuan')
                        .map((p) => {
                          const picked = gabunganSelectedIds.includes(p.id);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                const nextIds = picked
                                  ? gabunganSelectedIds.filter((id) => id !== p.id)
                                  : [...gabunganSelectedIds, p.id];
                                setGabunganSelectedIds(nextIds);
                                const totalSec = allAvailableProducts
                                  .filter((item) => nextIds.includes(item.id))
                                  .reduce((acc, item) => acc + (item.stdDetik || 300), 0);
                                if (totalSec > 0) {
                                  setGabunganTargetMenit(Math.max(2, Math.round(totalSec / 60)));
                                }
                              }}
                              className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                picked
                                  ? 'bg-[#96171B] text-white border-[#96171B]'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {picked ? '✓ ' : '+ '}{p.nama} ({p.station === 'Station 2' ? 'St 2' : 'St 1'})
                            </button>
                          );
                        })}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={gabunganDay}
                        onChange={(e) => setGabunganDay(e.target.value as 'Day 1' | 'Day 2')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-amber-200 bg-white text-xs font-semibold"
                      >
                        <option value="Day 1">Day 1</option>
                        <option value="Day 2">Day 2</option>
                      </select>

                      <button
                        type="button"
                        disabled={gabunganSelectedIds.length < 2}
                        onClick={handleCreateCustomGabunganProduct}
                        className={`min-h-[36px] px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          gabunganSelectedIds.length >= 2
                            ? 'bg-[#96171B] hover:bg-[#7D1216] text-white cursor-pointer'
                            : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Simpan &amp; Uji Gabungan ({gabunganSelectedIds.length})
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 2: SEARCH & FILTER SOP BANK (STATION 1 & 2 + SATUAN / GABUNGAN) */}
              <div className="p-3.5 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={productSearchQuery}
                    onChange={(e) => setProductSearchQuery(e.target.value)}
                    placeholder="Cari nama menu satuan atau paket gabungan..."
                    className="w-full min-h-[42px] pl-9 pr-9 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#96171B] focus:bg-white transition-all"
                    autoFocus
                  />
                  {productSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setProductSearchQuery('')}
                      className="absolute right-2.5 top-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Station (Hanya Station 1 & 2), Tipe Produk (Satuan / Gabungan) & Hari */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {[
                      { id: 'ALL', label: 'Semua' },
                      { id: 'Station 1', label: 'Station 1' },
                      { id: 'Station 2', label: 'Station 2' },
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setPickerStationFilter(st.id)}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          pickerStationFilter === st.id
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                      {[
                        { id: 'ALL' as const, label: 'Semua Tipe' },
                        { id: 'satuan' as const, label: 'Satuan' },
                        { id: 'gabungan' as const, label: 'Gabungan' },
                      ].map((tp) => (
                        <button
                          key={tp.id}
                          type="button"
                          onClick={() => setPickerTypeFilter(tp.id)}
                          className={`min-h-[30px] px-2.5 py-0.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            pickerTypeFilter === tp.id
                              ? 'bg-white text-[#96171B] shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tp.label}
                        </button>
                      ))}
                    </div>

                    <select
                      value={pickerDayFilter}
                      onChange={(e) => setPickerDayFilter(e.target.value as any)}
                      className="min-h-[34px] px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none shrink-0"
                    >
                      <option value="ALL">Semua Hari</option>
                      <option value="Day 1">Day 1</option>
                      <option value="Day 2">Day 2</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Scannable Touch-Friendly Product List */}
              <div className="overflow-y-auto flex-1 divide-y divide-slate-100">
                {filteredModalProducts.length === 0 ? (
                  <div className="text-center py-10 text-slate-500">
                    <UtensilsCrossed size={28} className="mx-auto mb-2 opacity-30 text-[#96171B]" />
                    <p className="text-xs font-bold text-slate-700">Produk SOP tidak ditemukan</p>
                    <p className="text-[11px] mt-0.5">Silakan ubah kata kunci atau filter stasiun/tipe</p>
                  </div>
                ) : (
                  filteredModalProducts.map(prod => {
                    const isSelected = activeSession.productNama === prod.nama;
                    const isInQueue = queue.includes(prod.nama);
                    const isGabungan = prod.tipeProduk === 'gabungan';
                    const critSteps = (prod.langkahSOP || []).filter((s) => s.isKritis).length;

                    return (
                      <div
                        key={prod.id}
                        className={`px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                          isSelected ? 'bg-red-50/50' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900 leading-snug break-words">
                              {prod.nama || prod.kode || 'Produk Standar SOP'}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                              isGabungan
                                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {isGabungan ? 'Gabungan' : 'Satuan'}
                            </span>
                          </div>
                          {isGabungan && prod.komponenProduk && prod.komponenProduk.length > 0 && (
                            <p className="text-[11px] text-slate-600 mt-0.5 truncate">
                              Isi paket: {prod.komponenProduk.join(' · ')}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                            <span className="font-bold text-slate-700">{prod.station}</span>
                            <span>·</span>
                            <span>{prod.day}</span>
                            <span>·</span>
                            <span>Target {(prod.stdDetik / 60).toFixed(1)} mnt</span>
                            {critSteps > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-rose-700 font-semibold">{critSteps} titik kritis</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isInQueue && (
                            <button
                              type="button"
                              onClick={() => {
                                const newQueue = [...queue, prod.nama];
                                updateActiveSession({ productQueue: newQueue });
                                showToast(`"${prod.nama}" ditambahkan ke antrean.`);
                              }}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              + Antrean
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              switchSessionProduct(prod.nama);
                              setIsProductPickerOpen(false);
                            }}
                            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                              isSelected
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#96171B] hover:bg-[#7D1216] text-white'
                            }`}
                          >
                            {isSelected ? 'Sedang Aktif' : 'Pilih & Uji'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600 shrink-0">
                <span className="tabular-nums">
                  <strong>{queue.length}</strong> menu di antrean · {filteredModalProducts.length} produk tersedia
                </span>
                <button
                  type="button"
                  onClick={() => setIsProductPickerOpen(false)}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Selesai
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ===================================================================
          MODAL: SEARCHABLE PARTICIPANT PICKER (GANTI PESERTA / + TAB BARU)
          =================================================================== */}
      {isCrewPickerOpen && (() => {
        const assessedCounts = new Map<string, number>();
        historyList.forEach((h) => {
          const k = (h.nama_kru || '').toLowerCase().trim();
          assessedCounts.set(k, (assessedCounts.get(k) || 0) + 1);
        });

        const filteredCandidates = candidateKrus.filter((k) => {
          const isOpen = sessions.some((s) => !s.isManualName && s.kruId === k.id);
          const count = assessedCounts.get(k.nama_kru.toLowerCase().trim()) || 0;
          if (crewPickerFilter === 'UNOPENED' && isOpen) return false;
          if (crewPickerFilter === 'UNASSESSED' && count > 0) return false;
          if (crewPickerSearch.trim()) {
            const q = crewPickerSearch.toLowerCase();
            const outName = resolveRealOutletName(k.kode_outlet).toLowerCase();
            return (
              k.nama_kru.toLowerCase().includes(q) ||
              outName.includes(q) ||
              (k.divisi || '').toLowerCase().includes(q)
            );
          }
          return true;
        });

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full max-h-[88vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 text-[#96171B] border border-red-100 flex items-center justify-center shrink-0">
                    <UserPlus size={17} />
                  </div>
                  <div>
                    <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
                      {crewPickerMode === 'new_tab' ? 'Buka Tab Peserta Baru' : 'Pilih Peserta untuk Tab Ini'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Cari berdasarkan nama peserta atau outlet penempatan
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCrewPickerOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-3.5 border-b border-slate-200 bg-slate-50 space-y-2.5">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={crewPickerSearch}
                    onChange={(e) => setCrewPickerSearch(e.target.value)}
                    placeholder="Ketik nama peserta atau outlet penempatan..."
                    className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:border-[#96171B] outline-none"
                    autoFocus
                  />
                  {crewPickerSearch && (
                    <button
                      type="button"
                      onClick={() => setCrewPickerSearch('')}
                      className="absolute right-2.5 top-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'ALL' as const, label: `Semua (${candidateKrus.length})` },
                    { id: 'UNOPENED' as const, label: 'Belum Dibuka Tab' },
                    { id: 'UNASSESSED' as const, label: 'Belum Ada Nilai' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCrewPickerFilter(f.id)}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        crewPickerFilter === f.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 overflow-y-auto flex-1 space-y-2">
                {filteredCandidates.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    Tidak ada peserta yang cocok dengan pencarian Anda.
                  </div>
                ) : (
                  filteredCandidates.map((k) => {
                    const isCurrent = activeSession && !activeSession.isManualName && activeSession.kruId === k.id;
                    const isOpen = sessions.some((s) => !s.isManualName && s.kruId === k.id);
                    const doneCount = assessedCounts.get(k.nama_kru.toLowerCase().trim()) || 0;
                    const realOut = resolveRealOutletName(k.kode_outlet);

                    return (
                      <div
                        key={k.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                          isCurrent
                            ? 'bg-red-50/50 border-[#96171B]/50'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-sm text-slate-900 truncate">{k.nama_kru}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{realOut}</span>
                            <span>·</span>
                            <span>{k.divisi}</span>
                            {doneCount > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-emerald-700 font-semibold">{doneCount} menu dinilai</span>
                              </>
                            )}
                            {isOpen && (
                              <>
                                <span>·</span>
                                <span className="text-slate-700 font-semibold">Tab aktif</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {crewPickerMode === 'replace' && (
                            <button
                              type="button"
                              onClick={() => handleSelectCrewFromPicker(k, 'new_tab')}
                              className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
                              title="Buka peserta ini di tab baru tanpa mengganti tab saat ini"
                            >
                              + Tab
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSelectCrewFromPicker(k, crewPickerMode)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#96171B] hover:bg-[#7D1216] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            {crewPickerMode === 'new_tab'
                              ? isOpen ? 'Buka Tabnya' : 'Buka Tab'
                              : isCurrent ? 'Aktif' : 'Pilih'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    updateActiveSession({ isManualName: true, manualNameInput: '' });
                    setIsCrewPickerOpen(false);
                  }}
                  className="text-xs font-semibold text-[#96171B] hover:underline cursor-pointer"
                >
                  Atau ketik nama peserta manual →
                </button>
                <button
                  type="button"
                  onClick={() => setIsCrewPickerOpen(false)}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ===================================================================
          MODAL: BUKA BANYAK KRU SEKALIGUS (SEARCHABLE + STATUS FILTER)
          =================================================================== */}
      {batchCrewModalOpen && (() => {
        const assessedCounts = new Map<string, number>();
        historyList.forEach((h) => {
          const k = (h.nama_kru || '').toLowerCase().trim();
          assessedCounts.set(k, (assessedCounts.get(k) || 0) + 1);
        });

        const visibleBatchCrews = candidateKrus.filter((kru) => {
          const isOpen = sessions.some(s => s.kruId === kru.id);
          const count = assessedCounts.get(kru.nama_kru.toLowerCase().trim()) || 0;
          if (batchCrewFilter === 'UNOPENED' && isOpen) return false;
          if (batchCrewFilter === 'UNASSESSED' && count > 0) return false;
          if (batchCrewSearch.trim()) {
            const q = batchCrewSearch.toLowerCase();
            return (
              kru.nama_kru.toLowerCase().includes(q) ||
              resolveRealOutletName(kru.kode_outlet).toLowerCase().includes(q)
            );
          }
          return true;
        });

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full max-h-[88vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 text-[#96171B] border border-red-100 flex items-center justify-center shrink-0">
                    <Users size={18} />
                  </div>
                  <div>
                    <h3 className="font-['Outfit'] font-bold text-base text-slate-900">
                      Buka Penilaian Banyak Kru Sekaligus
                    </h3>
                    <p className="text-xs text-slate-500">
                      Centang peserta yang sedang diobservasi bersamaan di stasiun.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBatchCrewModalOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-3.5 bg-slate-50 border-b border-slate-200 space-y-2.5">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={batchCrewSearch}
                    onChange={(e) => setBatchCrewSearch(e.target.value)}
                    placeholder="Cari nama peserta atau outlet penempatan..."
                    className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:border-[#96171B] outline-none"
                  />
                  {batchCrewSearch && (
                    <button
                      type="button"
                      onClick={() => setBatchCrewSearch('')}
                      className="absolute right-2.5 top-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    {[
                      { id: 'ALL' as const, label: 'Semua' },
                      { id: 'UNOPENED' as const, label: 'Belum Dibuka' },
                      { id: 'UNASSESSED' as const, label: 'Belum Dinilai' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setBatchCrewFilter(f.id)}
                        className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          batchCrewFilter === f.id
                            ? 'bg-slate-900 text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedBatchCrewIds(visibleBatchCrews.map(k => k.id))}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                    >
                      Pilih Tampil ({visibleBatchCrews.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedBatchCrewIds([])}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-3.5 overflow-y-auto space-y-2 flex-1">
                {visibleBatchCrews.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    Tidak ada peserta pada filter ini.
                  </div>
                ) : (
                  visibleBatchCrews.map(kru => {
                    const isSelected = selectedBatchCrewIds.includes(kru.id);
                    const isAlreadyOpen = sessions.some(s => s.kruId === kru.id);
                    const doneCount = assessedCounts.get(kru.nama_kru.toLowerCase().trim()) || 0;

                    return (
                      <button
                        key={kru.id}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedBatchCrewIds(prev => prev.filter(id => id !== kru.id));
                          } else {
                            setSelectedBatchCrewIds(prev => [...prev, kru.id]);
                          }
                        }}
                        className={`w-full min-h-[52px] p-3 rounded-xl border transition-all flex items-center justify-between gap-3 text-left cursor-pointer ${
                          isSelected
                            ? 'bg-red-50/50 border-[#96171B]'
                            : isAlreadyOpen
                            ? 'bg-slate-50 border-slate-200'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-[#96171B] text-white border-[#96171B]'
                              : 'bg-white border-slate-300'
                          }`}>
                            {isSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-slate-900 truncate">
                              {kru.nama_kru}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {resolveRealOutletName(kru.kode_outlet)} · {kru.divisi}
                              {doneCount > 0 ? ` · ${doneCount} menu dinilai` : ''}
                              {isAlreadyOpen ? ' · Sudah dibuka' : ''}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between bg-slate-50">
                <button
                  type="button"
                  onClick={() => setBatchCrewModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleOpenSelectedBatchCrews}
                  disabled={selectedBatchCrewIds.length === 0}
                  className={`min-h-[42px] px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${
                    selectedBatchCrewIds.length > 0
                      ? 'bg-[#96171B] hover:bg-[#7D1216] text-white cursor-pointer'
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Users size={14} />
                  <span>Buka {selectedBatchCrewIds.length} Kru Sekaligus</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Mini Certificate Modal */}
      {certificateData && (
        <MiniCertificateModal
          data={certificateData}
          onClose={() => setCertificateData(null)}
        />
      )}

      {/* Crew Onboarding Report Modal */}
      {crewReportModalKru && (
        <CrewOnboardingReportModal
          kruNama={crewReportModalKru}
          kodeOutlet={activeSession?.outletCode || selectedOutletCode}
          assessments={historyList}
          onClose={() => setCrewReportModalKru(null)}
        />
      )}

      {/* ===================================================================
          MODAL: BATCH ONBOARDING CRUD (TAMBAH / EDIT BATCH)
          =================================================================== */}
      {isBatchModalOpen && editingBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E6E1DA] shadow-2xl max-w-lg w-full overflow-hidden text-[#181411] animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-[#E6E1DA] flex items-center justify-between bg-stone-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-[#96171B] flex items-center justify-center border border-red-100">
                  <GraduationCap size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#181411]">
                    {batchFormMode === 'create' ? 'Buat Batch Onboarding Baru' : 'Edit Batch Onboarding'}
                  </h3>
                  <p className="text-[11px] text-[#645D55]">
                    Kelola kelas pelatihan kru (kapasitas standar 11-17 kru)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#645D55] uppercase text-[10px] mb-1">
                    Nomor Batch:
                  </label>
                  <input
                    type="text"
                    value={editingBatch.nomor_batch || ''}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, nomor_batch: e.target.value } : null)}
                    placeholder="Contoh: B01, B12"
                    className="w-full p-2.5 rounded-xl border border-[#E6E1DA] font-bold text-[#181411] focus:outline-none focus:border-[#96171B]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#645D55] uppercase text-[10px] mb-1">
                    Status Kelas:
                  </label>
                  <select
                    value={editingBatch.status || 'Berjalan'}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                    className="w-full p-2.5 rounded-xl border border-[#E6E1DA] font-bold text-[#181411] bg-white"
                  >
                    <option value="Direncanakan">Direncanakan</option>
                    <option value="Berjalan">Berjalan (Aktif)</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#645D55] uppercase text-[10px] mb-1">
                  Nama Batch Onboarding:
                </label>
                <input
                  type="text"
                  value={editingBatch.nama_batch || ''}
                  onChange={(e) => setEditingBatch(prev => prev ? { ...prev, nama_batch: e.target.value } : null)}
                  placeholder="Contoh: Batch Onboarding 23-24 Okt 2026"
                  className="w-full p-2.5 rounded-xl border border-[#E6E1DA] font-bold text-[#181411] focus:outline-none focus:border-[#96171B]"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#645D55] uppercase text-[10px] mb-1">
                    Tanggal Mulai:
                  </label>
                  <input
                    type="date"
                    value={editingBatch.tanggal_mulai || ''}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, tanggal_mulai: e.target.value } : null)}
                    className="w-full p-2.5 rounded-xl border border-[#E6E1DA] font-semibold text-[#181411]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#645D55] uppercase text-[10px] mb-1">
                    Tanggal Selesai:
                  </label>
                  <input
                    type="date"
                    value={editingBatch.tanggal_selesai || ''}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, tanggal_selesai: e.target.value } : null)}
                    className="w-full p-2.5 rounded-xl border border-[#E6E1DA] font-semibold text-[#181411]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#645D55] uppercase text-[10px] mb-1">
                    Lokasi Pelaksanaan TC:
                  </label>
                  <input
                    type="text"
                    value={editingBatch.kode_outlet_lokasi || 'Kantor Lempongsari'}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, kode_outlet_lokasi: e.target.value } : null)}
                    placeholder="Kantor Lempongsari"
                    className="w-full p-2.5 rounded-xl border border-[#E6E1DA] font-bold text-[#181411] bg-stone-50 focus:bg-white focus:border-[#96171B]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#645D55] uppercase text-[10px] mb-1">
                    Lead Trainer:
                  </label>
                  <input
                    type="text"
                    value={editingBatch.lead_trainer || ''}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, lead_trainer: e.target.value } : null)}
                    placeholder="Nama trainer"
                    className="w-full p-2.5 rounded-xl border border-[#E6E1DA] font-semibold text-[#181411]"
                  />
                </div>
              </div>

              {/* DAFTAR PESERTA BATCH MANAGEMENT */}
              <div className="pt-2 border-t border-[#E6E1DA] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#181411] uppercase text-[10.5px]">
                    Peserta Kelas Batch ({editingBatch.peserta?.length || 0} Peserta)
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAddingManualParticipant(!isAddingManualParticipant)}
                    className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-[#96171B] border border-red-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus size={12} />
                    <span>{isAddingManualParticipant ? 'Batal Tambah' : 'Tambah Peserta Manual'}</span>
                  </button>
                </div>

                {/* Manual Participant Entry Form */}
                {isAddingManualParticipant && (
                  <div className="p-3.5 rounded-xl bg-stone-50 border border-[#E6E1DA] space-y-3 animate-in fade-in zoom-in-95">
                    <span className="font-bold text-xs text-[#96171B] block">Form Tambah Peserta Manual (Pengganti)</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-[#645D55] mb-0.5">Nama Lengkap Kru:</label>
                        <input
                          type="text"
                          value={manualNamaInput}
                          onChange={(e) => setManualNamaInput(e.target.value)}
                          placeholder="Nama kru baru..."
                          className="w-full p-2 rounded-lg border border-[#E6E1DA] text-xs font-semibold bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#645D55] mb-0.5">Outlet Tujuan:</label>
                        <input
                          type="text"
                          value={manualOutletInput}
                          onChange={(e) => setManualOutletInput(e.target.value)}
                          placeholder="Misal: Gito Gati, Monjali..."
                          className="w-full p-2 rounded-lg border border-[#E6E1DA] text-xs font-semibold bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-[#645D55] mb-0.5">Divisi / Posisi:</label>
                        <select
                          value={manualDivisiInput}
                          onChange={(e) => setManualDivisiInput(e.target.value as Division)}
                          className="w-full p-2 rounded-lg border border-[#E6E1DA] text-xs font-semibold bg-white"
                        >
                          <option value="Kitchen">Kitchen</option>
                          <option value="Kasir">Kasir</option>
                          <option value="Geprek">Geprek</option>
                          <option value="Helper">Helper</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#645D55] mb-0.5">Tipe Status:</label>
                        <select
                          value={manualTipeInput}
                          onChange={(e) => setManualTipeInput(e.target.value as any)}
                          className="w-full p-2 rounded-lg border border-[#E6E1DA] text-xs font-semibold bg-white"
                        >
                          <option value="Karyawan Baru (1-45 Hari)">Karyawan Baru</option>
                          <option value="Retraining Karyawan Lama">Retraining Lama</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddManualParticipantToBatch}
                      className="w-full py-2 rounded-lg bg-[#96171B] hover:bg-[#7D1216] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                    >
                      + Masukkan Peserta ke Batch (Otomatis Simpan ke Master Kru)
                    </button>
                  </div>
                )}

                {/* List of participants in batch */}
                <div className="max-h-40 overflow-y-auto space-y-1.5 border border-[#E6E1DA] rounded-xl p-2 bg-[#FAF8F5]">
                  {(!editingBatch.peserta || editingBatch.peserta.length === 0) ? (
                    <div className="text-center py-4 text-stone-400 italic text-[11px]">
                      Belum ada peserta di batch ini. Klik tombol di atas untuk menambah peserta.
                    </div>
                  ) : (
                    editingBatch.peserta.map((p, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E6E1DA] text-xs">
                        <div>
                          <span className="font-bold text-[#181411] block">{idx + 1}. {p.nama_kru}</span>
                          <span className="text-[10px] text-[#645D55]">
                            {getFullOutletName(p.kode_outlet)} • {p.divisi} • {p.tipe}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveParticipantFromBatch(p.nama_kru)}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                          title="Hapus dari batch"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#E6E1DA] bg-stone-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:text-stone-900 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveBatchForm}
                className="px-5 py-2.5 rounded-xl bg-[#96171B] hover:bg-[#7D1216] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Save size={14} />
                <span>Simpan Batch</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: EDIT TARGET WAKTU SOP (REALISTIS DARI PERSIAPAN S/D JADI)
          =================================================================== */}
      {isSOPTargetModalOpen && sopEditTargetProd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E6E1DA] shadow-2xl max-w-lg w-full overflow-hidden text-[#181411] animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-[#E6E1DA] flex items-center justify-between bg-stone-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-900 flex items-center justify-center border border-amber-200">
                  <Clock size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#181411]">
                    Standarisasi Target Waktu SOP Realistis
                  </h3>
                  <p className="text-[11px] text-[#645D55]">
                    {sopEditTargetProd.nama} ({sopEditTargetProd.kode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSOPTargetModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1DA] text-[11px] text-[#645D55] leading-relaxed">
                Waktu pengerjaan disesuaikan dengan SOP logis HARA Chicken: mulai dari persiapan bahan & dusting (misal 3 mnt), proses menggoreng deep fryer (12 mnt), hingga penirisan dan siap warmer (2 mnt).
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-[#645D55] uppercase text-[10px] mb-1">
                      1. Dusting / Siap (detik):
                    </label>
                    <input
                      type="number"
                      value={sopEditPersiapanDetik}
                      onChange={(e) => setSopEditPersiapanDetik(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-[#E6E1DA] font-mono font-bold text-[#181411]"
                      min="0"
                      step="15"
                    />
                    <span className="text-[10px] text-[#645D55] block mt-0.5">
                      = {Math.round(sopEditPersiapanDetik / 60 * 10) / 10} menit
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-[#645D55] uppercase text-[10px] mb-1">
                      2. Goreng / Masak (detik):
                    </label>
                    <input
                      type="number"
                      value={sopEditMasakDetik}
                      onChange={(e) => setSopEditMasakDetik(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-[#E6E1DA] font-mono font-bold text-[#181411]"
                      min="0"
                      step="15"
                    />
                    <span className="text-[10px] text-[#645D55] block mt-0.5">
                      = {Math.round(sopEditMasakDetik / 60 * 10) / 10} menit
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-[#645D55] uppercase text-[10px] mb-1">
                      3. Tiris / Plating (detik):
                    </label>
                    <input
                      type="number"
                      value={sopEditFinishingDetik}
                      onChange={(e) => setSopEditFinishingDetik(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-[#E6E1DA] font-mono font-bold text-[#181411]"
                      min="0"
                      step="15"
                    />
                    <span className="text-[10px] text-[#645D55] block mt-0.5">
                      = {Math.round(sopEditFinishingDetik / 60 * 10) / 10} menit
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider block">
                      Total Akumulasi Waktu Standar:
                    </span>
                    <span className="text-xl font-black font-mono text-[#96171B]">
                      {Number(sopEditPersiapanDetik) + Number(sopEditMasakDetik) + Number(sopEditFinishingDetik)} detik
                    </span>
                  </div>
                  <span className="text-sm font-bold font-mono text-amber-950 px-2.5 py-1 rounded-lg bg-white border border-amber-300">
                    {Math.round((Number(sopEditPersiapanDetik) + Number(sopEditMasakDetik) + Number(sopEditFinishingDetik)) / 60 * 10) / 10} Menit
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#E6E1DA] bg-stone-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsSOPTargetModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:text-stone-900 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveSOPTarget}
                className="px-5 py-2.5 rounded-xl bg-[#96171B] hover:bg-[#7D1216] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Save size={14} />
                <span>Simpan Target SOP</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: ATUR & TAMBAH ANTREAN MENU PRAKTIK KRU
          =================================================================== */}
      {isManageQueueOpen && activeSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E6E1DA] shadow-2xl max-w-2xl w-full overflow-hidden text-[#181411] animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-[#E6E1DA] flex items-center justify-between bg-stone-50 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-[#96171B] flex items-center justify-center border border-red-200">
                  <Layers size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#181411]">
                    Atur Antrean Menu Praktik Kru
                  </h3>
                  <p className="text-[11px] text-[#645D55]">
                    Peserta: <strong>{activeSession.namaKru}</strong> ({activeSession.outletCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsManageQueueOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* CURRENT QUEUE */}
              <div>
                <label className="block font-bold text-[#645D55] uppercase text-[10.5px] mb-1.5">
                  1. Daftar Menu yang Sedang Ditugaskan (Urutan Pengerjaan):
                </label>
                {(() => {
                  const queue = activeSession.productQueue && activeSession.productQueue.length > 0
                    ? activeSession.productQueue
                    : [activeSession.productNama];

                  return (
                    <div className="space-y-1.5 p-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1DA]">
                      {queue.map((item, idx) => {
                        const isCurrent = idx === (activeSession.currentProductIndex || 0);
                        const isDone = (activeSession.completedProducts || []).some(cp => cp.productNama === item);

                        return (
                          <div
                            key={`${item}-${idx}`}
                            className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-[#E6E1DA]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                                isCurrent ? 'bg-[#96171B] text-white' : isDone ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-700'
                              }`}>
                                {isDone ? '✓' : idx + 1}
                              </span>
                              <span className="font-bold text-[#181411] truncate">{item}</span>
                              {isCurrent && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-[#96171B] font-bold shrink-0">
                                  Sedang Diuji
                                </span>
                              )}
                              {isDone && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold shrink-0">
                                  Sudah Dinilai
                                </span>
                              )}
                            </div>

                            {queue.length > 1 && (
                              <button
                                type="button"
                                onClick={(e) => handleRemoveProductFromQueue(idx, e)}
                                className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title={`Hapus "${item}" dari antrean`}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* ADD MORE PRODUCTS FROM MASTER LIST */}
              <div>
                <label className="block font-bold text-[#645D55] uppercase text-[10.5px] mb-1.5">
                  2. Tambah Menu Lain ke Antrean Praktik:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-1">
                  {allAvailableProducts.map((p) => {
                    const queue = activeSession.productQueue && activeSession.productQueue.length > 0
                      ? activeSession.productQueue
                      : [activeSession.productNama];
                    const isInQueue = queue.includes(p.nama);

                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between p-2.5 rounded-xl border border-[#E6E1DA] bg-white hover:border-neutral-400 text-xs transition-colors"
                      >
                        <div className="min-w-0 pr-2">
                          <span className="font-bold text-[#181411] block truncate">{p.nama}</span>
                          <span className="text-[10.5px] text-[#645D55] block truncate">
                            {p.day} • {p.stationLabel} • {Math.round(p.stdDetik / 60)} mnt
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={isInQueue}
                          onClick={() => {
                            const newQueue = [...queue, p.nama];
                            updateActiveSession({ productQueue: newQueue });
                            showToast(`Menu "${p.nama}" ditambahkan ke antrean praktik.`);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                            isInQueue
                              ? 'bg-stone-100 text-stone-400 cursor-not-allowed border border-stone-200'
                              : 'bg-red-50 hover:bg-red-100 text-[#96171B] border border-red-200'
                          }`}
                        >
                          {isInQueue ? 'Sudah Ada' : '+ Tambah'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#E6E1DA] bg-stone-50 flex items-center justify-between shrink-0">
              <span className="text-[11px] text-[#645D55]">
                {(activeSession.productQueue || [activeSession.productNama]).length} menu siap diujikan berurutan.
              </span>
              <button
                type="button"
                onClick={() => setIsManageQueueOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#96171B] hover:bg-[#7D1216] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                Selesai Mengatur
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: TAUTAN & PENGATURAN GOOGLE SPREADSHEET (HARA TC)
          =================================================================== */}
      {isSheetLinkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E6E1DA] shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col text-[#181411] animate-in fade-in zoom-in-95 duration-150 overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#E6E1DA] flex items-center justify-between shrink-0 bg-emerald-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <FileSpreadsheet size={20} />
                </div>
                <div>
                  <h3 className="font-black text-sm sm:text-base text-[#181411]">
                    Tautan & Pengaturan Google Spreadsheet
                  </h3>
                  <p className="text-[11px] text-[#645D55]">
                    Pusat rekap data penilaian otomatis multi-perangkat HARA TC
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSheetLinkModalOpen(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {/* Card Link Dokumen Spreadsheet */}
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E6E1DA] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="font-bold text-[#181411] uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <FileSpreadsheet size={14} className="text-emerald-700" />
                    <span>1. Link Dokumen Google Spreadsheet Anda:</span>
                  </label>
                  <a
                    href="https://sheets.new"
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[10.5px] flex items-center gap-1 transition-colors shrink-0 w-fit"
                  >
                    <ExternalLink size={11} />
                    <span>Buat Sheet Baru di Drive (sheets.new)</span>
                  </a>
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={sheetDocUrlInput}
                    onChange={(e) => setSheetDocUrlInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/1.../edit"
                    className="flex-1 p-2.5 rounded-lg border border-[#E6E1DA] bg-white text-xs font-mono focus:outline-none focus:border-[#96171B]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      saveGoogleSheetDocUrl(sheetDocUrlInput.trim());
                      showToast('Tautan Google Spreadsheet berhasil disimpan!');
                    }}
                    className="px-4 py-2 bg-[#96171B] hover:bg-[#7D1216] text-white font-bold rounded-lg cursor-pointer"
                  >
                    Simpan
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#645D55]">
                  <span>Tempel URL spreadsheet tempat data penilaian diarsipkan.</span>
                  {sheetDocUrlInput && (
                    <a
                      href={sheetDocUrlInput}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-700 hover:text-emerald-900 font-extrabold flex items-center gap-1"
                    >
                      <ExternalLink size={12} />
                      <span>Buka Dokumen Google Sheet Sekarang ↗</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Card Webhook Apps Script */}
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E6E1DA] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-[#181411] uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Zap size={14} className="text-amber-600" />
                    <span>2. URL Webhook Google Apps Script (Otomatisasi Simpan):</span>
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!sheetWebhookUrlInput.trim()) {
                        showToast('Harap masukkan URL Webhook terlebih dahulu.');
                        return;
                      }
                      setSheetModalTesting(true);
                      setSheetModalTestResult(null);
                      try {
                        const res = await testGoogleSheetWebhook(sheetWebhookUrlInput.trim());
                        setSheetModalTestResult(res);
                        showToast(res.message);
                      } catch (err: any) {
                        setSheetModalTestResult({ success: false, message: err.message || 'Koneksi gagal' });
                      } finally {
                        setSheetModalTesting(false);
                      }
                    }}
                    disabled={sheetModalTesting}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer disabled:opacity-50"
                  >
                    {sheetModalTesting ? 'Menguji...' : 'Uji Koneksi Webhook'}
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={sheetWebhookUrlInput}
                    onChange={(e) => setSheetWebhookUrlInput(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="flex-1 p-2.5 rounded-lg border border-[#E6E1DA] bg-white text-xs font-mono focus:outline-none focus:border-[#96171B]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      saveGoogleSheetWebhookUrl(sheetWebhookUrlInput.trim());
                      showToast('URL Webhook berhasil disimpan!');
                    }}
                    className="px-4 py-2 bg-[#96171B] hover:bg-[#7D1216] text-white font-bold rounded-lg cursor-pointer"
                  >
                    Simpan
                  </button>
                </div>

                {sheetModalTestResult && (
                  <div className={`p-2.5 rounded-lg text-xs font-medium border ${
                    sheetModalTestResult.success ? 'bg-emerald-50 text-emerald-900 border-emerald-200' : 'bg-rose-50 text-rose-900 border-rose-200'
                  }`}>
                    {sheetModalTestResult.message}
                  </div>
                )}
              </div>

              {/* Panduan 4 Langkah Pasang Script */}
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-950 space-y-1.5 leading-relaxed">
                <span className="font-extrabold text-amber-900 block text-xs">Petunjuk Penggunaan:</span>
                <p>1. Buka Google Sheet Anda (atau klik tombol hijau "Buat Sheet Baru" di atas).</p>
                <p>2. Salin link URL browser dokumen Anda dan tempel di kotak nomor 1 di atas lalu klik <strong>Simpan</strong>.</p>
                <p>3. Di menu Google Sheet, pilih menu <strong>Ekstensi</strong> &rarr; <strong>Apps Script</strong>. Hapus isinya lalu klik tombol di bawah untuk <strong>Salin Kode Apps Script</strong> dan tempel di sana.</p>
                <p>4. Klik <strong>Deploy</strong> &rarr; <strong>New deployment</strong> &rarr; Pilih type <strong>Web app</strong>, atur akses ke <strong>Anyone</strong>, lalu salin Web app URL ke kotak nomor 2 di atas.</p>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E1DA]">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(HARA_APPS_SCRIPT_TEMPLATE);
                    setSheetModalCopiedScript(true);
                    setTimeout(() => setSheetModalCopiedScript(false), 2500);
                    showToast('Kode Google Apps Script berhasil disalin ke clipboard!');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {sheetModalCopiedScript ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  <span>{sheetModalCopiedScript ? 'Script Berhasil Disalin!' : 'Salin Kode Google Apps Script'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportPenilaianToCSV(filteredHistoryList)}
                    className="px-3.5 py-2 rounded-lg bg-white hover:bg-stone-50 border border-[#E6E1DA] text-xs font-bold text-[#181411] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download size={13} className="text-[#96171B]" />
                    <span>Unduh CSV / Excel Langsung</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncAllToGoogleSheets}
                    disabled={isSyncingAllSheets}
                    className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw size={13} className={isSyncingAllSheets ? 'animate-spin' : ''} />
                    <span>Kirim Semua Riwayat ({filteredHistoryList.length})</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 border-t border-[#E6E1DA] bg-stone-50 flex items-center justify-between shrink-0">
              <span className="text-[11px] text-[#645D55]">
                {sheetDocUrlInput ? '✅ Tautan Google Sheet aktif' : '⚠️ Belum ada tautan dokumen'}
              </span>
              <button
                type="button"
                onClick={() => setIsSheetLinkModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-white border border-[#E6E1DA] hover:bg-stone-100 text-xs font-bold text-[#181411] cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modern In-App Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModalConfig.isOpen}
        title={confirmModalConfig.title}
        message={confirmModalConfig.message}
        detailText={confirmModalConfig.detailText}
        confirmLabel="Ya, Hapus Data"
        cancelLabel="Batal"
        isDestructive={true}
        onConfirm={confirmModalConfig.onConfirm}
        onCancel={() => setConfirmModalConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
