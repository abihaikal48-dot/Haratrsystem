import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AnimatedProgressBar,
  AnimatedScoreValue,
  HARA_SPRING,
  HARA_TRANSITION,
} from '../ui/MotionPrimitives';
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
import { getActiveMasterProducts } from '../../lib/sopProductCatalog';
import {
  type PracticeLaunchIntent,
  resolveSnapshotTasksForCrew,
} from '../../lib/smartTaskAllocator';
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
import { BatchSearchDropdown } from '../ui/BatchSearchDropdown';
import { HaraSelect } from '../ui/HaraSelect';
import { OutletNameCombobox } from '../ui/OutletNameCombobox';
import { LiveMultiTimerDock } from './LiveMultiTimerDock';
import { resolveOrCreateOutletByName, stripHaraPrefix } from '../../lib/outletAutoCode';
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
  launchIntent?: PracticeLaunchIntent | null;
  onLaunchIntentHandled?: () => void;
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
  launchIntent,
  onLaunchIntentHandled,
}) => {
  const [menuStripFilter, setMenuStripFilter] = useState<'sk' | 'all'>('sk');
  const lastHandledLaunchKeyRef = useRef<string | null>(null);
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
    const allBatches = db.getOnboardingBatches();
    const sortedNewest = [...allBatches].sort((a, b) =>
      String(b.tanggal_mulai || '').localeCompare(String(a.tanggal_mulai || ''))
    );
    const defaultNewestId = sortedNewest[0]?.id || 'ALL';
    try {
      const saved = localStorage.getItem('hara_onboarding_selected_batch_id');
      if (saved && (saved === 'ALL' || allBatches.some((b) => b.id === saved))) {
        return saved;
      }
    } catch {}
    return defaultNewestId;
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
      // 1. Gather from all batches (urutan terbaru dulu agar batch_id selalu merujuk batch terbaru kru)
      const sortedBatches = [...batches].sort((a, b) =>
        String(b.tanggal_mulai || '').localeCompare(String(a.tanggal_mulai || ''))
      );
      sortedBatches.forEach(b => {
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
                  batch_id: b.id,
                  jabatan: p.jabatan || 'Kru (Onboarding TC)',
                  tanggal_masuk: p.tanggal_masuk || b.tanggal_mulai || '2026-10-30',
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
          batch_id: currentBatch.id,
          jabatan: p.jabatan || 'Kru (Onboarding TC)',
          tanggal_masuk: p.tanggal_masuk || currentBatch.tanggal_mulai || '2026-10-30',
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
    const merged = HARA_ONBOARDING_PRODUCTS_MASTER.map(mp => {
      const custom = customMap[mp.id];
      if (custom) {
        if (mp.id === 'd1-s2-spinach' && custom.stdDetik === 360) {
          return mp;
        }
        return { ...mp, ...custom };
      }
      return mp;
    }).concat(customProducts.filter(cp => !HARA_ONBOARDING_PRODUCTS_MASTER.some(mp => mp.id === cp.id)));
    return getActiveMasterProducts(merged);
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
  const [showExtraObsNotes, setShowExtraObsNotes] = useState<boolean>(false);
  const [showSessionSettings, setShowSessionSettings] = useState<boolean>(false);
  const [showMultiTimerDock, setShowMultiTimerDock] = useState<boolean>(false);
  const [batchQueueFilter, setBatchQueueFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [lastSavedBanner, setLastSavedBanner] = useState<{
    namaKru: string;
    produkNama: string;
    skor: number;
    status: string;
  } | null>(null);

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

  // Direct launch handler from Pembagi Tugas & SK
  useEffect(() => {
    if (!launchIntent || launchIntent.key === lastHandledLaunchKeyRef.current) return;
    lastHandledLaunchKeyRef.current = launchIntent.key;

    const latestBatches = db.getOnboardingBatches();
    setBatches(latestBatches);
    setActiveSubTab('produk');
    setMenuStripFilter('sk');
    setLastSavedBanner(null);

    if (launchIntent.batchId && latestBatches.some((b) => b.id === launchIntent.batchId)) {
      setSelectedBatchId(launchIntent.batchId);
    }

    const targetProd = findProductDefinition(launchIntent.productName);
    const normalizedQueue = Array.from(
      new Set(
        [launchIntent.productName, ...(launchIntent.productQueue || [])]
          .filter(Boolean)
          .map((n) => findProductDefinition(n).nama)
      )
    );
    const targetIdx = Math.max(0, normalizedQueue.indexOf(targetProd.nama));
    const normCrewName = launchIntent.namaKru.trim().toLowerCase();
    const nowMs = Date.now();

    setSessions((prev) => {
      const existing = prev.find(
        (s) =>
          !s.isManualName &&
          (s.kruId === launchIntent.kruId ||
            (s.namaKru || '').trim().toLowerCase() === normCrewName)
      );

      if (existing) {
        const currProd = existing.productNama;
        const currSnapshot: ProductPracticeState = {
          timerSeconds: resolveLiveElapsedSeconds(existing, nowMs),
          timerBaseSeconds:
            typeof existing.timerBaseSeconds === 'number'
              ? existing.timerBaseSeconds
              : existing.timerSeconds,
          timerStartedAt: existing.isTimerRunning ? existing.timerStartedAt || nowMs : null,
          isTimerRunning: existing.isTimerRunning,
          stepChecklist: existing.stepChecklist,
          knowledgeAnswers: existing.knowledgeAnswers,
          skorKnowledge: existing.skorKnowledge,
          suhuMinyakProbe: existing.suhuMinyakProbe,
          gramaturAktual: existing.gramaturAktual,
          catatanTrainer: existing.catatanTrainer,
          catatanKebersihan: existing.catatanKebersihan,
          catatanKerjasama: existing.catatanKerjasama,
        };
        const updatedStates: Record<string, ProductPracticeState> = {
          ...(existing.productStates || {}),
          [currProd]: currSnapshot,
        };
        const targetState = updatedStates[targetProd.nama];
        const nextSteps = resolveStepsForProduct(targetProd, targetState?.stepChecklist);
        const nextTimerSec = targetState ? resolveLiveElapsedSeconds(targetState, nowMs) : 0;
        const nextRunning = targetState ? !!targetState.isTimerRunning : false;

        setActiveTabId(existing.id);
        return prev.map((s) =>
          s.id === existing.id
            ? {
                ...s,
                outletCode: launchIntent.kodeOutlet || s.outletCode,
                productQueue: normalizedQueue,
                currentProductIndex: targetIdx,
                productNama: targetProd.nama,
                day: launchIntent.day,
                station: targetProd.station === 'Station 2' ? 'Station 2' : 'Station 1',
                batch: targetProd.batch,
                timerSeconds: nextTimerSec,
                timerBaseSeconds: targetState
                  ? typeof targetState.timerBaseSeconds === 'number'
                    ? targetState.timerBaseSeconds
                    : nextTimerSec
                  : 0,
                timerStartedAt: nextRunning ? targetState?.timerStartedAt || nowMs : null,
                isTimerRunning: nextRunning,
                stepChecklist: nextSteps,
                knowledgeAnswers: targetState
                  ? targetState.knowledgeAnswers
                  : { 0: true, 1: true, 2: true, 3: true, 4: true },
                skorKnowledge: targetState ? targetState.skorKnowledge : 100,
                gramaturAktual: targetState
                  ? targetState.gramaturAktual
                  : targetProd.targetGramatur || 0,
                catatanTrainer: targetState
                  ? targetState.catatanTrainer || ''
                  : s.productNotes?.[targetProd.nama] || '',
                productStates: updatedStates,
                isSaved: false,
              }
            : s
        );
      }

      const fresh: AssessmentSessionTab = {
        id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kruId: launchIntent.kruId,
        namaKru: launchIntent.namaKru,
        isManualName: false,
        manualNameInput: '',
        outletCode: launchIntent.kodeOutlet || 'Kantor Lempongsari',
        day: launchIntent.day,
        batch: targetProd.batch,
        station: targetProd.station === 'Station 2' ? 'Station 2' : 'Station 1',
        productNama: targetProd.nama,
        productQueue: normalizedQueue,
        currentProductIndex: targetIdx,
        completedProducts: [],
        timerSeconds: 0,
        timerBaseSeconds: 0,
        timerStartedAt: null,
        isTimerRunning: false,
        suhuMinyakProbe: 0,
        gramaturAktual: targetProd.targetGramatur || 0,
        stepChecklist: resolveStepsForProduct(targetProd),
        knowledgeAnswers: { 0: true, 1: true, 2: true, 3: true, 4: true },
        skorKnowledge: 100,
        catatanTrainer: '',
        catatanKebersihan: '',
        catatanKerjasama: '',
        productNotes: {},
        productStates: {},
        isSaved: false,
      };
      setActiveTabId(fresh.id);
      return [...prev, fresh];
    });

    showToast(
      `Tugas ${launchIntent.skLabel}: ${launchIntent.namaKru} — ${targetProd.nama} (${normalizedQueue.length} menu)`
    );
    onLaunchIntentHandled?.();
  }, [launchIntent?.key]);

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

  // Terapkan paket preset menu SOP dalam 1 klik (Day 1 / Day 2 / Station 1 / Station 2)
  const handleApplyProductPreset = (presetKey: 'DAY1' | 'DAY2' | 'ST1' | 'ST2') => {
    if (!activeSession) return;
    const matched = allAvailableProducts.filter((p) => {
      if (presetKey === 'DAY1') return p.day === 'Day 1';
      if (presetKey === 'DAY2') return p.day === 'Day 2';
      if (presetKey === 'ST1') return p.station === 'Station 1';
      if (presetKey === 'ST2') return p.station === 'Station 2';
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
        if (!matchName && !matchStation && !matchDesc) return false;
      }
      if (pickerDayFilter !== 'ALL' && p.day !== pickerDayFilter) return false;
      if (pickerStationFilter !== 'ALL' && p.station !== pickerStationFilter) return false;
      return true;
    });
  }, [allAvailableProducts, productSearchQuery, pickerDayFilter, pickerStationFilter]);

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

  // Real-time independent stopwatch toggle for ANY crew card in LiveMultiTimerDock
  const applySpecificSessionTimerAction = (sessionId: string, action: 'start' | 'pause' | 'reset') => {
    const nowMs = Date.now();
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const currProdKey = s.productNama;
        if (action === 'start') {
          const started = buildStartTimerFields(resolveLiveElapsedSeconds(s, nowMs), nowMs);
          return {
            ...s,
            ...started,
            productStates: {
              ...(s.productStates || {}),
              [currProdKey]: {
                ...(s.productStates?.[currProdKey] || {
                  stepChecklist: s.stepChecklist,
                  knowledgeAnswers: s.knowledgeAnswers,
                  skorKnowledge: s.skorKnowledge,
                  suhuMinyakProbe: s.suhuMinyakProbe,
                  gramaturAktual: s.gramaturAktual,
                  catatanTrainer: s.catatanTrainer,
                }),
                ...started,
              },
            },
          };
        }
        if (action === 'pause') {
          const stopped = buildStopTimerFields(s, nowMs);
          return {
            ...s,
            ...stopped,
            productStates: {
              ...(s.productStates || {}),
              [currProdKey]: {
                ...(s.productStates?.[currProdKey] || {
                  stepChecklist: s.stepChecklist,
                  knowledgeAnswers: s.knowledgeAnswers,
                  skorKnowledge: s.skorKnowledge,
                  suhuMinyakProbe: s.suhuMinyakProbe,
                  gramaturAktual: s.gramaturAktual,
                  catatanTrainer: s.catatanTrainer,
                }),
                ...stopped,
              },
            },
          };
        }
        return {
          ...s,
          timerSeconds: 0,
          timerBaseSeconds: 0,
          timerStartedAt: null,
          isTimerRunning: false,
          productStates: {
            ...(s.productStates || {}),
            [currProdKey]: {
              ...(s.productStates?.[currProdKey] || {
                stepChecklist: s.stepChecklist,
                knowledgeAnswers: s.knowledgeAnswers,
                skorKnowledge: s.skorKnowledge,
                suhuMinyakProbe: s.suhuMinyakProbe,
                gramaturAktual: s.gramaturAktual,
                catatanTrainer: s.catatanTrainer,
              }),
              timerSeconds: 0,
              timerBaseSeconds: 0,
              timerStartedAt: null,
              isTimerRunning: false,
            },
          },
        };
      })
    );
  };

  // Start or Pause ALL timers simultaneously
  const applyAllTimersAction = (action: 'start_all' | 'pause_all') => {
    const nowMs = Date.now();
    setSessions((prev) =>
      prev.map((s) => {
        const currProdKey = s.productNama;
        if (action === 'start_all') {
          if (s.isTimerRunning) return s;
          const started = buildStartTimerFields(resolveLiveElapsedSeconds(s, nowMs), nowMs);
          return {
            ...s,
            ...started,
            productStates: {
              ...(s.productStates || {}),
              [currProdKey]: {
                ...(s.productStates?.[currProdKey] || {
                  stepChecklist: s.stepChecklist,
                  knowledgeAnswers: s.knowledgeAnswers,
                  skorKnowledge: s.skorKnowledge,
                  suhuMinyakProbe: s.suhuMinyakProbe,
                  gramaturAktual: s.gramaturAktual,
                  catatanTrainer: s.catatanTrainer,
                }),
                ...started,
              },
            },
          };
        }
        if (!s.isTimerRunning) return s;
        const stopped = buildStopTimerFields(s, nowMs);
        return {
          ...s,
          ...stopped,
          productStates: {
            ...(s.productStates || {}),
            [currProdKey]: {
              ...(s.productStates?.[currProdKey] || {
                stepChecklist: s.stepChecklist,
                knowledgeAnswers: s.knowledgeAnswers,
                skorKnowledge: s.skorKnowledge,
                suhuMinyakProbe: s.suhuMinyakProbe,
                gramaturAktual: s.gramaturAktual,
                catatanTrainer: s.catatanTrainer,
              }),
              ...stopped,
            },
          },
        };
      })
    );
    showToast(action === 'start_all' ? 'Semua stopwatch kru dijalankan serentak.' : 'Semua stopwatch kru dijeda.');
  };

  // 1-Tap Finish & Focus Detailed Grading Form
  const handleFinishAndGradeSession = (sessionId: string) => {
    applySpecificSessionTimerAction(sessionId, 'pause');
    setLastSavedBanner(null);
    setActiveTabId(sessionId);
    requestAnimationFrame(() => {
      const el = document.getElementById('hara-active-grading-cockpit');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  // Non-interruptive Quick Add Crew into LiveMultiTimerDock
  const handleQuickAddNewCrewInKitchen = (payload: {
    kru?: Kru;
    manualName?: string;
    productName: string;
    autoStart: boolean;
  }) => {
    const nowMs = Date.now();
    if (payload.manualName) {
      const created = createNewSession(undefined, payload.productName);
      const started = payload.autoStart ? buildStartTimerFields(0, nowMs) : {};
      const nextSession: AssessmentSessionTab = {
        ...created,
        ...started,
        isManualName: true,
        manualNameInput: payload.manualName,
        namaKru: payload.manualName,
      };
      setSessions((prev) => [...prev, nextSession]);
      setActiveTabId(nextSession.id);
      showToast(`${payload.manualName} ditambahkan ke papan timer (${payload.productName}).`);
      return;
    }

    if (payload.kru) {
      const existing = sessions.find((s) => !s.isManualName && s.kruId === payload.kru!.id && s.productNama === payload.productName);
      if (existing) {
        setActiveTabId(existing.id);
        if (payload.autoStart && !existing.isTimerRunning) {
          applySpecificSessionTimerAction(existing.id, 'start');
        }
        showToast(`Beralih ke kartu aktif ${payload.kru.nama_kru}.`);
        return;
      }
      const created = createNewSession(payload.kru, payload.productName);
      const started = payload.autoStart ? buildStartTimerFields(0, nowMs) : {};
      const nextSession: AssessmentSessionTab = { ...created, ...started };
      setSessions((prev) => [...prev, nextSession]);
      setActiveTabId(nextSession.id);
      showToast(`${payload.kru.nama_kru} ditambahkan (${payload.productName}).`);
    }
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
    const latestOutlets = db.getTable<Outlet>('outlets');
    const resolved = manualOutletInput.trim()
      ? resolveOrCreateOutletByName(manualOutletInput.trim(), latestOutlets, (newOut) => {
          db.insertRow('outlets', newOut);
        })
      : null;

    if (resolved?.created) {
      setOutlets(db.getTable<Outlet>('outlets'));
    }

    const displayOutletName = resolved
      ? stripHaraPrefix(resolved.outlet.nama_outlet)
      : (manualOutletInput.trim() || 'Kantor Lempongsari');

    const newParticipant = {
      kru_id: `kru-m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      nama_kru: cleanNama,
      kode_outlet: displayOutletName,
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
    setManualOutletInput('');
    setIsAddingManualParticipant(false);
    showToast(
      resolved?.created
        ? `Peserta "${cleanNama}" & outlet "${resolved.outlet.nama_outlet}" (${resolved.outlet.kode_outlet}) ditambahkan.`
        : `Peserta "${cleanNama}" ditambahkan ke daftar batch.`
    );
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

    // Auto save any new manual participants into Master Kru (kru table) & resolve outlet code
    const existingKrus = db.getTable<Kru>('kru');
    const latestOutlets = db.getTable<Outlet>('outlets');
    const newKrusToSave: Kru[] = [];
    fullBatch.peserta.forEach(p => {
      const exists = existingKrus.some(k => k.nama_kru.toLowerCase().trim() === p.nama_kru.toLowerCase().trim());
      if (!exists) {
        const resolved = p.kode_outlet
          ? resolveOrCreateOutletByName(p.kode_outlet, db.getTable<Outlet>('outlets'), (newOut) => {
              db.insertRow('outlets', newOut);
            })
          : null;
        const newKruItem: Kru = {
          id: p.kru_id || `kru-m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          nama_kru: p.nama_kru,
          divisi: p.divisi || 'Kitchen',
          kode_outlet: resolved?.outlet.kode_outlet || p.kode_outlet || latestOutlets[0]?.kode_outlet || 'HC-LPG01',
          tanggal_masuk: p.tanggal_masuk || new Date().toISOString().split('T')[0],
          status_aktif: 'Aktif',
          catatan: `Manual dimasukkan via Batch ${fullBatch.nama_batch}`,
          created_at: new Date().toISOString(),
        };
        newKrusToSave.push(newKruItem);
      }
    });
    setOutlets(db.getTable<Outlet>('outlets'));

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

  const lastSaveGuardRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });

  // Resolusi batch akurat untuk setiap kru agar data tersimpan di batch yang benar
  const resolveBatchInfoForCrew = (kruId: string, namaKru: string): { batch_id: string; nama_batch: string } => {
    const cleanName = (namaKru || '').trim().toLowerCase();
    const sortedNewest = [...batches].sort((a, b) =>
      String(b.tanggal_mulai || '').localeCompare(String(a.tanggal_mulai || ''))
    );

    const isCrewInBatch = (b: OnboardingBatch | undefined): boolean => {
      if (!b || !Array.isArray(b.peserta)) return false;
      return b.peserta.some(
        (p) =>
          (kruId && p.kru_id === kruId) ||
          (cleanName && (p.nama_kru || '').trim().toLowerCase() === cleanName)
      );
    };

    const crewRegisteredBatch = sortedNewest.find((b) => isCrewInBatch(b));

    if (selectedBatchId !== 'ALL') {
      const selectedObj = batches.find((b) => b.id === selectedBatchId);
      if (selectedObj && (isCrewInBatch(selectedObj) || !crewRegisteredBatch)) {
        return { batch_id: selectedObj.id, nama_batch: selectedObj.nama_batch };
      }
      if (crewRegisteredBatch) {
        return { batch_id: crewRegisteredBatch.id, nama_batch: crewRegisteredBatch.nama_batch };
      }
      if (selectedObj) {
        return { batch_id: selectedObj.id, nama_batch: selectedObj.nama_batch };
      }
    }

    if (crewRegisteredBatch) {
      return { batch_id: crewRegisteredBatch.id, nama_batch: crewRegisteredBatch.nama_batch };
    }

    const fallbackBatch = sortedNewest[0];
    return {
      batch_id: fallbackBatch?.id || '',
      nama_batch: fallbackBatch?.nama_batch || 'Batch Onboarding TC',
    };
  };

  // Builder terpadu untuk mengubah sesi praktik kru menjadi rekaman PenilaianPraktikOnboardingProduk
  const buildPracticeRecordForSession = (
    session: AssessmentSessionTab,
    nowMs: number,
    indexSuffix: number = 0
  ) => {
    const prodDef = findProductDefinition(session.productNama);
    const expectedSteps = prodDef.langkahSOP;
    const isMatched =
      Array.isArray(session.stepChecklist) &&
      session.stepChecklist.length === expectedSteps.length &&
      expectedSteps.every((s, idx) => session.stepChecklist[idx]?.langkah === s.teks);
    const resolvedChecklist = isMatched
      ? session.stepChecklist
      : resolveStepsForProduct(prodDef, session.productStates?.[prodDef.nama]?.stepChecklist);

    const actualTimerSeconds = resolveLiveElapsedSeconds(session, nowMs);
    const stoppedFields = buildStopTimerFields(session, nowMs);

    const scores = calculateOnboardingPracticeScore({
      checklist: resolvedChecklist,
      actualSeconds: actualTimerSeconds,
      targetSeconds: prodDef.stdDetik,
      knowledgeAnswers: session.knowledgeAnswers || {},
      rawKnowledgeFallback: session.skorKnowledge,
      product: prodDef,
      suhuMinyakProbe: session.suhuMinyakProbe,
      skorKebersihan: session.skorKebersihan ?? 90,
      skorKerjasama: session.skorKerjasama ?? 90,
    });

    const finalPenilai = isCustomPenilai ? (customPenilai.trim() || 'Haikal') : namaPenilai;
    const effectiveKruNama = session.isManualName
      ? (session.manualNameInput.trim() || 'Peserta Mandiri')
      : session.namaKru;

    const matchedKru =
      candidateKrus.find((k) => k.id === session.kruId) ||
      kruList.find((k) => k.id === session.kruId);
    const targetOutletPenempatan = resolveRealOutletName(
      getCandidatePlacement(
        effectiveKruNama,
        matchedKru?.outlet_penempatan || matchedKru?.kode_outlet || 'Gito Gati'
      )
    );
    const resolvedBatch = resolveBatchInfoForCrew(session.kruId, effectiveKruNama);

    const cleanKebersihanNote = (session.catatanKebersihan || '').trim();
    const cleanKerjasamaNote = (session.catatanKerjasama || '').trim();
    const baseCatatan = (session.catatanTrainer || '').trim();
    const mergedCatatanParts: string[] = [];
    if (baseCatatan) mergedCatatanParts.push(baseCatatan);
    if (cleanKebersihanNote) mergedCatatanParts.push(`Kebersihan: ${cleanKebersihanNote}`);
    if (cleanKerjasamaNote) mergedCatatanParts.push(`Kerjasama: ${cleanKerjasamaNote}`);
    const finalCatatan =
      mergedCatatanParts.length > 0
        ? mergedCatatanParts.join(' | ')
        : scores.isKompetenMandiri
        ? 'Praktik rapi dan sesuai SOP.'
        : 'Dibutuhkan pendampingan lanjutan.';

    const uniqueSuffix = `${indexSuffix}${Math.random().toString(36).slice(2, 6)}`;
    const record: PenilaianPraktikOnboardingProduk = {
      id: `prak-${nowMs}-${uniqueSuffix}`,
      tanggal: tanggalUji,
      batch_id: resolvedBatch.batch_id,
      nama_batch: resolvedBatch.nama_batch,
      kode_outlet: session.outletCode,
      nama_outlet: targetOutletPenempatan,
      lokasi_tc: 'Kantor Lempongsari',
      outlet_penempatan: targetOutletPenempatan,
      kru_id: session.isManualName ? `manual-${nowMs}-${uniqueSuffix}` : session.kruId,
      nama_kru: effectiveKruNama,
      divisi: prodDef.divisi,
      day: session.day,
      batch_name: session.batch,
      station: prodDef.station,
      station_label: prodDef.station,
      produk_nama: session.productNama,
      tipe_produk: prodDef.tipeProduk || 'satuan',
      produk_gabungan_items: prodDef.komponenProduk,
      waktu_detik: actualTimerSeconds,
      target_detik: prodDef.stdDetik,
      suhu_minyak_aktual: 0,
      gramatur_aktual: prodDef.requiresGramatur ? session.gramaturAktual : 0,
      bobot_versi: SCORING_WEIGHT_VERSION,
      skor_prosedur: scores.skorProsedur,
      skor_waktu: scores.skorWaktu,
      skor_knowledge_awal: scores.skorKnowledgeAwal,
      skor_knowledge: scores.skorKnowledge,
      penalti_knowledge_kritis: scores.knowledgeCappedByCritical,
      subskor_teknis: scores.subskorTeknis,
      skor_akhir: scores.skorAkhir,
      status: scores.statusKelulusan,
      status_kelulusan: scores.statusKelulusan,
      gagal_titik_kritis: scores.hasTitikKritisViolation,
      titik_kritis_gagal_detail: scores.failedCriticalPoints,
      knowledge_questions: scores.linkedQuestions.map((lq) => ({
        question: lq.tanya,
        answerKey: lq.kunci,
        passed: session.knowledgeAnswers?.[lq.index] ?? true,
        linkedStepNomor: lq.linkedStepNomor ?? undefined,
        linkedStepTeks: lq.linkedStepTeks ?? undefined,
        isLinkedKritis: lq.isLinkedKritis,
      })),
      penilai_nama: finalPenilai,
      catatan: finalCatatan,
      catatan_kebersihan: cleanKebersihanNote || undefined,
      catatan_kerjasama: cleanKerjasamaNote || undefined,
      checklist_langkah: (resolvedChecklist || []).map((s) => ({
        nomor: s.nomor,
        langkah: s.langkah,
        tercapai: !!s.tercapai,
        isKritis: !!s.isKritis,
      })),
      created_at: new Date(nowMs + indexSuffix).toISOString(),
    };

    const stoppedProdSnapshot: ProductPracticeState = {
      ...(session.productStates?.[session.productNama] || {
        stepChecklist: resolvedChecklist,
        knowledgeAnswers: session.knowledgeAnswers,
        skorKnowledge: session.skorKnowledge,
        suhuMinyakProbe: 0,
        gramaturAktual: session.gramaturAktual,
        catatanTrainer: session.catatanTrainer,
        catatanKebersihan: session.catatanKebersihan || '',
        catatanKerjasama: session.catatanKerjasama || '',
      }),
      ...stoppedFields,
    };

    return {
      record,
      scores,
      effectiveKruNama,
      actualTimerSeconds,
      stoppedFields,
      stoppedProdSnapshot,
      resolvedChecklist,
    };
  };

  // Handle Save / Submit Individual Assessment (Otomatis menyelesaikan/menghentikan timer produk yang dinilai)
  const handleSaveAssessment = () => {
    if (!activeSession) return;
    const nowMs = Date.now();
    const guardKey = `${activeSession.id}::${activeSession.productNama}`;
    if (lastSaveGuardRef.current.key === guardKey && nowMs - lastSaveGuardRef.current.ts < 650) {
      return;
    }
    lastSaveGuardRef.current = { key: guardKey, ts: nowMs };

    const built = buildPracticeRecordForSession(activeSession, nowMs, 0);
    const currProd = activeSession.productNama;

    // 1. Simpan ke Local Storage, Server Proxy & Supabase Database
    db.savePenilaianPraktikProduk(built.record);
    setHistoryList(db.getPenilaianPraktikProduk());
    setLastSavedBanner({
      namaKru: built.effectiveKruNama,
      produkNama: currProd,
      skor: built.scores.skorAkhir,
      status: built.scores.statusKelulusan,
    });
    updateActiveSession({
      ...built.stoppedFields,
      isSaved: true,
      productStates: {
        ...(activeSession.productStates || {}),
        [currProd]: built.stoppedProdSnapshot,
      },
    });

    // 2. Kirim otomatis ke Google Spreadsheet Webhook
    syncPenilaianToGoogleSheets(built.record).then((sheetRes) => {
      if (sheetRes.success) {
        showToast(`Tersimpan! (${built.effectiveKruNama} - ${currProd} · Skor ${built.scores.skorAkhir})`);
      } else {
        showToast(`Tersimpan ke Database! (${built.effectiveKruNama} - ${currProd} · Skor ${built.scores.skorAkhir})`);
      }
    });

    if (built.scores.isKompetenMandiri) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
    }
  };

  // Handle Save and Advance to next product in queue (1x updateActiveSession agar bebas overwrite)
  const handleSaveAndAdvanceProduct = () => {
    if (!activeSession) return;
    const nowMs = Date.now();
    const guardKey = `${activeSession.id}::${activeSession.productNama}`;
    if (lastSaveGuardRef.current.key === guardKey && nowMs - lastSaveGuardRef.current.ts < 650) {
      return;
    }
    lastSaveGuardRef.current = { key: guardKey, ts: nowMs };

    const built = buildPracticeRecordForSession(activeSession, nowMs, 0);
    const currProd = activeSession.productNama;

    // Simpan ke Local Storage, Server Proxy & Supabase
    db.savePenilaianPraktikProduk(built.record);
    setHistoryList(db.getPenilaianPraktikProduk());
    setLastSavedBanner({
      namaKru: built.effectiveKruNama,
      produkNama: currProd,
      skor: built.scores.skorAkhir,
      status: built.scores.statusKelulusan,
    });
    syncPenilaianToGoogleSheets(built.record).catch(() => {});

    const queue =
      activeSession.productQueue && activeSession.productQueue.length > 0
        ? activeSession.productQueue
        : [currProd];
    const currentIndex = activeSession.currentProductIndex || 0;
    const nextIndex = currentIndex + 1;

    const newCompleted: CompletedProductRecord[] = [
      ...(activeSession.completedProducts || []).filter((cp) => cp.productNama !== currProd),
      {
        productNama: currProd,
        skorAkhir: built.scores.skorAkhir,
        durasiDetik: built.actualTimerSeconds,
        timestamp: new Date(nowMs).toISOString(),
        lulus: built.scores.isKompetenMandiri,
      },
    ];

    const updatedProductStates = {
      ...(activeSession.productStates || {}),
      [currProd]: built.stoppedProdSnapshot,
    };

    if (nextIndex < queue.length) {
      const nextProdName = queue[nextIndex];
      const nextProdDef = findProductDefinition(nextProdName);
      const nextSavedState = updatedProductStates[nextProdDef.nama];

      const nextTimerSeconds = nextSavedState ? resolveLiveElapsedSeconds(nextSavedState, nowMs) : 0;
      const nextIsTimerRunning = nextSavedState ? !!nextSavedState.isTimerRunning : false;
      const nextTimerBaseSeconds = nextSavedState
        ? typeof nextSavedState.timerBaseSeconds === 'number'
          ? nextSavedState.timerBaseSeconds
          : nextTimerSeconds
        : 0;
      const nextTimerStartedAt = nextIsTimerRunning ? nextSavedState?.timerStartedAt || nowMs : null;

      updateActiveSession({
        currentProductIndex: nextIndex,
        productNama: nextProdDef.nama,
        day: nextProdDef.day,
        batch: nextProdDef.batch,
        station: nextProdDef.station === 'Station 2' ? 'Station 2' : 'Station 1',
        suhuMinyakProbe: 0,
        gramaturAktual: nextSavedState ? nextSavedState.gramaturAktual : nextProdDef.targetGramatur || 0,
        stepChecklist: resolveStepsForProduct(nextProdDef, nextSavedState?.stepChecklist),
        knowledgeAnswers: nextSavedState
          ? nextSavedState.knowledgeAnswers
          : { 0: true, 1: true, 2: true, 3: true, 4: true },
        skorKnowledge: nextSavedState ? nextSavedState.skorKnowledge : 100,
        timerSeconds: nextTimerSeconds,
        timerBaseSeconds: nextTimerBaseSeconds,
        timerStartedAt: nextTimerStartedAt,
        isTimerRunning: nextIsTimerRunning,
        catatanTrainer: nextSavedState
          ? nextSavedState.catatanTrainer || ''
          : activeSession.productNotes?.[nextProdDef.nama] || '',
        catatanKebersihan: nextSavedState ? nextSavedState.catatanKebersihan || '' : '',
        catatanKerjasama: nextSavedState ? nextSavedState.catatanKerjasama || '' : '',
        isSaved: false,
        completedProducts: newCompleted,
        productStates: updatedProductStates,
      });

      showToast(`Nilai ${currProd} tersimpan! Beralih ke menu #${nextIndex + 1}: ${nextProdDef.nama}`);
    } else {
      updateActiveSession({
        ...built.stoppedFields,
        completedProducts: newCompleted,
        productStates: updatedProductStates,
        isSaved: true,
      });
      showToast(`Seluruh antrean (${queue.length} menu) untuk ${built.effectiveKruNama} telah selesai dinilai dan tersimpan!`);
    }
  };

  // Simpan serentak seluruh sesi kru yang belum tersimpan secara atomik (1 payload, 0 data hilang)
  const unsavedSessionsCount = useMemo(
    () => sessions.filter((s) => !s.isSaved).length,
    [sessions]
  );

  const handleSaveAllUnsavedSessions = () => {
    const targets = sessions.filter((s) => !s.isSaved);
    if (targets.length === 0) {
      showToast('Semua sesi kru di papan sudah tersimpan.');
      return;
    }
    const nowMs = Date.now();
    const recordsToSave: PenilaianPraktikOnboardingProduk[] = [];
    const builtMap = new Map<string, ReturnType<typeof buildPracticeRecordForSession>>();

    targets.forEach((sess, idx) => {
      const built = buildPracticeRecordForSession(sess, nowMs, idx + 1);
      recordsToSave.push(built.record);
      builtMap.set(sess.id, built);
    });

    db.savePenilaianPraktikProdukBatch(recordsToSave);
    setHistoryList(db.getPenilaianPraktikProduk());

    setSessions((prev) => {
      const next = prev.map((s) => {
        const built = builtMap.get(s.id);
        if (!built) return s;
        return {
          ...s,
          ...built.stoppedFields,
          isSaved: true,
          productStates: {
            ...(s.productStates || {}),
            [s.productNama]: built.stoppedProdSnapshot,
          },
        };
      });
      persistSessionsNow(next);
      return next;
    });

    const firstSaved = recordsToSave[0];
    if (firstSaved) {
      setLastSavedBanner({
        namaKru: `${recordsToSave.length} Kru Sekaligus`,
        produkNama: recordsToSave.map((r) => r.produk_nama).slice(0, 2).join(', ') + (recordsToSave.length > 2 ? ', dll.' : ''),
        skor: Math.round(recordsToSave.reduce((acc, r) => acc + r.skor_akhir, 0) / recordsToSave.length),
        status: `${recordsToSave.length} Tersimpan`,
      });
    }
    showToast(`${recordsToSave.length} penilaian kru berhasil disimpan serentak ke database & Rekapitulasi!`);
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

  // Helper terpadu untuk kontrol stopwatch tunggal
  const applyTimerAction = (mode: 'toggle' | 'stop' | 'target' | 'add30' | 'sub30' | 'reset') => {
    if (!activeSession) return;
    const nowMs = Date.now();
    const currProd = activeSession.productNama;
    const currState = activeSession.productStates?.[currProd];
    const liveSec = resolveLiveElapsedSeconds(activeSession, nowMs);

    let timerFields: ReturnType<typeof buildAdjustTimerFields>;
    if (mode === 'toggle') {
      const nextRunning = !activeSession.isTimerRunning;
      timerFields = nextRunning
        ? buildStartTimerFields(liveSec, nowMs)
        : buildStopTimerFields(activeSession, nowMs);
    } else if (mode === 'stop') {
      timerFields = buildStopTimerFields(activeSession, nowMs);
    } else if (mode === 'target') {
      timerFields = buildAdjustTimerFields(currentProductDef.stdDetik, false, nowMs);
    } else if (mode === 'add30') {
      timerFields = buildAdjustTimerFields(Math.max(0, liveSec + 30), !!activeSession.isTimerRunning, nowMs);
    } else if (mode === 'sub30') {
      timerFields = buildAdjustTimerFields(Math.max(0, liveSec - 30), !!activeSession.isTimerRunning, nowMs);
    } else {
      timerFields = buildAdjustTimerFields(0, false, nowMs);
    }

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

    if (mode === 'stop') {
      showToast(`Timer "${currProd}" dihentikan pada ${formatTime(timerFields.timerSeconds)}.`);
    }
  };

  // Tandai semua pertanyaan Uji Lisan sebagai Paham dalam 1 klik
  const handleMarkAllKnowledgePassed = () => {
    if (!activeSession || !currentProductDef) return;
    const allPassed: Record<number, boolean> = {};
    currentProductDef.autoQuestions.forEach((_, idx) => {
      allPassed[idx] = true;
    });
    updateActiveSession({
      knowledgeAnswers: allPassed,
      skorKnowledge: 100,
    });
  };

  return (
    <div className="space-y-4">
      {/* Toast Alert (bottom-right to avoid overlapping sticky Header) */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            key="opp-toast"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={HARA_TRANSITION}
            className="fixed bottom-20 sm:bottom-6 right-4 sm:right-5 z-50 bg-[#1f1a17] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-xs font-semibold border border-black/20"
          >
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================================
          CLEAN WORKSPACE HEADER: SUB-TABS + ALWAYS-VISIBLE BATCH SELECTOR
          =================================================================== */}
      <div className="bg-white rounded-xl border border-black/8 overflow-hidden">
        {/* Row 1: Sub-Tab Navigation + Direct Batch Selector + Session Toggle */}
        <div className="px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#f4eee6] border border-black/8 overflow-x-auto no-scrollbar scroll-smooth">
            {[
              { id: 'produk' as const, label: 'Penilaian Praktik', icon: UtensilsCrossed, count: null as number | null },
              { id: 'riwayat' as const, label: 'Rekap Nilai', icon: FileText, count: filteredHistoryList.length },
              { id: 'jobdesk' as const, label: 'Catatan Kebersihan & Tim', icon: ClipboardCheck, count: filteredSikapList.length + filteredTimList.length },
            ].map((t) => {
              const Icon = t.icon;
              const isAct = activeSubTab === t.id || (t.id === 'jobdesk' && activeSubTab === 'tim');
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveSubTab(t.id)}
                  className={`relative min-h-[38px] shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isAct
                      ? 'text-[#1f1a17]'
                      : 'text-[#5c534c] hover:text-[#1f1a17]'
                  }`}
                >
                  {isAct && (
                    <motion.span
                      layoutId="onboarding-practice-subtab"
                      transition={HARA_SPRING}
                      className="absolute inset-0 rounded-lg bg-white border border-black/8 shadow-2xs"
                      aria-hidden="true"
                    />
                  )}
                  <Icon size={14} className={`relative z-10 ${isAct ? 'text-[#7a2426]' : 'text-[#837971]'}`} />
                  <span className="relative z-10">{t.label}</span>
                  {t.count !== null && (
                    <span className={`relative z-10 font-mono tabular-nums text-[11px] ${isAct ? 'text-[#7a2426]' : 'text-[#837971]'}`}>
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Direct Batch Selector right on top bar so trainers never hunt for it */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#5c534c] hidden md:inline">Batch:</span>
              <BatchSearchDropdown
                batches={batches}
                selectedBatchId={selectedBatchId}
                onSelectBatch={(bId) => {
                  setSelectedBatchId(bId);
                  setHistoryBatchFilter(bId);
                  const chosenBatch = batches.find((b) => b.id === bId);
                  if (chosenBatch) {
                    updateActiveSession({
                      batch: `${chosenBatch.nomor_batch} - ${chosenBatch.nama_batch}`,
                    });
                  }
                }}
                onCreateNewBatch={handleOpenCreateBatch}
                includeAllOption
                allOptionLabel="Semua Batch"
                compact
                className="w-[215px] sm:w-[270px]"
              />
            </div>

            {activeSubTab === 'produk' && (
              <button
                type="button"
                onClick={() => setShowMultiTimerDock((v) => !v)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  showMultiTimerDock || sessions.length > 1
                    ? 'bg-[#faeeee] text-[#7a2426] border-[#7a2426]/30'
                    : 'bg-white hover:bg-[#faf6f1] text-[#3d3d3d] border-black/10'
                }`}
                title="Buka mode multi-timer untuk menilai beberapa kru sekaligus"
              >
                <Users size={13} className={showMultiTimerDock || sessions.length > 1 ? 'text-[#7a2426]' : 'text-[#5c534c]'} />
                <span>{showMultiTimerDock || sessions.length > 1 ? `Multi-Timer (${sessions.length})` : 'Multi-Timer'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSessionSettings((prev) => !prev)}
              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                showSessionSettings
                  ? 'bg-[#1f1a17] text-white border-[#1f1a17]'
                  : 'bg-[#faf6f1] hover:bg-[#f4eee6] text-[#3d3d3d] border-black/8'
              }`}
              title="Pengaturan Trainer, Tanggal, dan Target Waktu SOP"
            >
              <span className="truncate max-w-[110px]">
                {isCustomPenilai ? (customPenilai || 'Trainer') : namaPenilai}
              </span>
              <ChevronDown
                size={13}
                className={`shrink-0 transition-transform duration-200 ${showSessionSettings ? 'rotate-180' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={handleSyncCohort}
              className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#faf6f1] text-[#5c534c] hover:text-[#1f1a17] border border-black/8 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Sinkronkan Data Terbaru dari Cloud"
            >
              <RefreshCw size={13} />
              <span className="hidden sm:inline">Sinkron</span>
            </button>
          </div>
        </div>

        {/* Collapsible Session Settings Strip */}
        {showSessionSettings && (
          <div className="px-4 py-2.5 bg-[#faf6f1] border-t border-black/6 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#5c534c] text-[11px]">Penilai:</span>
                {!isCustomPenilai ? (
                  <HaraSelect
                    value={namaPenilai}
                    onChange={(val) => {
                      if (val === 'custom') {
                        setIsCustomPenilai(true);
                      } else {
                        setNamaPenilai(val);
                      }
                    }}
                    options={[
                      ...DAFTAR_PENILAI_DEFAULT.map((p) => ({ value: p, label: p })),
                      { value: 'custom', label: '+ Nama Lain...' },
                    ]}
                    compact
                    className="min-w-[165px]"
                  />
                ) : (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={customPenilai}
                      onChange={(e) => setCustomPenilai(e.target.value)}
                      placeholder="Ketik nama penilai..."
                      className="min-h-[34px] py-1 px-2.5 rounded-lg border border-black/8 bg-white text-xs font-semibold focus:border-[#7a2426] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setIsCustomPenilai(false)}
                      className="p-1.5 rounded-lg text-[#837971] hover:text-[#3d3d3d] hover:bg-[#eae2d6] cursor-pointer"
                      aria-label="Kembali ke daftar trainer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#5c534c] text-[11px]">Tanggal:</span>
                <input
                  type="date"
                  value={tanggalUji}
                  onChange={(e) => setTanggalUji(e.target.value)}
                  className="min-h-[34px] py-1 px-2.5 rounded-lg border border-black/8 bg-white text-xs font-semibold text-[#1f1f1f] focus:border-[#7a2426] outline-none"
                />
              </div>

              {selectedBatchId !== 'ALL' && (
                <button
                  type="button"
                  onClick={handleOpenEditBatch}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-black/8 bg-white hover:bg-[#f4eee6] text-[#3d3d3d] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 size={12} />
                  <span>Kelola Peserta Batch</span>
                </button>
              )}
            </div>

            {activeSubTab === 'produk' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleOpenSOPTargetEditor}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Clock size={12} className="text-amber-700" />
                  <span>Ubah Target Waktu SOP</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetActiveDraft}
                  className="min-h-[34px] px-3 py-1 rounded-xl border border-black/8 bg-white hover:bg-[#f4eee6] text-[#5c534c] hover:text-[#1f1a17] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw size={12} />
                  <span>Reset Form</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===================================================================
          SUB-TAB 1: PRAKTIK PRODUK (USER-FRIENDLY BATCH ROSTER + COCKPIT)
          =================================================================== */}
      {activeSubTab === 'produk' && activeSession && (() => {
        const queue = activeSession.productQueue && activeSession.productQueue.length > 0
          ? activeSession.productQueue
          : [activeSession.productNama];
        const currentIdx = activeSession.currentProductIndex || 0;
        const hasNext = (currentIdx + 1) < queue.length;
        const activeDisplayName = activeSession.isManualName
          ? (activeSession.manualNameInput.trim() || 'Peserta Mandiri')
          : activeSession.namaKru;
        const activePlacement = getCandidatePlacement(activeDisplayName);
        const passedStepsCount = activeChecklist.filter((s) => s.tercapai).length;
        const allStepsChecked = activeChecklist.length > 0 && passedStepsCount === activeChecklist.length;
        const passedKnowledgeCount = calculatedScores.linkedQuestions.filter(
          (lq) => activeSession.knowledgeAnswers[lq.index] ?? true
        ).length;
        const allKnowledgePassed =
          calculatedScores.linkedQuestions.length > 0 &&
          passedKnowledgeCount === calculatedScores.linkedQuestions.length;
        const hasExtraNotes = Boolean(
          (activeSession.catatanKebersihan || '').trim() ||
          (activeSession.catatanKerjasama || '').trim()
        );

        // Map skor terakhir peserta aktif untuk tiap menu di batch aktif (indikator anti-dobel input)
        const activeKruLower = activeDisplayName.toLowerCase().trim();
        const savedByProductMap = new Map<string, PenilaianPraktikOnboardingProduk>();
        filteredHistoryList.forEach((h) => {
          const sameKru =
            (!activeSession.isManualName && h.kru_id === activeSession.kruId) ||
            (h.nama_kru || '').toLowerCase().trim() === activeKruLower;
          if (sameKru && h.produk_nama && !savedByProductMap.has(h.produk_nama)) {
            savedByProductMap.set(h.produk_nama, h);
          }
        });

        // Cek apakah kombinasi (kru aktif + produk aktif + batch aktif) sudah pernah dinilai
        const existingSavedForActiveProduct = savedByProductMap.get(currentProductDef.nama) || null;

        // Hitung jumlah produk yang sudah dinilai untuk setiap peserta batch (untuk Daftar Peserta Batch 1-Klik)
        const crewProgressMap = new Map<string, number>();
        const seenCrewProd = new Set<string>();
        filteredHistoryList.forEach((h) => {
          const cKey = (h.nama_kru || '').trim().toLowerCase();
          const pKey = (h.produk_nama || '').trim().toLowerCase();
          if (!cKey || !pKey) return;
          const pair = `${cKey}::${pKey}`;
          if (!seenCrewProd.has(pair)) {
            seenCrewProd.add(pair);
            crewProgressMap.set(cKey, (crewProgressMap.get(cKey) || 0) + 1);
          }
        });

        const activeBatchObj = batches.find((b) => b.id === selectedBatchId);
        const crewAllocation = !activeSession.isManualName
          ? resolveSnapshotTasksForCrew(activeBatchObj, activeSession.kruId, activeDisplayName)
          : null;
        const activeDayAssignedNames = crewAllocation
          ? (currentProductDef.day === 'Day 2' ? crewAllocation.day2Queue : crewAllocation.day1Queue)
          : [];
        const assignedProductsList = activeDayAssignedNames
          .map((nm) => allAvailableProducts.find((p) => p.nama === nm))
          .filter((p): p is OnboardingProductItem => Boolean(p));
        const showAssignedOnly =
          menuStripFilter === 'sk' && assignedProductsList.length > 0;
        const displayedStripProducts = showAssignedOnly
          ? assignedProductsList
          : allAvailableProducts;

        const sameStationProducts = allAvailableProducts.filter((p) =>
          currentProductDef.station === 'Station 2' ? p.station === 'Station 2' : p.station !== 'Station 2'
        );

        const nextUnevaluatedProduct =
          assignedProductsList.find(
            (p) => p.nama !== currentProductDef.nama && !savedByProductMap.has(p.nama)
          ) ||
          sameStationProducts.find(
            (p) => p.nama !== currentProductDef.nama && !savedByProductMap.has(p.nama)
          ) ||
          sameStationProducts.find((p) => p.nama !== currentProductDef.nama) ||
          null;

        const handleJumpToNextProduct = () => {
          setLastSavedBanner(null);
          if (hasNext) {
            const nextIdx = currentIdx + 1;
            switchSessionProduct(queue[nextIdx], nextIdx);
          } else if (nextUnevaluatedProduct) {
            switchSessionProduct(nextUnevaluatedProduct.nama);
          } else {
            setProductSearchQuery('');
            setIsProductPickerOpen(true);
          }
        };

        return (
          <div className="w-full space-y-4">
            {/* POST-SAVE QUICK-NEXT BANNER */}
            {lastSavedBanner && (
              <div className="px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex items-center gap-2.5 text-xs text-emerald-950 min-w-0">
                  <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <span className="font-bold">Penilaian tersimpan!</span>{' '}
                    <span className="text-emerald-800">
                      {lastSavedBanner.namaKru} · {lastSavedBanner.produkNama} ·{' '}
                      <strong className="font-mono tabular-nums">Skor {lastSavedBanner.skor}</strong> ({lastSavedBanner.status})
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleJumpToNextProduct}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {hasNext
                        ? 'Menu Antrean Berikutnya'
                        : nextUnevaluatedProduct
                        ? `Lanjut: ${nextUnevaluatedProduct.nama}`
                        : 'Pilih Menu Lain'}
                    </span>
                    <ChevronRight size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLastSavedBanner(null)}
                    className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                    aria-label="Tutup notifikasi"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* COLLAPSIBLE MULTI-TIMER KITCHEN DOCK (compact 1-line strip in focus mode; full parallel grid when active or >1 crew) */}
            {(showMultiTimerDock || sessions.length > 1) && (
              <LiveMultiTimerDock
                sessions={sessions}
                activeTabId={activeTabId}
                allProducts={allAvailableProducts}
                candidateKrus={candidateKrus}
                getProductTargetSeconds={(prodName) => findProductDefinition(prodName)?.stdDetik || 300}
                getPlacementLabel={(crewName) => getCandidatePlacement(crewName)}
                onSelectSession={(sid) => {
                  setLastSavedBanner(null);
                  setActiveTabId(sid);
                }}
                onToggleSessionTimer={applySpecificSessionTimerAction}
                onFinishAndGradeSession={handleFinishAndGradeSession}
                onToggleAllTimers={applyAllTimersAction}
                onQuickAddCrewSession={handleQuickAddNewCrewInKitchen}
                onOpenBatchMultiPicker={() => setBatchCrewModalOpen(true)}
                onCloseSession={(sid) => handleCloseSession(sid)}
              />
            )}

            {/* MAIN ASSESSMENT WORKSPACE: UNIFIED STICKY LEFT (4) + DIRECT RIGHT COCKPIT (8) */}
            <div id="hara-active-grading-cockpit" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* LEFT STICKY COLUMN: TIMER + SCORE + AUTHORITATIVE BATCH ROSTER */}
              <div className="lg:col-span-4 lg:sticky lg:top-20">
                <div className="p-5 rounded-xl bg-white border border-black/8 space-y-5">
                  {/* 1. SINGLE STOPWATCH (SOS) */}
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#5c534c]">
                        Timer Praktik · Target {(currentProductDef.stdDetik / 60).toFixed(1)} mnt
                      </span>
                      <span className="text-xs font-bold shrink-0">
                        {activeSession.timerSeconds === 0 ? (
                          <span className="text-[#837971] font-medium">Siap</span>
                        ) : activeSession.timerSeconds <= currentProductDef.stdDetik ? (
                          <span className="text-emerald-700 inline-flex items-center gap-1">
                            <CheckCircle2 size={13} />
                            <span>Sesuai SOS</span>
                          </span>
                        ) : activeSession.timerSeconds <= currentProductDef.stdDetik + 30 ? (
                          <span className="text-amber-700 inline-flex items-center gap-1 font-mono tabular-nums">
                            <AlertTriangle size={13} />
                            <span>+{activeSession.timerSeconds - currentProductDef.stdDetik}d</span>
                          </span>
                        ) : (
                          <span className="text-rose-700 inline-flex items-center gap-1 font-mono tabular-nums">
                            <ShieldAlert size={13} />
                            <span>+{activeSession.timerSeconds - currentProductDef.stdDetik}d</span>
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Clean Timer Display */}
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-4xl sm:text-5xl font-black font-mono tabular-nums tracking-tight text-[#1f1a17] leading-none">
                        {formatTime(activeSession.timerSeconds)}
                      </div>
                      <span className="text-xs text-[#837971] font-mono tabular-nums">
                        {(activeSession.timerSeconds / 60).toFixed(1)} / {(currentProductDef.stdDetik / 60).toFixed(1)} mnt
                      </span>
                    </div>

                    {/* Compositor-only Slim Progress Bar (scaleX) */}
                    <AnimatedProgressBar
                      value={(activeSession.timerSeconds / Math.max(1, currentProductDef.stdDetik)) * 100}
                      tone={
                        activeSession.timerSeconds <= currentProductDef.stdDetik
                          ? 'emerald'
                          : activeSession.timerSeconds <= currentProductDef.stdDetik + 30
                          ? 'amber'
                          : 'rose'
                      }
                      heightClass="h-2"
                      label="Progres durasi praktik produk"
                    />

                    {/* Primary Timer Controls */}
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => applyTimerAction('toggle')}
                        className={`col-span-2 min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold text-white transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                          activeSession.isTimerRunning
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-[#7a2426] hover:bg-[#631c1e]'
                        }`}
                      >
                        {activeSession.isTimerRunning ? <Pause size={15} /> : <Play size={15} />}
                        <span>
                          {activeSession.isTimerRunning
                            ? 'Jeda'
                            : activeSession.timerSeconds > 0
                            ? 'Lanjutkan'
                            : 'Mulai'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={!activeSession.isTimerRunning && activeSession.timerSeconds === 0}
                        onClick={() => applyTimerAction('stop')}
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-[#f4eee6] hover:bg-[#eae2d6] disabled:opacity-35 disabled:cursor-not-allowed text-[#1f1f1f] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        title="Hentikan timer dan kunci waktu akhir"
                      >
                        <Square size={11} className="fill-current" />
                        <span>Stop</span>
                      </button>
                    </div>

                    {/* Quiet Quick-Adjust Row */}
                    <div className="flex items-center justify-between gap-1 text-[11px] text-[#5c534c]">
                      <button
                        type="button"
                        onClick={() => applyTimerAction('target')}
                        className="px-2 py-1 rounded-lg hover:bg-[#f4eee6] hover:text-[#1f1a17] font-semibold transition-colors cursor-pointer"
                      >
                        Pas Target
                      </button>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => applyTimerAction('sub30')}
                          className="px-2 py-1 rounded-lg hover:bg-[#f4eee6] hover:text-[#1f1a17] font-mono font-semibold transition-colors cursor-pointer"
                        >
                          -30d
                        </button>
                        <button
                          type="button"
                          onClick={() => applyTimerAction('add30')}
                          className="px-2 py-1 rounded-lg hover:bg-[#f4eee6] hover:text-[#1f1a17] font-mono font-semibold transition-colors cursor-pointer"
                        >
                          +30d
                        </button>
                        <button
                          type="button"
                          onClick={() => applyTimerAction('reset')}
                          className="px-2 py-1 rounded-lg hover:bg-[#f4eee6] hover:text-[#1f1a17] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          title="Reset stopwatch ke 00:00"
                        >
                          <RotateCcw size={11} />
                          <span>Reset</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Produk Gabungan Info (if applicable) */}
                  {currentProductDef.tipeProduk === 'gabungan' && currentProductDef.komponenProduk && currentProductDef.komponenProduk.length > 0 && (
                    <div className="p-3 rounded-xl border border-amber-200/80 bg-amber-50/50 text-xs space-y-0.5">
                      <div className="text-[11px] font-bold text-amber-950">
                        Paket Gabungan ({currentProductDef.komponenProduk.length} Menu)
                      </div>
                      <div className="text-[11px] text-[#3d3d3d] leading-relaxed">
                        {currentProductDef.komponenProduk.join(' · ')}
                      </div>
                    </div>
                  )}

                  {/* 2. CALM COMPACT SCORE SUMMARY (LIGHT SURFACE) */}
                  <div className="pt-4 border-t border-black/6 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-medium text-[#5c534c]">Skor Akhir · KKM 70</div>
                        <div className="text-3xl font-bold font-mono tabular-nums text-[#1f1a17] mt-0.5 leading-none">
                          <AnimatedScoreValue value={calculatedScores.skorAkhir} />
                          <span className="text-xs font-normal text-[#837971] ml-1">/ 100</span>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold inline-flex items-center gap-1 ${
                          calculatedScores.isKompetenMandiri
                            ? 'text-emerald-700'
                            : calculatedScores.isLulusKompeten
                            ? 'text-sky-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {calculatedScores.isKompetenMandiri ? (
                          <>
                            <CheckCircle2 size={14} />
                            <span>Lulus Mahir</span>
                          </>
                        ) : calculatedScores.isLulusKompeten ? (
                          <>
                            <CheckCircle2 size={14} />
                            <span>Lulus Kompeten</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle size={14} />
                            <span>Remedial</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Crisp 3-Column Breakdown */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2 rounded-xl bg-[#faf6f1] border border-black/6">
                        <div className="text-[11px] text-[#5c534c] font-medium">SOP 50%</div>
                        <div className="text-sm font-bold font-mono tabular-nums text-[#1f1a17] mt-0.5">
                          {calculatedScores.skorProsedur}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-[#faf6f1] border border-black/6">
                        <div className="text-[11px] text-[#5c534c] font-medium">Waktu 30%</div>
                        <div className="text-sm font-bold font-mono tabular-nums text-[#1f1a17] mt-0.5">
                          {calculatedScores.skorWaktu}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-[#faf6f1] border border-black/6">
                        <div className="text-[11px] text-[#5c534c] font-medium">Lisan 20%</div>
                        <div className="text-sm font-bold font-mono tabular-nums text-[#1f1a17] mt-0.5">
                          {calculatedScores.skorKnowledge}
                        </div>
                      </div>
                    </div>

                    {/* Titik Kritis Violation Notice (only when triggered) */}
                    {calculatedScores.hasTitikKritisViolation && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2 leading-relaxed">
                        <ShieldAlert size={15} className="shrink-0 text-[#a63232] mt-0.5" />
                        <span>
                          Titik Kritis belum tercapai: skor akhir otomatis dibatasi maksimal 69 (Remedial).
                        </span>
                      </div>
                    )}
                  </div>

                  {/* 3. AUTHORITATIVE MULTI-PESERTA BATCH ROSTER (single source of truth on desktop) */}
                  {candidateKrus.length > 0 && (() => {
                    const assessedCrewCount = candidateKrus.filter(
                      (k) => (crewProgressMap.get(k.nama_kru.trim().toLowerCase()) || 0) > 0
                    ).length;
                    const visibleBatchKrus = candidateKrus.filter((k) => {
                      const cnt = crewProgressMap.get(k.nama_kru.trim().toLowerCase()) || 0;
                      if (batchQueueFilter === 'todo') return cnt === 0;
                      if (batchQueueFilter === 'done') return cnt > 0;
                      return true;
                    });
                    const activeCrewIdx = candidateKrus.findIndex(
                      (k) =>
                        !activeSession.isManualName &&
                        (activeSession.kruId === k.id ||
                          activeSession.namaKru.trim().toLowerCase() === k.nama_kru.trim().toLowerCase())
                    );
                    const nextCrew =
                      candidateKrus.length > 1
                        ? candidateKrus[(activeCrewIdx + 1) % candidateKrus.length]
                        : null;
                    return (
                      <div className="pt-4 border-t border-black/6 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1f1a17] inline-flex items-center gap-1.5">
                            <Users size={13} className="text-[#7a2426]" />
                            <span>Peserta Batch</span>
                            <span className="font-mono tabular-nums font-semibold text-[#5c534c]">
                              · {assessedCrewCount}/{candidateKrus.length}
                            </span>
                          </span>
                          <div className="inline-flex items-center gap-2 text-[11px]">
                            <button
                              type="button"
                              onClick={() => {
                                setCrewPickerMode('replace');
                                setCrewPickerSearch('');
                                setCrewPickerFilter('ALL');
                                setIsCrewPickerOpen(true);
                              }}
                              className="font-semibold text-[#5c534c] hover:text-[#7a2426] cursor-pointer"
                            >
                              Cari
                            </button>
                            <span className="text-[#b5aba2]">·</span>
                            <button
                              type="button"
                              onClick={() => {
                                setBatchCrewSearch('');
                                setBatchCrewFilter('ALL');
                                setBatchCrewModalOpen(true);
                                setShowMultiTimerDock(true);
                              }}
                              className="font-semibold text-[#7a2426] hover:underline cursor-pointer"
                            >
                              + Paralel
                            </button>
                          </div>
                        </div>

                        {/* Filter segmented control */}
                        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#f4eee6] text-[11px] font-semibold">
                          {[
                            { id: 'all' as const, label: `Semua (${candidateKrus.length})` },
                            { id: 'todo' as const, label: `Belum (${candidateKrus.length - assessedCrewCount})` },
                            { id: 'done' as const, label: `Dinilai (${assessedCrewCount})` },
                          ].map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setBatchQueueFilter(f.id)}
                              className={`py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                                batchQueueFilter === f.id
                                  ? 'bg-white text-[#1f1a17] shadow-2xs'
                                  : 'text-[#5c534c] hover:text-[#1f1a17]'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>

                        <div className="max-h-[216px] overflow-y-auto pr-0.5 space-y-1">
                          {visibleBatchKrus.length === 0 ? (
                            <div className="py-4 text-center text-[11px] text-[#837971]">
                              Tidak ada kru pada filter ini.
                            </div>
                          ) : (
                            visibleBatchKrus.map((k) => {
                              const isSelected =
                                !activeSession.isManualName &&
                                (activeSession.kruId === k.id ||
                                  activeSession.namaKru.trim().toLowerCase() === k.nama_kru.trim().toLowerCase());
                              const openSess = sessions.find(
                                (s) =>
                                  !s.isManualName &&
                                  (s.kruId === k.id ||
                                    s.namaKru.trim().toLowerCase() === k.nama_kru.trim().toLowerCase())
                              );
                              const doneProdCount =
                                crewProgressMap.get(k.nama_kru.trim().toLowerCase()) || 0;
                              return (
                                <button
                                  key={`queue-${k.id}`}
                                  type="button"
                                  onClick={() => {
                                    setLastSavedBanner(null);
                                    if (openSess) {
                                      setActiveTabId(openSess.id);
                                    } else {
                                      handleSelectCrewFromPicker(k, 'replace');
                                    }
                                  }}
                                  className={`w-full px-2.5 py-2 rounded-lg border text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-[#7a2426] text-white border-[#7a2426]'
                                      : openSess?.isTimerRunning
                                      ? 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100/70'
                                      : 'bg-[#faf6f1] text-[#1f1a17] border-black/6 hover:bg-[#f4eee6]'
                                  }`}
                                >
                                  <span className="truncate font-semibold">{k.nama_kru}</span>
                                  <span className="shrink-0 inline-flex items-center gap-1.5 font-mono tabular-nums text-[11px]">
                                    {openSess?.isTimerRunning && (
                                      <span className={isSelected ? 'text-white/90' : 'text-amber-700'}>
                                        {formatTime(openSess.timerSeconds)}
                                      </span>
                                    )}
                                    {doneProdCount > 0 ? (
                                      <span
                                        className={`font-bold ${
                                          isSelected ? 'text-white' : 'text-emerald-700'
                                        }`}
                                      >
                                        {doneProdCount}✓
                                      </span>
                                    ) : (
                                      <span className={isSelected ? 'text-white/75' : 'text-[#837971]'}>
                                        —
                                      </span>
                                    )}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>

                        {nextCrew && (
                          <button
                            type="button"
                            onClick={() => {
                              setLastSavedBanner(null);
                              const openNext = sessions.find(
                                (s) =>
                                  !s.isManualName &&
                                  (s.kruId === nextCrew.id ||
                                    s.namaKru.trim().toLowerCase() === nextCrew.nama_kru.trim().toLowerCase())
                              );
                              if (openNext) {
                                setActiveTabId(openNext.id);
                              } else {
                                handleSelectCrewFromPicker(nextCrew, 'replace');
                              }
                            }}
                            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-black/10 bg-white hover:bg-[#faf6f1] text-xs font-semibold text-[#1f1a17] transition-colors cursor-pointer truncate"
                          >
                            Lanjut Kru: {nextCrew.nama_kru} →
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* RIGHT ASSESSMENT COLUMN: ACTIVE CREW + PRODUCT BAR, THEN 3 CALM SECTIONS ABOVE THE FOLD */}
              <div className="lg:col-span-8 space-y-4">
                {/* Active Crew & Product Selector Card */}
                <div className="bg-white rounded-xl border border-black/8 overflow-hidden divide-y divide-black/6">
                  <div className="px-4 py-3 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {!activeSession.isManualName ? (
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-9 h-9 rounded-lg bg-[#7a2426] text-white flex items-center justify-center font-bold text-sm shrink-0">
                              {(activeDisplayName || 'K')[0].toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-sm text-[#1f1a17] truncate">
                                  {activeDisplayName}
                                </span>
                                <span className="text-[11px] font-medium text-[#5c534c]">
                                  · {activePlacement}
                                </span>
                                {crewAllocation && (
                                  <span className="text-[11px] font-semibold text-[#7a2426]">
                                    · {crewAllocation.skLabel}
                                  </span>
                                )}
                                {savedByProductMap.size > 0 && (
                                  <span className="text-[11px] font-semibold text-emerald-700 font-mono tabular-nums">
                                    · {savedByProductMap.size} selesai
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#5c534c]">
                                Pilih produk di kanan atau ketuk menu di bawah.
                              </div>
                            </div>
                          </div>
                        ) : (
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
                            className="min-h-[42px] flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-[#7a2426]/40 text-base sm:text-xs font-bold text-[#1f1a17] bg-[#faeeee]/40 focus:border-[#7a2426] outline-none"
                          />
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            updateActiveSession({
                              isManualName: !activeSession.isManualName,
                              manualNameInput: activeSession.isManualName ? '' : activeSession.namaKru,
                            });
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg border border-black/8 text-[11px] text-[#5c534c] hover:text-[#7a2426] hover:bg-[#faeeee] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                        >
                          {activeSession.isManualName ? 'Pilih Daftar' : 'Nama Manual'}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setProductSearchQuery('');
                          setIsProductPickerOpen(true);
                        }}
                        className="min-h-[42px] px-3.5 py-1.5 rounded-lg border border-black/10 bg-[#faf6f1] hover:bg-white hover:border-[#7a2426]/45 flex items-center gap-2.5 text-left transition-colors cursor-pointer shrink-0"
                        title="Cari produk SOP atau susun antrean beberapa produk"
                      >
                        <UtensilsCrossed size={14} className="text-[#7a2426] shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-[#1f1a17] flex items-center gap-1">
                            <span className="truncate max-w-[180px]">{currentProductDef.nama}</span>
                            <ChevronDown size={13} className="text-[#837971] shrink-0" />
                          </div>
                          <div className="text-[11px] text-[#5c534c] font-mono tabular-nums">
                            {currentProductDef.station} · Target {(currentProductDef.stdDetik / 60).toFixed(1)} mnt
                          </div>
                        </div>
                      </button>
                    </div>

                    {/* Quick Product Strip */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                      {assignedProductsList.length > 0 ? (
                        <div className="inline-flex rounded-lg border border-black/8 bg-[#faf6f1] p-0.5 shrink-0 mr-1">
                          <button
                            type="button"
                            onClick={() => setMenuStripFilter('sk')}
                            className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                              showAssignedOnly
                                ? 'bg-white text-[#7a2426] shadow-2xs border border-black/8'
                                : 'text-[#5c534c] hover:text-[#1f1a17] border border-transparent'
                            }`}
                          >
                            Tugas {crewAllocation?.skLabel} ({assignedProductsList.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setMenuStripFilter('all')}
                            className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                              !showAssignedOnly
                                ? 'bg-white text-[#1f1a17] shadow-2xs border border-black/8'
                                : 'text-[#5c534c] hover:text-[#1f1a17] border border-transparent'
                            }`}
                          >
                            Semua ({allAvailableProducts.length})
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-semibold text-[#837971] shrink-0 mr-1">
                          Menu SOP:
                        </span>
                      )}
                      {displayedStripProducts.map((prod) => {
                        const isCurrentProd = prod.nama === currentProductDef.nama;
                        const savedRec = savedByProductMap.get(prod.nama);
                        return (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => {
                              setLastSavedBanner(null);
                              switchSessionProduct(prod.nama);
                            }}
                            className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors shrink-0 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                              isCurrentProd
                                ? 'bg-[#1f1a17] text-white border-[#1f1a17]'
                                : savedRec
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70'
                                : 'bg-white text-[#5c534c] border-black/8 hover:bg-[#faf6f1]'
                            }`}
                          >
                            <span>{prod.nama}</span>
                            {savedRec && (
                              <span
                                className={`font-mono tabular-nums font-bold text-[11px] ${
                                  isCurrentProd ? 'text-emerald-300' : 'text-emerald-700'
                                }`}
                              >
                                ✓ {savedRec.skor_akhir}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Anti-Dobel Input Notice Banner */}
                  {existingSavedForActiveProduct && (
                    <div className="px-4 py-2 bg-amber-50/90 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-amber-700 shrink-0" />
                        <span>
                          <strong>{activeDisplayName}</strong> sudah dinilai untuk{' '}
                          <strong>{currentProductDef.nama}</strong> (Skor{' '}
                          <strong className="font-mono tabular-nums">{existingSavedForActiveProduct.skor_akhir}</strong> ·{' '}
                          {existingSavedForActiveProduct.status}). Menyimpan ulang akan memperbarui nilai tanpa duplikasi.
                        </span>
                      </div>
                      {nextUnevaluatedProduct && (
                        <button
                          type="button"
                          onClick={() => switchSessionProduct(nextUnevaluatedProduct.nama)}
                          className="px-2.5 py-1 rounded-lg bg-amber-800 hover:bg-amber-900 text-white text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          Pindah ke {nextUnevaluatedProduct.nama} →
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* SECTION 1: CHECKLIST LANGKAH SOP (50%) */}
                <div className="p-5 rounded-xl bg-white border border-black/8 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/6">
                    <div>
                      <h3 className="font-bold text-base text-[#1f1a17]">
                        1. Checklist Langkah SOP
                      </h3>
                      <div className="text-xs text-[#5c534c] mt-0.5 flex items-center gap-1.5">
                        <span className="font-mono tabular-nums font-semibold text-[#3d3d3d]">
                          {passedStepsCount}/{activeChecklist.length} sesuai
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Ketuk langkah jika terlewat</span>
                      </div>
                    </div>

                    {!allStepsChecked && (
                      <button
                        type="button"
                        onClick={() => {
                          const allChecked = activeChecklist.map(s => ({ ...s, tercapai: true }));
                          updateActiveSession({ stepChecklist: allChecked });
                        }}
                        className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Centang Semua
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                    {activeChecklist.map((step) => (
                      <button
                        key={step.nomor}
                        type="button"
                        onClick={() => handleToggleStep(step.nomor)}
                        className={`w-full text-left min-h-[50px] p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                          step.tercapai
                            ? 'bg-white border-black/8 hover:border-emerald-300 hover:bg-emerald-50/20'
                            : 'bg-rose-50/70 border-rose-200'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                            step.tercapai
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white border-rose-300 text-transparent'
                          }`}
                        >
                          <Check size={13} strokeWidth={3} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-semibold text-[#5c534c] font-mono tabular-nums">
                              Langkah {step.nomor}
                            </span>
                            {step.isKritis && (
                              <>
                                <span aria-hidden="true" className="text-[#b5aba2]">·</span>
                                <span className="font-bold text-amber-800 inline-flex items-center gap-1">
                                  <ShieldAlert size={11} />
                                  <span>Titik Kritis</span>
                                </span>
                              </>
                            )}
                          </div>
                          <p
                            className={`mt-0.5 leading-relaxed text-[13px] ${
                              step.tercapai ? 'text-[#1f1f1f] font-medium' : 'text-rose-900 line-through'
                            }`}
                          >
                            {step.langkah}
                          </p>
                          {!step.tercapai && step.isKritis && (
                            <div className="mt-1 text-[11px] font-semibold text-rose-700">
                              Titik kritis terlewat — skor akhir otomatis dibatasi maksimal 69.
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* SECTION 2: UJI LISAN KNOWLEDGE SOP (20%) */}
                <div className="p-5 sm:p-6 rounded-2xl bg-white border border-black/8 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/6">
                    <div>
                      <h3 className="font-bold text-base text-[#1f1a17]">
                        2. Uji Lisan Knowledge SOP
                      </h3>
                      <p className="text-xs text-[#5c534c] mt-0.5">
                        {passedKnowledgeCount}/{calculatedScores.linkedQuestions.length} paham · Tandai pemahaman peserta
                      </p>
                    </div>
                    {!allKnowledgePassed && (
                      <button
                        type="button"
                        onClick={handleMarkAllKnowledgePassed}
                        className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Paham Semua
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {calculatedScores.linkedQuestions.map((lq) => {
                      const isPassed = activeSession.knowledgeAnswers[lq.index] ?? true;
                      return (
                        <div
                          key={lq.index}
                          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-start justify-between gap-3 transition-colors ${
                            lq.linkedStepFailed
                              ? 'border-rose-200 bg-rose-50/40'
                              : 'border-black/8 bg-[#faf6f1]'
                          }`}
                        >
                          <div className="flex-1 min-w-0 space-y-1">
                            {lq.linkedStepNomor !== null && (
                              <div
                                className={`text-[11px] font-medium ${
                                  lq.linkedStepFailed
                                    ? 'text-rose-700 font-semibold'
                                    : lq.isLinkedKritis
                                    ? 'text-amber-800'
                                    : 'text-[#5c534c]'
                                }`}
                              >
                                Langkah #{lq.linkedStepNomor}
                                {lq.isLinkedKritis ? ' · Titik Kritis' : ''}
                                {lq.linkedStepFailed ? ' · Belum Tercapai di Praktik' : ''}
                              </div>
                            )}
                            <div className="font-semibold text-[#1f1a17] text-[13px] leading-snug">
                              {lq.index + 1}. {lq.tanya}
                            </div>
                            <div className="text-xs text-[#5c534c] leading-relaxed">
                              <span className="font-semibold text-[#3d3d3d]">Kunci:</span> {lq.kunci}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleKnowledgeQuestion(lq.index, true)}
                              className={`min-h-[40px] flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                                isPassed
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white border border-black/8 text-[#5c534c] hover:bg-[#f4eee6]'
                              }`}
                            >
                              Paham
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleKnowledgeQuestion(lq.index, false)}
                              className={`min-h-[40px] flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                                !isPassed
                                  ? 'bg-[#7a2426] text-white'
                                  : 'bg-white border border-black/8 text-[#5c534c] hover:bg-[#f4eee6]'
                              }`}
                            >
                              Belum
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* SECTION 3: CATATAN EVALUASI MENU (OPSIONAL) */}
                <div className="p-5 sm:p-6 rounded-2xl bg-white border border-black/8 shadow-2xs space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-base text-[#1f1a17]">
                      3. Catatan Evaluasi <span className="text-xs font-normal text-[#837971]">(Opsional)</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveSubTab('jobdesk')}
                      className="text-xs font-semibold text-[#7a2426] hover:underline cursor-pointer"
                    >
                      Catatan Kebersihan &amp; Tim →
                    </button>
                  </div>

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
                    placeholder={`Tulis saran atau poin perbaikan untuk praktik ${currentProductDef.nama}...`}
                    rows={3}
                    className="w-full p-3 rounded-xl border border-black/8 bg-[#faf6f1] focus:bg-white text-[13px] text-[#1f1a17] placeholder-[#837971] focus:outline-none focus:border-[#7a2426] resize-y leading-relaxed"
                  />

                  {/* Subtle Collapsible Toggle for Quick Inline Kebersihan/Kerjasama Note */}
                  <div className="pt-1 border-t border-black/6">
                    <button
                      type="button"
                      onClick={() => setShowExtraObsNotes((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c534c] hover:text-[#1f1a17] cursor-pointer py-1"
                    >
                      <ChevronDown
                        size={14}
                        className={`transition-transform duration-200 ${showExtraObsNotes || hasExtraNotes ? 'rotate-180' : ''}`}
                      />
                      <span>Catatan tambahan kebersihan / kerjasama</span>
                    </button>

                    {(showExtraObsNotes || hasExtraNotes) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5">
                        <div>
                          <label className="font-semibold text-[#3d3d3d] text-xs block mb-1">
                            Kebersihan Meja &amp; Alat
                          </label>
                          <textarea
                            rows={2}
                            value={activeSession.catatanKebersihan || ''}
                            onChange={(e) => updateActiveSession({ catatanKebersihan: e.target.value })}
                            placeholder="Contoh: Meja bersih, peralatan langsung dirapikan..."
                            className="w-full p-2.5 rounded-xl border border-black/8 bg-[#faf6f1] focus:bg-white text-xs text-[#1f1f1f] placeholder-[#837971] focus:outline-none focus:border-[#7a2426] resize-y"
                          />
                        </div>

                        <div>
                          <label className="font-semibold text-[#3d3d3d] text-xs block mb-1">
                            Kerjasama di {currentProductDef.station}
                          </label>
                          <textarea
                            rows={2}
                            value={activeSession.catatanKerjasama || ''}
                            onChange={(e) => updateActiveSession({ catatanKerjasama: e.target.value })}
                            placeholder="Contoh: Koordinasi lancar dan saling bantu..."
                            className="w-full p-2.5 rounded-xl border border-black/8 bg-[#faf6f1] focus:bg-white text-xs text-[#1f1f1f] placeholder-[#837971] focus:outline-none focus:border-[#7a2426] resize-y"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* CLEAN STICKY SAVE BAR (ANTI-DOBEL INPUT INDICATOR) */}
            <div className="sticky bottom-16 md:bottom-3 z-30 bg-white border border-black/8 py-2.5 px-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl">
              <div className="flex items-center gap-1.5 flex-wrap text-xs min-w-0">
                <span className="font-bold text-[#1f1a17] truncate max-w-[160px] sm:max-w-[200px]">
                  {activeDisplayName}
                </span>
                <span className="text-[#b5aba2]" aria-hidden="true">·</span>
                <span className="font-semibold text-[#5c534c] truncate max-w-[150px]">
                  {currentProductDef.nama}
                </span>
                <span className="text-[#b5aba2]" aria-hidden="true">·</span>
                <span
                  className={`font-mono tabular-nums font-bold ${
                    calculatedScores.isLulusKompeten ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  Skor {calculatedScores.skorAkhir}
                </span>
                {existingSavedForActiveProduct && (
                  <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                    Sudah Dinilai ({existingSavedForActiveProduct.skor_akhir})
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 flex-wrap">
                {unsavedSessionsCount > 1 && (
                  <button
                    type="button"
                    onClick={handleSaveAllUnsavedSessions}
                    className="min-h-[42px] sm:min-h-[40px] flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-[#1f1a17] hover:bg-[#332b26] text-white font-bold text-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    title="Simpan semua kru aktif yang belum tersimpan sekaligus"
                  >
                    <Save size={14} />
                    <span>Simpan Semua ({unsavedSessionsCount})</span>
                  </button>
                )}

                {hasNext && (
                  <button
                    type="button"
                    onClick={handleSaveAssessment}
                    className="min-h-[42px] sm:min-h-[40px] flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-black/10 hover:bg-[#faf6f1] text-[#1f1f1f] font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                    title="Simpan menu ini tanpa berpindah"
                  >
                    {existingSavedForActiveProduct ? 'Perbarui Saja' : 'Simpan Saja'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={hasNext ? handleSaveAndAdvanceProduct : handleSaveAssessment}
                  className={`min-h-[42px] sm:min-h-[40px] flex-1 sm:flex-none px-5 py-2 rounded-xl text-white font-bold text-xs shadow-2xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    existingSavedForActiveProduct
                      ? 'bg-amber-700 hover:bg-amber-800'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  <CheckCircle2 size={15} />
                  <span>
                    {hasNext
                      ? existingSavedForActiveProduct
                        ? 'Perbarui & Lanjut'
                        : 'Simpan & Lanjut'
                      : existingSavedForActiveProduct
                      ? 'Perbarui Nilai'
                      : 'Simpan Penilaian'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const finalPenilai = isCustomPenilai ? (customPenilai.trim() || 'Haikal') : namaPenilai;
                    const recordToExport: PenilaianPraktikOnboardingProduk = {
                      id: existingSavedForActiveProduct?.id || `prak-${Date.now()}`,
                      tanggal: tanggalUji,
                      batch_id: selectedBatchId !== 'ALL' ? selectedBatchId : '',
                      nama_batch: selectedBatchId !== 'ALL' ? (batches.find(b => b.id === selectedBatchId)?.nama_batch || '') : '',
                      kode_outlet: activeSession.outletCode,
                      kru_id: activeSession.isManualName ? `manual-${Date.now()}` : activeSession.kruId,
                      nama_kru: activeDisplayName,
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
                  className="min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-xl border border-black/8 hover:bg-[#faf6f1] text-[#5c534c] hover:text-[#1f1a17] transition-colors cursor-pointer inline-flex items-center justify-center"
                  title="Unduh PDF Lembar Evaluasi Resmi"
                  aria-label="Unduh PDF Lembar Evaluasi"
                >
                  <Download size={15} />
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ===================================================================
          SUB-TAB 2: REKAPITULASI NILAI PRAKTIK ONBOARDING (50/30/20 + CATATAN TRAINER)
          =================================================================== */}
      {activeSubTab === 'riwayat' && (
        <div className="w-full space-y-5">
          {/* Header Card */}
          <div className="p-6 rounded-2xl bg-white border border-black/8 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-black/8 pb-4">
              <div>
                <span className="text-[11px] font-bold text-[#7a2426] uppercase tracking-wider block">
                  Rekapitulasi Evaluasi Kru · Standar Bobot 50/30/20 · KKM 70
                </span>
                <h3 className="text-lg font-black text-[#1f1a17] tracking-tight mt-0.5">
                  Rekapitulasi Nilai Praktik Produk (Station 1 &amp; Station 2)
                </h3>
                <p className="text-xs text-[#5c534c] mt-1 leading-relaxed">
                  Menampilkan hasil penilaian Prosedur Kerja (50%), Waktu SOS (30%), dan Knowledge SOP (20%) untuk setiap produk SOP, disertai catatan kebersihan &amp; kerjasama dari trainer.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {getSavedGoogleSheetDocUrl() ? (
                  <a
                    href={getSavedGoogleSheetDocUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs whitespace-nowrap"
                    title="Buka Spreadsheet di Google Drive Anda"
                  >
                    <FileSpreadsheet size={14} className="text-emerald-100" />
                    <span>Buka Google Sheet</span>
                    <ExternalLink size={12} className="text-emerald-100" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsSheetLinkModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs whitespace-nowrap"
                    title="Tautkan URL Spreadsheet Google Drive Anda"
                  >
                    <FileSpreadsheet size={14} className="text-emerald-100" />
                    <span>Hubungkan Google Sheet</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsSheetLinkModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#faf6f1] border border-black/8 text-xs font-bold text-[#5c534c] hover:text-[#1f1a17] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  title="Tautkan file Google Sheet & Webhook Apps Script"
                >
                  <ExternalLink size={13} className="text-[#7a2426]" />
                  <span>Link & Pengaturan Sheet</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const removed = db.deduplicatePenilaianPraktikProduk();
                    setHistoryList(db.getPenilaianPraktikProduk());
                    if (removed > 0) {
                      showToast(`${removed} data penilaian dobel berhasil dibersihkan.`);
                    } else {
                      showToast('Tidak ada data dobel — seluruh kombinasi kru & produk sudah unik.');
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  title="Bersihkan input penilaian yang dobel pada kru & produk yang sama"
                >
                  <CheckCircle2 size={14} className="text-amber-700" />
                  <span>Bersihkan Data Dobel</span>
                </button>

                <button
                  type="button"
                  onClick={() => exportPenilaianToCSV(filteredHistoryList)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#faf6f1] border border-black/8 text-xs font-bold text-[#1f1a17] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <Download size={14} className="text-[#7a2426]" />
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
                  <div className="p-3.5 rounded-xl bg-[#faf6f1] border border-black/8">
                    <span className="text-[11px] font-semibold text-[#5c534c] block">Total Sesi Ujian</span>
                    <span className="text-2xl font-bold text-[#1f1a17] font-mono tabular-nums mt-0.5 block">{total}</span>
                    <span className="text-[11px] text-[#5c534c]">Observasi lapangan</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#faf6f1] border border-black/8">
                    <span className="text-[11px] font-semibold text-[#5c534c] block">Rata-rata Komposit</span>
                    <span className="text-2xl font-bold text-[#7a2426] font-mono tabular-nums mt-0.5 block">{avgScore}</span>
                    <span className="text-[11px] text-[#5c534c]">Bobot 50/30/20 · KKM 70</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#faf6f1] border border-black/8">
                    <span className="text-[11px] font-semibold text-[#5c534c] block">Kelulusan (≥70)</span>
                    <span className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-0.5 block">
                      {passPct}%
                    </span>
                    <span className="text-[11px] text-[#5c534c]">{passedCount} lulus · {gradeACount} Grade A</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#faf6f1] border border-black/8">
                    <span className="text-[11px] font-semibold text-[#5c534c] block">Remedial Kritis</span>
                    <span className={`text-2xl font-bold font-mono tabular-nums mt-0.5 block ${remedialCount > 0 ? 'text-[#a63232]' : 'text-[#1f1a17]'}`}>{remedialCount}</span>
                    <span className="text-[11px] text-[#5c534c]">&lt; 70 atau titik kritis</span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Table Card with Filter & Search */}
          <div className="p-6 rounded-2xl bg-white border border-black/8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/8 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <FileText size={18} className="text-[#7a2426]" />
                <h4 className="font-bold text-sm text-[#1f1a17]">
                  Data Observasi ({filteredHistoryList.length} Catatan
                  {historyList.length > filteredHistoryList.length ? ` dari ${historyList.length} Total` : ''})
                </h4>
                {historyBatchFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistoryBatchFilter('ALL');
                      setSelectedBatchId('ALL');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#faeeee] hover:bg-[#f2dede] text-[#7a2426] border border-[#7a2426]/20 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Tampilkan Semua Batch ({historyList.length})
                  </button>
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
                    className="p-2 pl-7 rounded-lg border border-black/8 text-base sm:text-xs font-semibold bg-[#faf6f1] focus:bg-white focus:border-[#7a2426] w-44 sm:w-56"
                  />
                  <Search size={13} className="absolute left-2.5 top-3 text-neutral-400" />
                </div>

                {/* Filter Batch langsung di Rekapitulasi */}
                <HaraSelect
                  value={historyBatchFilter}
                  onChange={(val) => {
                    setHistoryBatchFilter(val);
                    setSelectedBatchId(val);
                  }}
                  options={[
                    { value: 'ALL', label: `Semua Batch (${historyList.length})` },
                    ...[...batches]
                      .sort((a, b) => String(b.tanggal_mulai || '').localeCompare(String(a.tanggal_mulai || '')))
                      .map((b) => ({
                        value: b.id,
                        label: b.nama_batch,
                        sublabel: `${b.tanggal_mulai} s/d ${b.tanggal_selesai}`,
                      })),
                  ]}
                  compact
                  searchable
                  searchPlaceholder="Cari batch..."
                  className="min-w-[205px]"
                />

                {/* Filter Status */}
                <HaraSelect
                  value={historyStatusFilter}
                  onChange={setHistoryStatusFilter}
                  options={[
                    { value: 'ALL', label: 'Semua Status' },
                    { value: 'GRADE_A', label: 'Grade A (Mahir ≥85)' },
                    { value: 'GRADE_B', label: 'Grade B (Kompeten 70–84.9)' },
                    { value: 'REMEDIAL', label: 'Remedial (<70 / Kritis)' },
                  ]}
                  compact
                  className="min-w-[185px]"
                />
              </div>
            </div>

            {/* Mobile Responsive Card List (< md) */}
            <div className="md:hidden space-y-3">
              {filteredHistoryList.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#5c534c] border border-dashed border-black/8 rounded-xl">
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
                    <div key={item.id} className="p-4 rounded-xl border border-black/8 bg-white space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h5 className="font-bold text-sm text-[#1f1a17] truncate">{item.nama_kru}</h5>
                          <p className="text-[11px] text-[#5c534c]">
                            {getFullOutletName(item.outlet_penempatan || item.nama_outlet || item.kode_outlet)} · {item.tanggal}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-lg font-black font-mono tabular-nums text-[#7a2426] block leading-none">
                            {comp.skorAkhir}
                          </span>
                          <span
                            className={`text-[11px] font-bold ${
                              isGradeA ? 'text-emerald-700' : isPass ? 'text-sky-700' : 'text-rose-700'
                            }`}
                          >
                            {isGradeA ? 'Grade A' : isPass ? 'Kompeten' : 'Remedial'}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs text-[#3d3d3d] font-semibold flex items-center flex-wrap gap-1.5">
                        <span>{item.produk_nama}</span>
                        {item.tipe_produk === 'gabungan' && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">Gabungan</span>
                        )}
                        <span className="font-normal text-[#5c534c] font-mono tabular-nums">
                          ({formatDecimalMinutes(item.waktu_detik)} / {formatDecimalMinutes(item.target_detik)})
                        </span>
                      </div>
                      {(item.catatan_kebersihan || item.catatan_kerjasama) && (
                        <div className="text-[11px] text-[#5c534c] bg-amber-50/50 border border-amber-100 rounded-lg px-2.5 py-1.5 space-y-0.5">
                          {item.catatan_kebersihan && (
                            <p><strong className="text-emerald-800">Kebersihan:</strong> {item.catatan_kebersihan}</p>
                          )}
                          {item.catatan_kerjasama && (
                            <p><strong className="text-blue-800">Kerjasama:</strong> {item.catatan_kerjasama}</p>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 text-center bg-[#faf6f1] p-2 rounded-lg border border-black/6 text-[11px] font-mono tabular-nums">
                        <div>
                          <span className="text-[11px] text-[#5c534c] block font-sans">Prosedur 50%</span>
                          <strong className="text-[#1f1a17]">{comp.skorProsedur}</strong>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#5c534c] block font-sans">Waktu 30%</span>
                          <strong className="text-[#1f1a17]">{comp.skorWaktu}</strong>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#5c534c] block font-sans">Know 20%</span>
                          <strong className="text-[#1f1a17]">{comp.skorKnowledge}</strong>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-black/6">
                        <span className="text-[11px] text-[#5c534c]">Penilai: {item.penilai_nama || 'Trainer'}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => exportPenilaianPraktikProdukPDF(item)}
                            className="min-h-[40px] px-3 rounded-lg border border-black/8 text-[#3d3d3d] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Download size={13} />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDeleteHistoryModal(item)}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-rose-200 text-[#a63232] cursor-pointer"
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
            <div className="hidden md:block overflow-x-auto border border-black/8 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#faf6f1] font-bold text-[#5c534c] uppercase text-[11px] border-b border-black/8">
                  <tr>
                    <th className="p-3">Tanggal &amp; Penilai</th>
                    <th className="p-3">Peserta Kru &amp; Batch</th>
                    <th className="p-3">Outlet &amp; Station</th>
                    <th className="p-3">Produk SOP &amp; Waktu</th>
                    <th className="p-3 text-center">Prosedur (50%)</th>
                    <th className="p-3 text-center">Waktu (30%) · Know (20%)</th>
                    <th className="p-3 text-center bg-[#7a2426]/5 text-[#7a2426]">Skor Akhir</th>
                    <th className="p-3 text-center">Status Kelulusan</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/8">
                  {filteredHistoryList.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-[#5c534c]">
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
                        <tr key={item.id} className="hover:bg-[#faf6f1] transition-colors">
                          <td className="p-3">
                            <span className="font-bold text-[#1f1a17] font-mono tabular-nums block">{item.tanggal}</span>
                            <span className="text-[11px] text-[#5c534c]">{item.penilai_nama}</span>
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-[#1f1a17] block">{item.nama_kru}</span>
                            <span className="text-[11px] text-[#5c534c]">{item.nama_batch || 'Onboarding'}</span>
                          </td>
                          <td className="p-3">
                            <span className="font-semibold text-[#1f1a17] block">{getFullOutletName(item.outlet_penempatan || item.nama_outlet || item.kode_outlet)}</span>
                            <span className="text-[11px] text-[#5c534c]">{item.station_label || item.station}</span>
                          </td>
                          <td className="p-3">
                            <span className="font-semibold text-[#1f1a17] flex items-center gap-1.5 flex-wrap">
                              <span>{item.produk_nama}</span>
                              {item.tipe_produk === 'gabungan' && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">Gabungan</span>
                              )}
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-[#5c534c] block">
                              {formatDecimalMinutes(item.waktu_detik)} / {formatDecimalMinutes(item.target_detik)}
                            </span>
                            {(item.catatan_kebersihan || item.catatan_kerjasama) && (
                              <span className="text-[11px] text-[#5c534c] block mt-0.5 truncate max-w-[240px]" title={[item.catatan_kebersihan && `Kebersihan: ${item.catatan_kebersihan}`, item.catatan_kerjasama && `Kerjasama: ${item.catatan_kerjasama}`].filter(Boolean).join(' | ')}>
                                {[item.catatan_kebersihan && `Kebersihan: ${item.catatan_kebersihan}`, item.catatan_kerjasama && `Tim: ${item.catatan_kerjasama}`].filter(Boolean).join(' · ')}
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center font-mono tabular-nums">
                            <span className="font-bold text-[#1f1a17] block">{comp.skorProsedur}</span>
                            <span className="text-[11px] text-[#5c534c]">×50%</span>
                          </td>
                          <td className="p-3 text-center font-mono tabular-nums">
                            <span className="font-bold text-[#1f1a17] block">
                              W {comp.skorWaktu} · K {comp.skorKnowledge}
                            </span>
                            <span className="text-[11px] text-[#5c534c]">30% · 20%</span>
                          </td>
                          <td className="p-3 text-center font-mono tabular-nums bg-red-50/30">
                            <span className="font-black text-sm text-[#7a2426] block">{comp.skorAkhir}</span>
                            {item.gagal_titik_kritis && (
                              <span className="text-[11px] font-bold text-rose-700 block">Titik Kritis</span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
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
                                className="p-1.5 rounded-lg text-[#5c534c] hover:text-[#1f1a17] hover:bg-[#f4eee6] transition-colors cursor-pointer"
                                title="Unduh Lembar Evaluasi PDF"
                              >
                                <Download size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenDeleteHistoryModal(item)}
                                className="p-1.5 rounded-lg text-[#a63232] hover:bg-rose-50 transition-colors cursor-pointer"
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
            <div className="p-6 rounded-2xl bg-white border border-black/8 shadow-xs space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-black/8 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-rose-50 text-[#7a2426] border border-rose-200">
                      Training Center (TC): Kantor Lempongsari
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      Bobot 50/30/20 · KKM 70
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-[#1f1a17] tracking-tight">
                    Analitik Kinerja Onboarding per Outlet Penempatan
                  </h3>
                  <p className="text-xs text-[#5c534c] mt-1 leading-relaxed max-w-3xl">
                    Pemetaan kesiapan <strong>{totalOutlet} kru onboarding</strong> yang sedang menjalani pelatihan di <strong>Kantor Lempongsari</strong> berdasarkan bobot nilai praktik <strong>Prosedur 50% · Waktu 30% · Knowledge 20%</strong>. Kebersihan &amp; kerjasama tampil sebagai catatan trainer.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleExportAnalitikCSV}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#faf6f1] border border-black/8 text-[#1f1a17] text-xs font-bold flex items-center gap-2 shadow-2xs hover:border-[#7a2426] transition-colors cursor-pointer"
                  >
                    <Download size={15} className="text-[#7a2426]" />
                    <span>Ekspor Analitik CSV / Excel</span>
                  </button>
                </div>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div className="p-4 rounded-xl bg-[#faf6f1] border border-black/8">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#5c534c] uppercase tracking-wider">Total Peserta / Outlet</span>
                    <Building2 size={16} className="text-[#5c534c]" />
                  </div>
                  <span className="text-2xl font-black text-[#1f1a17] font-mono mt-1 block">{totalOutlet}</span>
                  <span className="text-[11px] text-[#5c534c]">Lokasi TC: Kantor Lempongsari</span>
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
                    <AlertTriangle size={16} className="text-[#a63232]" />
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
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-black/8 shadow-xs space-y-4">
              {/* Filter & Search Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3.5 top-3 text-neutral-400" />
                  <input
                    type="text"
                    value={outletSearchQuery}
                    onChange={(e) => setOutletSearchQuery(e.target.value)}
                    placeholder="Cari outlet penempatan, nama kru, atau status..."
                    className="w-full pl-9 pr-4 py-2.5 bg-[#faf6f1] border border-black/8 rounded-xl text-xs font-medium focus:outline-none focus:border-[#7a2426] focus:bg-white transition-all"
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
                        ? 'bg-[#1f1a17] text-white shadow-2xs'
                        : 'bg-[#faf6f1] text-[#5c534c] hover:bg-neutral-200'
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
                        ? 'bg-[#7a2426] text-white shadow-2xs'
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
                      ? 'border-black/8 hover:border-black/10'
                      : row.isOke
                      ? 'border-black/8 hover:border-emerald-400'
                      : 'border-rose-300 bg-rose-50/20 hover:border-rose-400'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Header Row: Outlet & Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wide bg-[#1f1a17] text-white">
                            {row.outlet}
                          </span>
                          <span className="text-[11px] text-[#5c534c] font-mono">
                            {row.totalUji} menu dinilai
                          </span>
                        </div>
                        <h4 className="text-base font-black text-[#1f1a17] mt-1.5 flex items-center gap-2">
                          <span>{row.nama}</span>
                        </h4>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#5c534c] mt-0.5">
                          <span className="font-semibold text-[#7a2426]">Pelatihan TC:</span>
                          <span>{row.lokasiTC}</span>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div className="shrink-0 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black tracking-wide border shadow-2xs ${
                            row.totalUji === 0
                              ? 'bg-[#f4eee6] text-[#5c534c] border-black/8'
                              : row.isOke
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                        >
                          {row.totalUji === 0 ? (
                            <Clock size={14} className="text-[#5c534c]" />
                          ) : row.isOke ? (
                            <CheckCircle2 size={14} className="text-emerald-600" />
                          ) : (
                            <AlertTriangle size={14} className="text-[#a63232]" />
                          )}
                          <span>
                            {row.totalUji === 0 ? 'BELUM DIUJI' : row.isOke ? 'OKE / SIAP' : 'KURANG / SUPERVISI'}
                          </span>
                        </span>
                        <div className="text-[11px] text-[#5c534c] font-mono mt-1">
                          Skor: <strong className="text-[#1f1a17] text-xs font-black">{row.totalUji > 0 ? row.skorKomposit : '—'}</strong> / 100
                        </div>
                      </div>
                    </div>

                    {/* Breakdown Score 50 / 30 / 20 */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-black/8">
                      <div className="p-2.5 rounded-xl bg-[#faf6f1] border border-black/8">
                        <span className="text-[11px] font-bold text-[#5c534c] uppercase block">Prosedur (50%)</span>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className="text-base font-black text-[#1f1a17] font-mono">{row.avgTeknis}</span>
                          <span className="text-[11px] text-[#5c534c]">{row.totalUji} uji</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#faf6f1] border border-black/8">
                        <span className="text-[11px] font-bold text-[#5c534c] uppercase block">Waktu (30%)</span>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className="text-base font-black text-[#1f1a17] font-mono">{row.avg5S}</span>
                          <span className="text-[11px] text-emerald-700 font-semibold">{row.sosPct}% SOS</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#faf6f1] border border-black/8">
                        <span className="text-[11px] font-bold text-[#5c534c] uppercase block">Knowledge (20%)</span>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className="text-base font-black text-[#1f1a17] font-mono">{row.avgTim}</span>
                          <span className="text-[11px] text-blue-700 font-semibold">SOP</span>
                        </div>
                      </div>
                    </div>

                    {/* Catatan Trainer (Kebersihan & Kerjasama) */}
                    <div className="p-3 rounded-xl bg-[#faf6f1] border border-black/8 text-xs">
                      <span className="text-[11px] font-bold text-[#7a2426] uppercase tracking-wider block mb-0.5">
                        Catatan Trainer (Kebersihan &amp; Kerjasama):
                      </span>
                      <p className="text-[#1f1a17] leading-relaxed text-[11px]">
                        {row.rekomendasi}
                      </p>
                    </div>
                  </div>

                  {/* Action Button: Jump to Practice Assessment */}
                  <div className="pt-2 border-t border-black/8 flex items-center justify-between">
                    <span className="text-[11px] text-[#5c534c] font-mono">
                      SOS Compliance: <strong>{row.sosPct}%</strong>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleStartAssessmentForCandidate(row)}
                      className="px-3.5 py-2 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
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
              <div className="p-12 text-center rounded-2xl bg-white border border-black/8 text-[#5c534c]">
                <Store size={36} className="mx-auto mb-2 opacity-40 text-[#7a2426]" />
                <p className="text-sm font-bold text-[#1f1a17]">Tidak ada outlet atau kru yang cocok</p>
                <p className="text-xs text-[#5c534c] mt-1">Coba ubah filter status atau kata kunci pencarian</p>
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1f1a17]/45 backdrop-blur-xs">
            <div className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col text-[#1f1a17] overflow-hidden">
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-black/8 flex items-center justify-between shrink-0 bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 text-[#7a2426] flex items-center justify-center border border-[#7a2426]/12 shrink-0">
                    <UtensilsCrossed size={17} />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[#1f1a17]">
                      Pilih &amp; Atur Menu SOP Praktik
                    </h3>
                    <p className="text-xs text-[#5c534c]">
                      Peserta: <strong className="text-[#1f1f1f]">{activeSession.namaKru}</strong> · Penempatan: <strong className="text-[#1f1f1f]">{resolveRealOutletName(activeSession.outletCode)}</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsProductPickerOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#837971] hover:text-[#3d3d3d] hover:bg-[#f4eee6] transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* SECTION 1: ANTREAN MENU AKTIF (URUTKAN & HAPUS AMAN) */}
              <div className="p-4 border-b border-black/8 bg-[#faf6f1] shrink-0 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#5c534c] uppercase tracking-wider flex items-center gap-1.5">
                    <Layers size={13} className="text-[#7a2426]" />
                    <span>Antrean Aktif ({queue.length} Menu)</span>
                  </span>
                  <span className="text-[11px] text-[#5c534c]">Gunakan ↑↓ untuk urutkan · Klik untuk aktifkan</span>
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
                            ? 'bg-[#1f1a17] text-white border-[#1f1a17]'
                            : isDone
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                            : 'bg-white text-[#1f1f1f] border-black/8'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => switchSessionProduct(item, idx)}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono font-bold shrink-0 ${
                              isCurrent
                                ? 'bg-[#7a2426] text-white'
                                : isDone
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#eae2d6] text-[#3d3d3d]'
                            }`}
                          >
                            {isDone ? '✓' : idx + 1}
                          </span>
                          <span className="font-bold truncate">{item}</span>
                          {isCurrent && (
                            <span className="text-[11px] text-[#b5aba2] font-normal shrink-0">· Aktif</span>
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
                                    : 'hover:bg-[#f4eee6] text-[#5c534c] cursor-pointer'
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
                                    : 'hover:bg-[#f4eee6] text-[#5c534c] cursor-pointer'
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
                                    ? 'hover:bg-[#a63232]/30 text-rose-200 hover:text-white'
                                    : 'hover:bg-rose-50 text-[#837971] hover:text-[#a63232]'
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

                {/* 1-Tap Preset Packs (Station 1 & Station 2) */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                  <span className="text-[11px] font-bold text-[#5c534c] shrink-0">Paket Cepat:</span>
                  {[
                    { key: 'DAY1' as const, label: '+ Menu Day 1' },
                    { key: 'DAY2' as const, label: '+ Menu Day 2' },
                    { key: 'ST1' as const, label: '+ Station 1' },
                    { key: 'ST2' as const, label: '+ Station 2' },
                  ].map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleApplyProductPreset(preset.key)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white hover:bg-[#faeeee] border border-black/8 hover:border-[#7a2426]/40 text-[11px] font-semibold text-[#3d3d3d] hover:text-[#7a2426] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* SECTION 2: SEARCH & FILTER SOP BANK (STATION 1 & 2) */}
              <div className="p-3.5 border-b border-black/8 bg-white space-y-2.5 shrink-0">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-3 text-[#837971]" />
                  <input
                    type="text"
                    value={productSearchQuery}
                    onChange={(e) => setProductSearchQuery(e.target.value)}
                    placeholder="Cari nama menu SOP (contoh: Milkshake, Goreng Ayam, Sup Sayur)..."
                    className="w-full min-h-[42px] pl-9 pr-9 py-2 bg-[#faf6f1] rounded-xl border border-black/8 text-xs font-medium focus:outline-none focus:border-[#7a2426] focus:bg-white transition-all"
                    autoFocus
                  />
                  {productSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setProductSearchQuery('')}
                      className="absolute right-2.5 top-2.5 p-1 text-[#837971] hover:text-[#3d3d3d] cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Station (Hanya Station 1 & 2) & Hari */}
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
                            ? 'bg-[#1f1a17] text-white'
                            : 'bg-[#f4eee6] text-[#5c534c] hover:bg-[#eae2d6]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  <HaraSelect
                    value={pickerDayFilter}
                    onChange={(val) => setPickerDayFilter(val as any)}
                    options={[
                      { value: 'ALL', label: 'Semua Hari' },
                      { value: 'Day 1', label: 'Day 1' },
                      { value: 'Day 2', label: 'Day 2' },
                    ]}
                    compact
                    className="w-[130px] shrink-0"
                  />
                </div>
              </div>

              {/* Scannable Touch-Friendly Product List */}
              <div className="overflow-y-auto flex-1 divide-y divide-black/6">
                {filteredModalProducts.length === 0 ? (
                  <div className="text-center py-10 text-[#5c534c]">
                    <UtensilsCrossed size={28} className="mx-auto mb-2 opacity-30 text-[#7a2426]" />
                    <p className="text-xs font-bold text-[#3d3d3d]">Menu SOP tidak ditemukan</p>
                    <p className="text-[11px] mt-0.5">Silakan ubah kata kunci atau filter stasiun/hari</p>
                  </div>
                ) : (
                  filteredModalProducts.map(prod => {
                    const isSelected = activeSession.productNama === prod.nama;
                    const isInQueue = queue.includes(prod.nama);
                    const critSteps = (prod.langkahSOP || []).filter((s) => s.isKritis).length;

                    return (
                      <div
                        key={prod.id}
                        className={`px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                          isSelected ? 'bg-[#7a2426]/5' : 'bg-white hover:bg-[#faf6f1]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-[#1f1a17] leading-snug break-words">
                              {prod.nama || prod.kode || 'Produk Standar SOP'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] text-[#5c534c] font-mono tabular-nums">
                            <span className="font-bold text-[#3d3d3d]">{prod.station}</span>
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
                              className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#faf6f1] border border-black/8 hover:bg-[#f4eee6] text-[#1f1f1f] transition-colors cursor-pointer whitespace-nowrap"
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
                                : 'bg-[#7a2426] hover:bg-[#631c1e] text-white'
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
              <div className="px-5 py-3 border-t border-black/8 bg-[#faf6f1] flex items-center justify-between text-xs text-[#5c534c] shrink-0">
                <span className="tabular-nums">
                  <strong>{queue.length}</strong> menu di antrean · {filteredModalProducts.length} produk tersedia
                </span>
                <button
                  type="button"
                  onClick={() => setIsProductPickerOpen(false)}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#1f1a17] hover:bg-[#332b26] text-white text-xs font-bold transition-colors cursor-pointer"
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
          <div className="fixed inset-0 z-50 bg-[#1f1a17]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full max-h-[88vh] overflow-hidden flex flex-col shadow-xl border border-black/8">
              <div className="px-5 py-4 border-b border-black/8 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 text-[#7a2426] border border-[#7a2426]/12 flex items-center justify-center shrink-0">
                    <UserPlus size={17} />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[#1f1a17]">
                      {crewPickerMode === 'new_tab' ? 'Buka Tab Peserta Baru' : 'Pilih Peserta untuk Tab Ini'}
                    </h3>
                    <p className="text-xs text-[#5c534c]">
                      Cari berdasarkan nama peserta atau outlet penempatan
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCrewPickerOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#837971] hover:bg-[#f4eee6] hover:text-[#3d3d3d] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-3.5 border-b border-black/8 bg-[#faf6f1] space-y-2.5">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-3 text-[#837971]" />
                  <input
                    type="text"
                    value={crewPickerSearch}
                    onChange={(e) => setCrewPickerSearch(e.target.value)}
                    placeholder="Ketik nama peserta atau outlet penempatan..."
                    className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl border border-black/8 bg-white text-xs font-medium focus:border-[#7a2426] outline-none"
                    autoFocus
                  />
                  {crewPickerSearch && (
                    <button
                      type="button"
                      onClick={() => setCrewPickerSearch('')}
                      className="absolute right-2.5 top-2.5 p-1 text-[#837971] hover:text-[#3d3d3d] cursor-pointer"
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
                          ? 'bg-[#1f1a17] text-white'
                          : 'bg-white border border-black/8 text-[#5c534c] hover:bg-[#f4eee6]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 overflow-y-auto flex-1 space-y-2">
                {filteredCandidates.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#5c534c]">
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
                            ? 'bg-[#7a2426]/5 border-[#7a2426]/50'
                            : 'bg-white border-black/8 hover:border-black/10'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-sm text-[#1f1a17] truncate">{k.nama_kru}</div>
                          <div className="text-[11px] text-[#5c534c] mt-0.5 flex flex-wrap items-center gap-1.5">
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
                                <span className="text-[#3d3d3d] font-semibold">Tab aktif</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {crewPickerMode === 'replace' && (
                            <button
                              type="button"
                              onClick={() => handleSelectCrewFromPicker(k, 'new_tab')}
                              className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-black/8 bg-[#faf6f1] hover:bg-[#f4eee6] text-xs font-semibold text-[#3d3d3d] cursor-pointer whitespace-nowrap"
                              title="Buka peserta ini di tab baru tanpa mengganti tab saat ini"
                            >
                              + Tab
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSelectCrewFromPicker(k, crewPickerMode)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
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

              <div className="px-5 py-3 border-t border-black/8 bg-[#faf6f1] flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    updateActiveSession({ isManualName: true, manualNameInput: '' });
                    setIsCrewPickerOpen(false);
                  }}
                  className="text-xs font-semibold text-[#7a2426] hover:underline cursor-pointer"
                >
                  Atau ketik nama peserta manual →
                </button>
                <button
                  type="button"
                  onClick={() => setIsCrewPickerOpen(false)}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl border border-black/8 bg-white text-xs font-semibold text-[#3d3d3d] hover:bg-[#f4eee6] cursor-pointer"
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
          <div className="fixed inset-0 z-50 bg-[#1f1a17]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full max-h-[88vh] overflow-hidden flex flex-col shadow-xl border border-black/8">
              <div className="px-5 py-4 border-b border-black/8 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 text-[#7a2426] border border-[#7a2426]/12 flex items-center justify-center shrink-0">
                    <Users size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[#1f1a17]">
                      Buka Penilaian Banyak Kru Sekaligus
                    </h3>
                    <p className="text-xs text-[#5c534c]">
                      Centang peserta yang sedang diobservasi bersamaan di stasiun.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBatchCrewModalOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#837971] hover:text-[#3d3d3d] hover:bg-[#f4eee6] transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-3.5 bg-[#faf6f1] border-b border-black/8 space-y-2.5">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-3 text-[#837971]" />
                  <input
                    type="text"
                    value={batchCrewSearch}
                    onChange={(e) => setBatchCrewSearch(e.target.value)}
                    placeholder="Cari nama peserta atau outlet penempatan..."
                    className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl border border-black/8 bg-white text-xs font-medium focus:border-[#7a2426] outline-none"
                  />
                  {batchCrewSearch && (
                    <button
                      type="button"
                      onClick={() => setBatchCrewSearch('')}
                      className="absolute right-2.5 top-2.5 p-1 text-[#837971] hover:text-[#3d3d3d] cursor-pointer"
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
                            ? 'bg-[#1f1a17] text-white'
                            : 'bg-white border border-black/8 text-[#5c534c] hover:bg-[#f4eee6]'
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
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white border border-black/8 text-[11px] font-semibold text-[#1f1f1f] hover:bg-[#f4eee6] cursor-pointer"
                    >
                      Pilih Tampil ({visibleBatchCrews.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedBatchCrewIds([])}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white border border-black/8 text-[11px] font-semibold text-[#5c534c] hover:bg-[#f4eee6] cursor-pointer"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-3.5 overflow-y-auto space-y-2 flex-1">
                {visibleBatchCrews.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#5c534c]">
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
                            ? 'bg-[#7a2426]/5 border-[#7a2426]'
                            : isAlreadyOpen
                            ? 'bg-[#faf6f1] border-black/8'
                            : 'bg-white border-black/8 hover:border-black/10'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-[#7a2426] text-white border-[#7a2426]'
                              : 'bg-white border-black/10'
                          }`}>
                            {isSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-[#1f1a17] truncate">
                              {kru.nama_kru}
                            </div>
                            <div className="text-[11px] text-[#5c534c] truncate">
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

              <div className="px-5 py-3.5 border-t border-black/8 flex items-center justify-between bg-[#faf6f1]">
                <button
                  type="button"
                  onClick={() => setBatchCrewModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-[#5c534c] hover:bg-[#eae2d6]/70 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleOpenSelectedBatchCrews}
                  disabled={selectedBatchCrewIds.length === 0}
                  className={`min-h-[42px] px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${
                    selectedBatchCrewIds.length > 0
                      ? 'bg-[#7a2426] hover:bg-[#631c1e] text-white cursor-pointer'
                      : 'bg-[#d9cfc4] text-[#5c534c] cursor-not-allowed'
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
          <div className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-lg w-full overflow-hidden text-[#1f1a17] animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-black/8 flex items-center justify-between bg-[#faf6f1]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-[#7a2426] flex items-center justify-center border border-[#7a2426]/12">
                  <GraduationCap size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#1f1a17]">
                    {batchFormMode === 'create' ? 'Buat Batch Onboarding Baru' : 'Edit Batch Onboarding'}
                  </h3>
                  <p className="text-[11px] text-[#5c534c]">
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
                  <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1">
                    Nomor Batch:
                  </label>
                  <input
                    type="text"
                    value={editingBatch.nomor_batch || ''}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, nomor_batch: e.target.value } : null)}
                    placeholder="Contoh: B01, B12"
                    className="w-full p-2.5 rounded-xl border border-black/8 font-bold text-[#1f1a17] focus:outline-none focus:border-[#7a2426]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1">
                    Status Kelas:
                  </label>
                  <HaraSelect
                    value={editingBatch.status || 'Berjalan'}
                    onChange={(val) => setEditingBatch(prev => prev ? { ...prev, status: val as any } : null)}
                    options={[
                      { value: 'Direncanakan', label: 'Direncanakan' },
                      { value: 'Berjalan', label: 'Berjalan (Aktif)' },
                      { value: 'Selesai', label: 'Selesai' },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1">
                  Nama Batch Onboarding:
                </label>
                <input
                  type="text"
                  value={editingBatch.nama_batch || ''}
                  onChange={(e) => setEditingBatch(prev => prev ? { ...prev, nama_batch: e.target.value } : null)}
                  placeholder="Contoh: Batch Onboarding 23-24 Okt 2026"
                  className="w-full p-2.5 rounded-xl border border-black/8 font-bold text-[#1f1a17] focus:outline-none focus:border-[#7a2426]"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1">
                    Tanggal Mulai:
                  </label>
                  <input
                    type="date"
                    value={editingBatch.tanggal_mulai || ''}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, tanggal_mulai: e.target.value } : null)}
                    className="w-full p-2.5 rounded-xl border border-black/8 font-semibold text-[#1f1a17]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1">
                    Tanggal Selesai:
                  </label>
                  <input
                    type="date"
                    value={editingBatch.tanggal_selesai || ''}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, tanggal_selesai: e.target.value } : null)}
                    className="w-full p-2.5 rounded-xl border border-black/8 font-semibold text-[#1f1a17]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1">
                    Lokasi Pelaksanaan TC:
                  </label>
                  <input
                    type="text"
                    value={editingBatch.kode_outlet_lokasi || 'Kantor Lempongsari'}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, kode_outlet_lokasi: e.target.value } : null)}
                    placeholder="Kantor Lempongsari"
                    className="w-full p-2.5 rounded-xl border border-black/8 font-bold text-[#1f1a17] bg-[#faf6f1] focus:bg-white focus:border-[#7a2426]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1">
                    Lead Trainer:
                  </label>
                  <input
                    type="text"
                    value={editingBatch.lead_trainer || ''}
                    onChange={(e) => setEditingBatch(prev => prev ? { ...prev, lead_trainer: e.target.value } : null)}
                    placeholder="Nama trainer"
                    className="w-full p-2.5 rounded-xl border border-black/8 font-semibold text-[#1f1a17]"
                  />
                </div>
              </div>

              {/* DAFTAR PESERTA BATCH MANAGEMENT */}
              <div className="pt-2 border-t border-black/8 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1f1a17] uppercase text-[11px]">
                    Peserta Kelas Batch ({editingBatch.peserta?.length || 0} Peserta)
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAddingManualParticipant(!isAddingManualParticipant)}
                    className="px-2.5 py-1 rounded-lg bg-[#faeeee] hover:bg-[#f2dede] text-[#7a2426] border border-[#7a2426]/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus size={12} />
                    <span>{isAddingManualParticipant ? 'Batal Tambah' : 'Tambah Peserta Manual'}</span>
                  </button>
                </div>

                {/* Manual Participant Entry Form */}
                {isAddingManualParticipant && (
                  <div className="p-3.5 rounded-xl bg-[#faf6f1] border border-black/8 space-y-3 animate-in fade-in zoom-in-95">
                    <span className="font-bold text-xs text-[#7a2426] block">Form Tambah Peserta Manual (Pengganti)</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-[#5c534c] mb-1">Nama Lengkap Kru:</label>
                        <input
                          type="text"
                          value={manualNamaInput}
                          onChange={(e) => setManualNamaInput(e.target.value)}
                          placeholder="Nama kru baru..."
                          className="w-full p-2.5 rounded-xl border border-black/8 text-xs font-semibold bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#5c534c] mb-1">Nama Outlet Tujuan (Kode Otomatis):</label>
                        <OutletNameCombobox
                          value={manualOutletInput}
                          valueMode="name"
                          outlets={outlets}
                          onChange={(val, meta) => {
                            setManualOutletInput(val);
                            if (meta?.created) {
                              setOutlets(db.getTable<Outlet>('outlets'));
                            }
                          }}
                          placeholder="Pilih / ketik nama outlet..."
                          size="sm"
                          allowCreateNew
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-[#5c534c] mb-0.5">Divisi / Posisi:</label>
                        <HaraSelect
                          value={manualDivisiInput}
                          onChange={(val) => setManualDivisiInput(val as Division)}
                          options={[
                            { value: 'Kitchen', label: 'Kitchen' },
                            { value: 'Kasir', label: 'Kasir' },
                            { value: 'Geprek', label: 'Geprek' },
                            { value: 'Helper', label: 'Helper' },
                          ]}
                          compact
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#5c534c] mb-0.5">Tipe Status:</label>
                        <HaraSelect
                          value={manualTipeInput}
                          onChange={(val) => setManualTipeInput(val as any)}
                          options={[
                            { value: 'Karyawan Baru (1-45 Hari)', label: 'Karyawan Baru' },
                            { value: 'Retraining Karyawan Lama', label: 'Retraining Lama' },
                          ]}
                          compact
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddManualParticipantToBatch}
                      className="w-full py-2 rounded-lg bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                    >
                      + Masukkan Peserta ke Batch (Otomatis Simpan ke Master Kru)
                    </button>
                  </div>
                )}

                {/* List of participants in batch */}
                <div className="max-h-40 overflow-y-auto space-y-1.5 border border-black/8 rounded-xl p-2 bg-[#faf6f1]">
                  {(!editingBatch.peserta || editingBatch.peserta.length === 0) ? (
                    <div className="text-center py-4 text-[#837971] italic text-[11px]">
                      Belum ada peserta di batch ini. Klik tombol di atas untuk menambah peserta.
                    </div>
                  ) : (
                    editingBatch.peserta.map((p, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-white border border-black/8 text-xs">
                        <div>
                          <span className="font-bold text-[#1f1a17] block">{idx + 1}. {p.nama_kru}</span>
                          <span className="text-[11px] text-[#5c534c]">
                            {getFullOutletName(p.kode_outlet)} • {p.divisi} • {p.tipe}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveParticipantFromBatch(p.nama_kru)}
                          className="p-1 text-[#a63232] hover:bg-rose-50 rounded cursor-pointer transition-colors"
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

            <div className="p-4 border-t border-black/8 bg-[#faf6f1] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#5c534c] hover:text-[#1f1a17] transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveBatchForm}
                className="px-5 py-2.5 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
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
          <div className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-lg w-full overflow-hidden text-[#1f1a17] animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-black/8 flex items-center justify-between bg-[#faf6f1]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-900 flex items-center justify-center border border-amber-200">
                  <Clock size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#1f1a17]">
                    Standarisasi Target Waktu SOP Realistis
                  </h3>
                  <p className="text-[11px] text-[#5c534c]">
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
              <div className="p-3.5 rounded-xl bg-[#faf6f1] border border-black/8 text-[11px] text-[#5c534c] leading-relaxed">
                Waktu pengerjaan disesuaikan dengan SOP logis HARA Chicken: mulai dari persiapan bahan & dusting (misal 3 mnt), proses menggoreng deep fryer (12 mnt), hingga penirisan dan siap warmer (2 mnt).
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1">
                      1. Dusting / Siap (detik):
                    </label>
                    <input
                      type="number"
                      value={sopEditPersiapanDetik}
                      onChange={(e) => setSopEditPersiapanDetik(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-black/8 font-mono font-bold text-[#1f1a17]"
                      min="0"
                      step="15"
                    />
                    <span className="text-[11px] text-[#5c534c] block mt-0.5">
                      = {Math.round(sopEditPersiapanDetik / 60 * 10) / 10} menit
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1">
                      2. Goreng / Masak (detik):
                    </label>
                    <input
                      type="number"
                      value={sopEditMasakDetik}
                      onChange={(e) => setSopEditMasakDetik(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-black/8 font-mono font-bold text-[#1f1a17]"
                      min="0"
                      step="15"
                    />
                    <span className="text-[11px] text-[#5c534c] block mt-0.5">
                      = {Math.round(sopEditMasakDetik / 60 * 10) / 10} menit
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1">
                      3. Tiris / Plating (detik):
                    </label>
                    <input
                      type="number"
                      value={sopEditFinishingDetik}
                      onChange={(e) => setSopEditFinishingDetik(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-black/8 font-mono font-bold text-[#1f1a17]"
                      min="0"
                      step="15"
                    />
                    <span className="text-[11px] text-[#5c534c] block mt-0.5">
                      = {Math.round(sopEditFinishingDetik / 60 * 10) / 10} menit
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block">
                      Total Akumulasi Waktu Standar:
                    </span>
                    <span className="text-xl font-black font-mono text-[#7a2426]">
                      {Number(sopEditPersiapanDetik) + Number(sopEditMasakDetik) + Number(sopEditFinishingDetik)} detik
                    </span>
                  </div>
                  <span className="text-sm font-bold font-mono text-amber-950 px-2.5 py-1 rounded-lg bg-white border border-amber-300">
                    {Math.round((Number(sopEditPersiapanDetik) + Number(sopEditMasakDetik) + Number(sopEditFinishingDetik)) / 60 * 10) / 10} Menit
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-black/8 bg-[#faf6f1] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsSOPTargetModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#5c534c] hover:text-[#1f1a17] transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveSOPTarget}
                className="px-5 py-2.5 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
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
          <div className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-2xl w-full overflow-hidden text-[#1f1a17] animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-black/8 flex items-center justify-between bg-[#faf6f1] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-[#7a2426] flex items-center justify-center border border-red-200">
                  <Layers size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#1f1a17]">
                    Atur Antrean Menu Praktik Kru
                  </h3>
                  <p className="text-[11px] text-[#5c534c]">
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
                <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1.5">
                  1. Daftar Menu yang Sedang Ditugaskan (Urutan Pengerjaan):
                </label>
                {(() => {
                  const queue = activeSession.productQueue && activeSession.productQueue.length > 0
                    ? activeSession.productQueue
                    : [activeSession.productNama];

                  return (
                    <div className="space-y-1.5 p-3 rounded-xl bg-[#faf6f1] border border-black/8">
                      {queue.map((item, idx) => {
                        const isCurrent = idx === (activeSession.currentProductIndex || 0);
                        const isDone = (activeSession.completedProducts || []).some(cp => cp.productNama === item);

                        return (
                          <div
                            key={`${item}-${idx}`}
                            className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-black/8"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono font-bold shrink-0 ${
                                isCurrent ? 'bg-[#7a2426] text-white' : isDone ? 'bg-emerald-600 text-white' : 'bg-[#eae2d6] text-[#3d3d3d]'
                              }`}>
                                {isDone ? '✓' : idx + 1}
                              </span>
                              <span className="font-bold text-[#1f1a17] truncate">{item}</span>
                              {isCurrent && (
                                <span className="text-[11px] px-1.5 py-0.5 rounded bg-red-100 text-[#7a2426] font-bold shrink-0">
                                  Sedang Diuji
                                </span>
                              )}
                              {isDone && (
                                <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold shrink-0">
                                  Sudah Dinilai
                                </span>
                              )}
                            </div>

                            {queue.length > 1 && (
                              <button
                                type="button"
                                onClick={(e) => handleRemoveProductFromQueue(idx, e)}
                                className="p-1.5 rounded-lg text-[#837971] hover:text-[#a63232] hover:bg-rose-50 transition-colors cursor-pointer"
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
                <label className="block font-bold text-[#5c534c] uppercase text-[11px] mb-1.5">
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
                        className="flex items-center justify-between p-2.5 rounded-xl border border-black/8 bg-white hover:border-neutral-400 text-xs transition-colors"
                      >
                        <div className="min-w-0 pr-2">
                          <span className="font-bold text-[#1f1a17] block truncate">{p.nama}</span>
                          <span className="text-[11px] text-[#5c534c] block truncate">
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
                              ? 'bg-[#f4eee6] text-[#837971] cursor-not-allowed border border-black/8'
                              : 'bg-[#faeeee] hover:bg-[#f2dede] text-[#7a2426] border border-[#7a2426]/20'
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

            <div className="p-4 border-t border-black/8 bg-[#faf6f1] flex items-center justify-between shrink-0">
              <span className="text-[11px] text-[#5c534c]">
                {(activeSession.productQueue || [activeSession.productNama]).length} menu siap diujikan berurutan.
              </span>
              <button
                type="button"
                onClick={() => setIsManageQueueOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#7a2426] hover:bg-[#631c1e] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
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
          <div className="bg-white rounded-2xl border border-black/8 shadow-xl max-w-xl w-full max-h-[90vh] flex flex-col text-[#1f1a17] animate-in fade-in zoom-in-95 duration-150 overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-black/8 flex items-center justify-between shrink-0 bg-emerald-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <FileSpreadsheet size={20} />
                </div>
                <div>
                  <h3 className="font-black text-sm sm:text-base text-[#1f1a17]">
                    Tautan & Pengaturan Google Spreadsheet
                  </h3>
                  <p className="text-[11px] text-[#5c534c]">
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
              <div className="p-4 rounded-xl bg-[#faf6f1] border border-black/8 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="font-bold text-[#1f1a17] uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <FileSpreadsheet size={14} className="text-emerald-700" />
                    <span>1. Link Dokumen Google Spreadsheet Anda:</span>
                  </label>
                  <a
                    href="https://sheets.new"
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] flex items-center gap-1 transition-colors shrink-0 w-fit"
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
                    className="flex-1 p-2.5 rounded-lg border border-black/8 bg-white text-xs font-mono focus:outline-none focus:border-[#7a2426]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      saveGoogleSheetDocUrl(sheetDocUrlInput.trim());
                      showToast('Tautan Google Spreadsheet berhasil disimpan!');
                    }}
                    className="px-4 py-2 bg-[#7a2426] hover:bg-[#631c1e] text-white font-bold rounded-lg cursor-pointer"
                  >
                    Simpan
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#5c534c]">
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
              <div className="p-4 rounded-xl bg-[#faf6f1] border border-black/8 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-[#1f1a17] uppercase tracking-wider text-[11px] flex items-center gap-1.5">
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
                    className="flex-1 p-2.5 rounded-lg border border-black/8 bg-white text-xs font-mono focus:outline-none focus:border-[#7a2426]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      saveGoogleSheetWebhookUrl(sheetWebhookUrlInput.trim());
                      showToast('URL Webhook berhasil disimpan!');
                    }}
                    className="px-4 py-2 bg-[#7a2426] hover:bg-[#631c1e] text-white font-bold rounded-lg cursor-pointer"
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
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-black/8">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(HARA_APPS_SCRIPT_TEMPLATE);
                    setSheetModalCopiedScript(true);
                    setTimeout(() => setSheetModalCopiedScript(false), 2500);
                    showToast('Kode Google Apps Script berhasil disalin ke clipboard!');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#f4eee6] hover:bg-[#eae2d6] text-[#1f1f1f] border border-black/10 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {sheetModalCopiedScript ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  <span>{sheetModalCopiedScript ? 'Script Berhasil Disalin!' : 'Salin Kode Google Apps Script'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportPenilaianToCSV(filteredHistoryList)}
                    className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#faf6f1] border border-black/8 text-xs font-bold text-[#1f1a17] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download size={13} className="text-[#7a2426]" />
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
            <div className="px-5 py-3 border-t border-black/8 bg-[#faf6f1] flex items-center justify-between shrink-0">
              <span className="text-[11px] text-[#5c534c]">
                {sheetDocUrlInput ? '✅ Tautan Google Sheet aktif' : '⚠️ Belum ada tautan dokumen'}
              </span>
              <button
                type="button"
                onClick={() => setIsSheetLinkModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-white border border-black/8 hover:bg-[#f4eee6] text-xs font-bold text-[#1f1a17] cursor-pointer"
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
