import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock, ArrowLeft, ArrowRight, Check, User, Store,
  CheckCircle2, ChevronRight, ChevronLeft, Copy, Printer, AlertCircle,
  HelpCircle, ChevronDown, CheckSquare, MessageSquare, Bookmark,
  X, Lock, Shield, RotateCcw, Send, FileText, ExternalLink,
  Award, Sparkles, BookOpen, Brain, Zap, AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '../lib/storage';
import { resolveRealOutletName } from '../lib/googleSheetSync';
import {
  Outlet, Kru, Division, ExamWeek, SoalUjianMingguan, HasilUjianKruMingguan,
  TrainerExamConfig, AppUser, QuestionType, OnboardingBatch
} from '../types';
import { HaraLogo } from './HaraLogo';
import {
  BANK_SOAL_MINGGUAN,
  getSoalUjianByMinggu,
  hitungProfilPsikologis,
  hitungAnalisisPilar,
  hitungCrossValidationStatus,
  ProfilKarakterEvaluasi,
  AnalisisPilarHasil
} from '../data/bankSoalMingguan';
import { GeometricBackdrop } from './ui/GeometricBackdrop';
import { BatchSearchDropdown } from './ui/BatchSearchDropdown';
import { HaraSelect } from './ui/HaraSelect';

function matchOutletCode(rawOutlet: string | undefined, availableOutlets: Outlet[]): string {
  if (!availableOutlets.length) return rawOutlet || 'HC-PRS01';
  if (!rawOutlet) return availableOutlets[0].kode_outlet;

  const trimmed = rawOutlet.trim().toLowerCase();
  const exact = availableOutlets.find(
    (o) =>
      o.kode_outlet.toLowerCase() === trimmed ||
      o.nama_outlet.toLowerCase() === trimmed
  );
  if (exact) return exact.kode_outlet;

  const realName = resolveRealOutletName(rawOutlet).toLowerCase();
  const byRealName = availableOutlets.find((o) => {
    const nama = o.nama_outlet.toLowerCase();
    return nama === realName || nama.includes(realName) || realName.includes(nama);
  });
  if (byRealName) return byRealName.kode_outlet;

  const partial = availableOutlets.find(
    (o) => o.nama_outlet.toLowerCase().includes(trimmed) || o.kode_outlet.toLowerCase().includes(trimmed)
  );
  return partial ? partial.kode_outlet : availableOutlets[0].kode_outlet;
}

export interface SOPFlashcard {
  id: string;
  category: string;
  station: string;
  question: string;
  keyAnswer: string;
  criticalStandard: string;
  tolerance: string;
}

export const SOP_FLASHCARD_DRILLS: SOPFlashcard[] = [
  {
    id: 'fc-1',
    category: 'Cooking & Thermal Safety',
    station: 'Kitchen & Deep Fryer',
    question: 'Berapa suhu minyak dan durasi penggorengan ayam crispy standar HARA?',
    keyAnswer: 'Suhu kompor 175°C, titik masuk ayam stabil pada 160°C, durasi goreng 12 - 14 menit.',
    criticalStandard: 'Suhu core daging matang wajib mencapai minimal >= 74°C (Food Safe Core Temp). Goyang keranjang fryer tiap 3 menit.',
    tolerance: 'Toleransi suhu minyak saat ayam masuk: 158°C - 162°C. Holding warmer maks 120 menit (60-70°C).'
  },
  {
    id: 'fc-2',
    category: 'Resep Baru RnD 2026',
    station: 'Geprek & Wok',
    question: 'Sebutkan gramatur baku SOP Nasi Goreng Telur (SOP-NasGor-02)?',
    keyAnswer: 'Nasi pera 170g timbang digital, minyak 15ml (1 sendok makan), mix sayur 30g, bumbu ECO 20g timbang.',
    criticalStandard: 'Wajib gunakan 2 slice timun segar dipotong miring 45°. Dilarang menggunakan nasi lembek.',
    tolerance: 'Toleransi gramatur nasi 170g ±3g. Bumbu ECO 20g wajib ditimbang presisi.'
  },
  {
    id: 'fc-3',
    category: 'Saus Spesial RnD 2026',
    station: 'Geprek & Assembly',
    question: 'Bagaimana standar penakaran dan teknik torching Saus Mentai HARA?',
    keyAnswer: 'Takaran 2 solet penuh (±40g) diratakan di atas ayam geprek.',
    criticalStandard: 'Gunakan gas blow torch berjarak 5 - 7 cm dengan api sedang memutar selama 15 - 20 detik sampai caramelized.',
    tolerance: 'Dilarang torch terlalu dekat karena akan menghasilkan aroma gas dan saus gosong pahit.'
  },
  {
    id: 'fc-4',
    category: 'Saus Spesial RnD 2026',
    station: 'Geprek & Assembly',
    question: 'Apa instruksi kritis sebelum menyendok Saus Garlic Ayoli?',
    keyAnswer: 'Saus Ayoli wajib diaduk cepat menggunakan garpu terlebih dahulu agar emulsi stabil.',
    criticalStandard: 'Aduk garpu memastikan tekstur creamy tidak pecah minyak dan aroma bawang putih harum merata.',
    tolerance: 'Garnish dengan taburan peterseli cincang halus dan biji wijen sangrai.'
  },
  {
    id: 'fc-5',
    category: 'Signature Dish',
    station: 'Geprek Cobek Batu',
    question: 'Berapa gramatur sambal bawang HARA dan bagaimana teknik pengolahannya?',
    keyAnswer: 'Gramatur standar 30 gram per porsi ayam geprek.',
    criticalStandard: 'Ulek kasar cabai rawit merah segar & bawang putih kating di cobek batu, lalu siram minyak panas mendidih 160°C.',
    tolerance: 'Dilarang diblender halus menjadi pasta cair. Ayam digeprek 2 - 3 ketukan lembut.'
  },
  {
    id: 'fc-6',
    category: 'Hygiene & Food Safety',
    station: 'Helper & Sanitasi',
    question: 'Sebutkan peruntukan 4 Jenis Lap Warna Resmi HARA (HC-SOP-11-PKP)?',
    keyAnswer: '1) Kanebo: Piring saji; 2) Lap Orange: Meja makan & etalase; 3) Lap Basah Kotak: Meja kompor/kotor; 4) Lap Kering Kotak: Tangan & handle bersih.',
    criticalStandard: 'Pencegahan kontaminasi silang (cross-contamination) 100%. Dilarang menukar peruntukan lap antar area.',
    tolerance: 'Bilas dan rendam sanitizer setiap pergantian shift atau jika lap mulai kotor.'
  },
  {
    id: 'fc-7',
    category: 'Rice Cooker Standards',
    station: 'Kitchen & Helper',
    question: 'Bagaimana rumus takaran air beras Miyako dan aturan holding setelah matang?',
    keyAnswer: '3 cup beras = 4 cup air; 4 cup = 5 cup; 5 cup = 6 cup; 6 cup = 8 cup air.',
    criticalStandard: 'Setelah tombol beralih ke Warm (jegleg), diamkan tertutup tanak 15 menit sebelum diaduk (maks 30 menit di rice cooker gas).',
    tolerance: 'Cuci beras 3 kali hingga bilasan jernih. Porsi saji 170g per piring.'
  },
  {
    id: 'fc-8',
    category: 'K3 & Receiving Gudang',
    station: 'Logistik & Dapur',
    question: 'Berapa batas minimal berat tabung gas LPG datang yang boleh diterima?',
    keyAnswer: 'Tabung 3kg minimal 7.8kg; Tabung 5.5kg minimal 12.4kg; Tabung 12kg minimal 26.8kg.',
    criticalStandard: 'Jika berat timbangan di bawah batas minimal, tabung wajib DITOLAK karena kurang isi dari vendor.',
    tolerance: 'Berat kosong: 3kg = 5kg; 5.5kg = 7.1kg; 12kg = 15kg.'
  },
  {
    id: 'fc-9',
    category: 'Corporate Vision',
    station: 'Budaya & Visi HARA',
    question: 'Sebutkan Visi Resmi HARA Chicken?',
    keyAnswer: 'Menjadi Pelopor Ayam Geprek Tradisional Berkelas Nasional yang dikelola secara Modern dan Profesional dengan Cita Rasa Autentik, Kualitas Terjamin dan Pelayanan Terbaik.',
    criticalStandard: 'Dihayati dan diimplementasikan dalam 12 Perilaku Utama H.A.R.A (Halal, Amanah, Responsif, Adaptif).',
    tolerance: 'Wajib dihafal oleh seluruh insan HARA Chicken dari Kru hingga Manajemen.'
  },
  {
    id: 'fc-10',
    category: 'Closing & Food Waste',
    station: 'Closing Shift',
    question: 'Bahan sisa matang apa saja yang WAJIB ditarik/dilarang dijual besok vs BOLEH disimpan?',
    keyAnswer: 'Wajib Ditarik: Ayam goreng, Tempe, Tahu, Jamur Enoki, Terong, Sup kaldu. Boleh Disimpan Chiller (1-4°C): Spinach, Orange, Adonan Scramble, Teh (maks 12 jam).',
    criticalStandard: 'Bahan hewani dan gorengan berisiko tinggi basi/asam jika disimpan semalaman. Timbang waste closing.',
    tolerance: 'Bahan yang disimpan wajib menggunakan wadah kedap udara bertutup dan berlabel stiker tanggal/jam.'
  }
];

interface UjianKruPublicViewProps {
  onBackToHome?: () => void;
  onGoToAdminLogin?: () => void;
  initialOutlet?: string;
  initialNamaKru?: string;
  initialDivisi?: 'Semua' | Division;
  initialMinggu?: ExamWeek;
}

export const UjianKruPublicView: React.FC<UjianKruPublicViewProps> = ({
  onBackToHome,
  onGoToAdminLogin,
  initialOutlet,
  initialNamaKru,
  initialDivisi,
  initialMinggu,
}) => {
  const [outlets, setOutlets] = useState<Outlet[]>(() => db.getTable<Outlet>('outlets'));
  const [kruList, setKruList] = useState<Kru[]>(() =>
    db.getTable<Kru>('kru').filter((k) => k.status_aktif === 'Aktif')
  );
  const [batches, setBatches] = useState<OnboardingBatch[]>(() => db.getOnboardingBatches());
  const [examConfig, setExamConfig] = useState<TrainerExamConfig>(() => db.getExamConfig());

  useEffect(() => {
    const refresh = () => {
      setOutlets(db.getTable<Outlet>('outlets'));
      setKruList(db.getTable<Kru>('kru').filter((k) => k.status_aktif === 'Aktif'));
      setBatches(db.getOnboardingBatches());
      setExamConfig(db.getExamConfig());
    };
    const unsub = db.subscribe('*', refresh);
    return () => unsub();
  }, []);

  const trainers = useMemo(() => {
    const users = db.getTable<AppUser>('app_users');
    const filtered = users.filter(
      (u) => u.role === 'Trainer' || u.role === 'Area Supervisor' || u.role === 'Kepala Outlet'
    );
    return filtered.length > 0
      ? filtered
      : [{ id: 'usr-1', nama: 'Haikal Abi', role: 'Trainer Lapangan' }];
  }, []);

  const [selectedBatchId, setSelectedBatchId] = useState<string>(() => {
    const list = db.getOnboardingBatches();
    return list[0]?.id || 'batch-ob-2026-11-24';
  });
  const [namaKru, setNamaKru] = useState<string>(initialNamaKru || '');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [sessionPinInput, setSessionPinInput] = useState<string>('');
  const [activeExamSessionId, setActiveExamSessionId] = useState<string | null>(null);
  const [verifiedSessionPin, setVerifiedSessionPin] = useState<string>('');
  const [examStartedAt, setExamStartedAt] = useState<string | null>(null);
  const [isVerifyingPin, setIsVerifyingPin] = useState<boolean>(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [selectedOutlet, setSelectedOutlet] = useState<string>(() => {
    const outs = db.getTable<Outlet>('outlets');
    return matchOutletCode(initialOutlet, outs);
  });
  const [selectedDivisi, setSelectedDivisi] = useState<Division>(() => {
    if (initialDivisi && initialDivisi !== 'Semua') return initialDivisi;
    return 'Kitchen';
  });
  const [selectedTrainer] = useState<string>(() => {
    return trainers.length > 0
      ? `${trainers[0].nama} (${trainers[0].role})`
      : 'Haikal Abi (Lead Trainer)';
  });

  // Sync URL query initialOutlet / initialNamaKru if updated
  useEffect(() => {
    if (initialOutlet) {
      setSelectedOutlet(matchOutletCode(initialOutlet, outlets));
    }
  }, [initialOutlet, outlets]);

  useEffect(() => {
    if (initialNamaKru) {
      setNamaKru(initialNamaKru);
    }
  }, [initialNamaKru]);

  const activeExamWeek = useMemo<ExamWeek>(() => {
    if (initialMinggu) return initialMinggu;
    if (examConfig.mode === 'kunci_paket' && examConfig.paket_terkunci) {
      return examConfig.paket_terkunci;
    }
    const trimmed = namaKru.trim().toLowerCase();
    if (trimmed) {
      const ojtList = db.getOJTMonitoring();
      const found = ojtList.find((m) => m.nama_kru.toLowerCase() === trimmed);
      if (found && found.minggu_aktif) {
        const wMap: Record<number, ExamWeek> = {
          1: 'MINGGU_1',
          2: 'MINGGU_2',
          3: 'MINGGU_3',
          4: 'MINGGU_4',
        };
        return wMap[found.minggu_aktif] || 'MINGGU_1';
      }
    }
    return examConfig.paket_terkunci || 'MINGGU_1';
  }, [initialMinggu, examConfig, namaKru]);

  // Alur: 'setup' -> 'flashcard' -> 'exam' -> 'result'
  const [stage, setStage] = useState<'setup' | 'flashcard' | 'exam' | 'result'>('setup');
  const [flashcardIndex, setFlashcardIndex] = useState<number>(0);
  const [isCardFlipped, setIsCardFlipped] = useState<boolean>(false);

  // Active exam questions
  const [questions, setQuestions] = useState<SoalUjianMingguan[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({});
  const [showQuestionGrid, setShowQuestionGrid] = useState(false);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);

  // Section Filter: 'ALL' | 'PILIHAN_GANDA' | 'ESSAY_HOTS' | 'KARAKTERISTIK_PSIKOLOGIS'
  const [activeSectionFilter, setActiveSectionFilter] = useState<'ALL' | QuestionType>('ALL');

  // Resilient Timestamp-Based Exam Timer
  const [totalTimeLeft, setTotalTimeLeft] = useState<number>(30 * 60);
  const [examEndAt, setExamEndAt] = useState<number | null>(null);
  const [tabSwitchCount, setTabSwitchCount] = useState<number>(0);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  // Remedial Cooldown Timer (30 minutes = 1800s)
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);

  // Submission Results
  const [submittedRecord, setSubmittedRecord] = useState<HasilUjianKruMingguan | null>(null);
  const [profilPsikometrikResult, setProfilPsikometrikResult] = useState<ProfilKarakterEvaluasi | null>(null);
  const [analisisPilarResult, setAnalisisPilarResult] = useState<AnalisisPilarHasil | null>(null);
  const [wrongQuestionsReview, setWrongQuestionsReview] = useState<SoalUjianMingguan[]>([]);

  // Check existing cooldown on load or crew change
  useEffect(() => {
    if (!namaKru.trim()) {
      setCooldownRemaining(0);
      return;
    }
    const key = `hara_exam_cooldown_${namaKru.trim().toLowerCase()}`;
    const nextRetry = localStorage.getItem(key);
    if (nextRetry) {
      const remainingSec = Math.ceil((parseInt(nextRetry, 10) - Date.now()) / 1000);
      if (remainingSec > 0) {
        setCooldownRemaining(remainingSec);
      } else {
        localStorage.removeItem(key);
        setCooldownRemaining(0);
      }
    } else {
      setCooldownRemaining(0);
    }
  }, [namaKru]);

  // Cooldown countdown tick
  useEffect(() => {
    if (cooldownRemaining <= 0) return;
    const interval = setInterval(() => {
      setCooldownRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          const key = `hara_exam_cooldown_${namaKru.trim().toLowerCase()}`;
          localStorage.removeItem(key);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldownRemaining, namaKru]);

  // Resilient wall-clock exam timer tick (stays accurate if screen locks or browser suspends)
  useEffect(() => {
    if (stage !== 'exam' || !examEndAt) return;
    const syncRemaining = () => {
      const remaining = Math.max(0, Math.ceil((examEndAt - Date.now()) / 1000));
      setTotalTimeLeft(remaining);
      if (remaining <= 0) {
        handleFinishExam();
      }
    };
    syncRemaining();
    const timer = setInterval(syncRemaining, 500);
    const handleVis = () => {
      if (!document.hidden) syncRemaining();
    };
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVis);
    };
  }, [stage, examEndAt]);

  // Silent tab switch detection
  useEffect(() => {
    if (stage !== 'exam') return;
    const handleVisibilityChange = () => {
      if (document.hidden) setTabSwitchCount((prev) => prev + 1);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [stage]);

  const currentOutletObj = useMemo(() => {
    return outlets.find((o) => o.kode_outlet === selectedOutlet) || outlets[0];
  }, [outlets, selectedOutlet]);

  const selectedBatch = useMemo(() => {
    if (selectedBatchId === 'ALL') return null;
    return batches.find((b) => b.id === selectedBatchId) || null;
  }, [batches, selectedBatchId]);

  const displayedCandidates = useMemo(() => {
    if (selectedBatch && Array.isArray(selectedBatch.peserta) && selectedBatch.peserta.length > 0) {
      return selectedBatch.peserta.map((p, idx) => ({
        id: p.kru_id || `batch-p-${idx}`,
        nama_kru: p.nama_kru,
        placement: p.kode_outlet || 'Kantor Lempongsari',
        jabatan: p.jabatan || '',
        divisi: (p.divisi || 'Kitchen') as Division,
      }));
    }
    const resolvedSelected = resolveRealOutletName(currentOutletObj?.nama_outlet || selectedOutlet).toLowerCase();
    return kruList
      .filter((k) => {
        const kCode = (k.kode_outlet || '').toLowerCase();
        const kPlace = resolveRealOutletName(k.outlet_penempatan || k.kode_outlet).toLowerCase();
        return kCode === selectedOutlet.toLowerCase() || kPlace === resolvedSelected;
      })
      .map((k) => ({
        id: k.id,
        nama_kru: k.nama_kru,
        placement: k.outlet_penempatan || k.kode_outlet,
        jabatan: k.jabatan || '',
        divisi: k.divisi,
      }));
  }, [selectedBatch, kruList, selectedOutlet, currentOutletObj]);

  // Questions segmented by 3 sections
  const sections = useMemo(() => {
    const pg = questions.filter(q => q.tipe === 'PILIHAN_GANDA');
    const essay = questions.filter(q => q.tipe === 'ESSAY_HOTS');
    const sjt = questions.filter(q => q.tipe === 'KARAKTERISTIK_PSIKOLOGIS');
    return {
      pg,
      essay,
      sjt,
      pgAnswered: pg.filter(q => !!answers[q.id]).length,
      essayAnswered: essay.filter(q => !!answers[q.id]?.trim()).length,
      sjtAnswered: sjt.filter(q => !!answers[q.id]).length,
    };
  }, [questions, answers]);

  const filteredQuestions = useMemo(() => {
    if (activeSectionFilter === 'ALL') return questions;
    return questions.filter(q => q.tipe === activeSectionFilter);
  }, [questions, activeSectionFilter]);

  const currentQ = questions[currentIndex] || questions[0];

  const handleStartExam = async () => {
    if (!namaKru.trim()) {
      setStartError('Silakan pilih nama lengkap Anda dari daftar roster peserta terlebih dahulu.');
      return;
    }

    const matchedRoster =
      displayedCandidates.find((c) => c.id === selectedEmployeeId) ||
      displayedCandidates.find((c) => c.nama_kru.toLowerCase() === namaKru.trim().toLowerCase()) ||
      kruList.find((k) => k.id === selectedEmployeeId) ||
      kruList.find((k) => k.nama_kru.toLowerCase() === namaKru.trim().toLowerCase());

    if (!matchedRoster) {
      setStartError('Identitas kru wajib dipilih dari daftar roster aktif (bukan ketikan bebas).');
      return;
    }

    const cleanPin = sessionPinInput.trim().toUpperCase();
    if (!cleanPin || cleanPin.length < 4) {
      setStartError('Masukkan PIN Sesi Ujian yang diterbitkan Trainer/Admin sebelum memulai ujian.');
      return;
    }

    if (cooldownRemaining > 0) {
      setStartError(`Anda sedang dalam Jeda Waktu Belajar Mandiri (${Math.ceil(cooldownRemaining / 60)} menit tersisa) sebelum dapat mengulang ujian.`);
      return;
    }

    setIsVerifyingPin(true);
    setStartError(null);
    let verifiedSessionId = '';
    try {
      const res = await fetch('/api/exam/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'HaraTROS' },
        body: JSON.stringify({
          pin: cleanPin,
          employee_id: matchedRoster.id,
          nama_kru: matchedRoster.nama_kru,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.session?.id) {
        setStartError(data.message || 'PIN Sesi Ujian tidak valid atau sudah kedaluwarsa.');
        return;
      }
      verifiedSessionId = String(data.session.id);
    } catch {
      setStartError('Tidak dapat memverifikasi PIN Sesi Ujian ke server. Periksa koneksi internet.');
      return;
    } finally {
      setIsVerifyingPin(false);
    }

    setSelectedEmployeeId(matchedRoster.id);
    setNamaKru(matchedRoster.nama_kru);
    setActiveExamSessionId(verifiedSessionId);
    setVerifiedSessionPin(cleanPin);
    setExamStartedAt(new Date().toISOString());

    const pool = getSoalUjianByMinggu(activeExamWeek, selectedDivisi);
    const examQuestions = pool.length > 0 ? pool : BANK_SOAL_MINGGUAN.slice(0, 25);
    setQuestions(examQuestions);

    setCurrentIndex(0);
    setAnswers({});
    setFlaggedQuestions({});

    const durationMinutes = examConfig.durasi_menit && examConfig.durasi_menit >= 15
      ? examConfig.durasi_menit
      : Math.max(25, examQuestions.length);
    const totalSec = durationMinutes * 60;
    setTotalTimeLeft(totalSec);
    setExamEndAt(Date.now() + totalSec * 1000);

    setStage('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectOption = (questionId: string, optionLabel: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionLabel }));
  };

  const handleEssayChange = (questionId: string, text: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: text }));
  };

  const handleFinishExam = () => {
    let pgTotal = 0;
    let pgCorrect = 0;
    let essayTotal = 0;
    let essayScoreAccum = 0;
    const wrongList: SoalUjianMingguan[] = [];

    questions.forEach((q) => {
      if (q.tipe === 'PILIHAN_GANDA') {
        pgTotal += q.bobot;
        if (answers[q.id] === q.jawaban_benar) {
          pgCorrect += q.bobot;
        } else {
          wrongList.push(q);
        }
      } else if (q.tipe === 'ESSAY_HOTS') {
        essayTotal += q.bobot;
        const essayAns = (answers[q.id] || '').toLowerCase();
        if (essayAns.trim().length > 15) {
          const keywords = q.kata_kunci_essay || [];
          const hits = keywords.filter((k) => essayAns.includes(k.toLowerCase())).length;
          const ratio = keywords.length > 0 ? Math.min(1, hits / Math.max(2, keywords.length * 0.6)) : 0.8;
          essayScoreAccum += Math.round(q.bobot * ratio);
        } else {
          wrongList.push(q);
        }
      }
    });

    const skorPG = pgTotal > 0 ? Math.round((pgCorrect / pgTotal) * 100) : 85;
    const skorEssay = essayTotal > 0 ? Math.round((essayScoreAccum / essayTotal) * 100) : 80;
    const skorAkhir = Math.round((skorPG * 0.6) + (skorEssay * 0.4));
    const passed = skorAkhir >= (examConfig.passing_grade || 75);

    const profilKarakter = hitungProfilPsikologis(answers);
    const analisisPilar = hitungAnalisisPilar(answers, questions);

    // Cross validation check (Tes Psikologi vs Attitude Lapangan Standar 82)
    const crossVal = hitungCrossValidationStatus(profilKarakter.skor_rata_rata, 82);

    const weekNumMap: Record<ExamWeek, 1 | 2 | 3 | 4> = {
      MINGGU_1: 1,
      MINGGU_2: 2,
      MINGGU_3: 3,
      MINGGU_4: 4,
    };

    const recordId = `exam-${Date.now()}`;
    const timestampStr = new Date().toISOString();

    const examRecord: HasilUjianKruMingguan = {
      id: recordId,
      tanggal: timestampStr,
      nama_kru: namaKru.trim(),
      kode_outlet: selectedOutlet,
      nama_outlet: currentOutletObj?.nama_outlet || selectedOutlet,
      trainer_penilai: selectedTrainer,
      divisi: selectedDivisi,
      minggu: activeExamWeek,
      mingguNomor: weekNumMap[activeExamWeek],
      skor_pilihan_ganda: skorPG,
      skor_essay: skorEssay,
      skor_akhir_komposit: skorAkhir,
      status_kelulusan: passed ? 'Lulus Kompeten' : 'Remedial Terbimbing',
      jawaban_kru: answers,
      profil_psikologis: {
        integritas: profilKarakter.integritas,
        ketahanan_stres: profilKarakter.ketahanan_stres,
        fokus_pelanggan: profilKarakter.fokus_pelanggan,
        disiplin_sop: profilKarakter.disiplin_sop,
        kerjasama_tim: profilKarakter.kerjasama_tim,
        inisiatif_kepemimpinan: profilKarakter.inisiatif_kepemimpinan,
        skor_rata_rata: profilKarakter.skor_rata_rata,
        archetype_name: profilKarakter.archetype_name,
        red_flag_detected: profilKarakter.red_flag_detected,
        red_flag_notes: profilKarakter.red_flag_notes,
        rekomendasi_stasiun: profilKarakter.rekomendasi_stasiun,
        panduan_bimbingan_sm: profilKarakter.panduan_bimbingan_sm,
        cross_validation_status: crossVal,
        tipe_kepribadian_kerja: profilKarakter.tipe_kepribadian_kerja,
        kesimpulan_trainer: profilKarakter.kesimpulan_trainer,
        rekomendasi_pendampingan: profilKarakter.rekomendasi_pendampingan,
      },
      analisis_pilar: {
        sop_jobdesk: analisisPilar.sop_jobdesk,
        peraturan_perusahaan: analisisPilar.peraturan_perusahaan,
        karakter_integritas: analisisPilar.karakter_integritas,
        visi_misi_hara: analisisPilar.visi_misi_hara,
        pilar_terendah: analisisPilar.pilar_terendah,
        rekomendasi_coaching: analisisPilar.rekomendasi_coaching,
        materi_rekomendasi: analisisPilar.materi_rekomendasi,
      },
      catatan_trainer: `Ujian mandiri diserahkan oleh ${namaKru}. Status: ${passed ? 'LULUS' : 'REMEDIAL'}.`,
      jumlah_pindah_tab: tabSwitchCount,
      employee_id: selectedEmployeeId || undefined,
      kru_id: selectedEmployeeId || undefined,
      exam_session_id: activeExamSessionId || undefined,
      started_at: examStartedAt || timestampStr,
      finished_at: timestampStr,
      created_at: timestampStr,
    };

    db.saveHasilUjianMingguan(examRecord);

    if (activeExamSessionId && verifiedSessionPin && selectedEmployeeId) {
      void fetch('/api/exam/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'HaraTROS' },
        body: JSON.stringify({
          session_id: activeExamSessionId,
          pin: verifiedSessionPin,
          employee_id: selectedEmployeeId,
          started_at: examStartedAt || timestampStr,
          finished_at: timestampStr,
          tab_switch_count: tabSwitchCount,
          exam_record: examRecord,
        }),
      }).catch(() => {});
    }

    // Remedial Cooldown 30 Menit jika < 75
    if (!passed) {
      const cooldownSec = 30 * 60; // 30 minutes
      const nextTime = Date.now() + cooldownSec * 1000;
      localStorage.setItem(`hara_exam_cooldown_${namaKru.trim().toLowerCase()}`, nextTime.toString());
      setCooldownRemaining(cooldownSec);

      // Auto-trigger TNA & Coaching
      const wrongTopics: string[] = [];
      if (analisisPilar?.pilar_terendah) wrongTopics.push(analisisPilar.pilar_terendah);
      if (analisisPilar?.materi_rekomendasi) {
        if (Array.isArray(analisisPilar.materi_rekomendasi)) {
          wrongTopics.push(...analisisPilar.materi_rekomendasi);
        } else {
          wrongTopics.push(String(analisisPilar.materi_rekomendasi));
        }
      }
      db.triggerAutoRemedialAndTNA({
        nama_kru: namaKru.trim(),
        kode_outlet: selectedOutlet,
        divisi: selectedDivisi === 'Semua' ? 'Kitchen' : selectedDivisi,
        skor: skorAkhir,
        topikSalah: wrongTopics.length > 0 ? wrongTopics : ['SOP Penggorengan 175°C / 160°C & Titik Kritis'],
        sumberTemuan: `Ujian Online Mingguan (${activeExamWeek} - Skor ${skorAkhir}/100)`,
        catatan: `Remedial Terbimbing. Jeda belajar 30 menit diaktifkan.`,
      });
    }

    setSubmittedRecord(examRecord);
    setProfilPsikometrikResult(profilKarakter);
    setAnalisisPilarResult(analisisPilar);
    setWrongQuestionsReview(wrongList);
    setShowConfirmSubmit(false);
    setStage('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUnlockCooldownTrainer = () => {
    localStorage.removeItem(`hara_exam_cooldown_${namaKru.trim().toLowerCase()}`);
    setCooldownRemaining(0);
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCopyReceipt = () => {
    if (!submittedRecord) return;
    const msg = `*LEMBAR BUKTI HASIL EVALUASI KRU HARA CHICKEN*
No. Registrasi: ${submittedRecord.id}
Nama Kru: ${submittedRecord.nama_kru}
Outlet: ${submittedRecord.nama_outlet || submittedRecord.kode_outlet}
Divisi: ${submittedRecord.divisi}
Skor Kognitif Teori: ${submittedRecord.skor_akhir_komposit}/100 (${submittedRecord.status_kelulusan.toUpperCase()})
Indeks Psikometri 6D: ${submittedRecord.profil_psikologis?.skor_rata_rata || 86}%
Archetype Karakter: ${submittedRecord.profil_psikologis?.archetype_name || 'Guardian of Standard'}
Tanggal: ${new Date(submittedRecord.tanggal).toLocaleDateString('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})} WIB

_Tersimpan resmi di sistem HARA Chicken Indonesia._`;

    navigator.clipboard.writeText(msg).then(() => {
      setCopiedReceipt(true);
      setTimeout(() => setCopiedReceipt(false), 3000);
    });
  };

  const answeredCount = Object.keys(answers).length;
  const progressPercent = questions.length > 0 ? Math.round(((currentIndex + 1) / questions.length) * 100) : 0;

  return (
    <div className="relative min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between selection:bg-[#96171B] selection:text-white overflow-hidden">
      {/* Outer Margin Geometric Backdrop - Never overlaps content */}
      <GeometricBackdrop variant="exam" />

      {/* Floating Island Top Header */}
      <header className="relative z-30 pt-4 px-4 sm:px-6">
        <div className="max-w-5xl w-full mx-auto px-5 py-3 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <HaraLogo size="sm" variant="horizontal" />
            <div className="hidden sm:block h-4 w-px bg-slate-200" />
            <span className="hidden sm:inline text-xs font-semibold text-slate-500">
              Portal Ujian Mandiri & Asesmen Karakter Kru
            </span>
          </div>

          <div className="flex items-center gap-3">
            {stage === 'exam' && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 text-[#96171B] font-mono text-xs font-bold tracking-tight shadow-2xs">
                <Clock size={13} className="text-[#96171B]" />
                <span className="tabular-nums">{formatTimer(totalTimeLeft)} Min</span>
              </div>
            )}

            {stage !== 'exam' && onGoToAdminLogin && (
              <button
                type="button"
                onClick={onGoToAdminLogin}
                className="text-xs font-semibold text-slate-600 hover:text-[#96171B] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-[#96171B]/40 hover:bg-red-50/50 transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Shield size={13} className="text-[#96171B]" />
                <span>Portal Staf / Trainer</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-4xl w-full mx-auto px-4 py-8 sm:py-12 flex flex-col justify-center">
        
        {/* ===================================================================
            TAHAP 1: FORM PENDAFTARAN PESERTA UJIAN (ROUNDED-3XL CARD)
            =================================================================== */}
        {stage === 'setup' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-lg mx-auto"
          >
            <div className="card-enterprise rounded-2xl p-7 sm:p-10 space-y-6 shadow-xs border border-slate-200/80">
              
              <div className="text-center pb-2">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-red-50 text-[#96171B] mb-3.5 border border-red-100 shadow-2xs">
                  <User size={26} />
                </div>
                <h1 className="text-2xl font-bold font-['Outfit'] text-[#0F172A] tracking-tight">
                  Lembar Ujian Kompetensi Kru
                </h1>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                  Evaluasi Standar Operasional: Teori SOP (25%), Praktik HOTS, & Profil Karakter Kerja SJT
                </p>
              </div>

              {/* Cooldown Active Alert */}
              {cooldownRemaining > 0 && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    <Clock size={16} className="text-amber-700 animate-spin" />
                    <span>Jeda Belajar Mandiri Sebelum Remedial Aktif</span>
                  </div>
                  <p className="text-amber-800 text-[11px] leading-relaxed">
                    Sistem memberikan jeda 30 menit agar Anda mempelajari kembali materi SOP yang belum dikuasai sebelum mengulang ujian.
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-sm font-black text-amber-950">
                      Sisa Waktu: {formatTimer(cooldownRemaining)}
                    </span>
                    <button
                      type="button"
                      onClick={handleUnlockCooldownTrainer}
                      className="text-[10px] text-amber-900 underline hover:font-bold cursor-pointer"
                      title="Buka kunci segera untuk keperluan verifikasi trainer"
                    >
                      Buka Kunci (Trainer Override)
                    </button>
                  </div>
                </div>
              )}

              {/* Start Validation Error */}
              {startError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between gap-2">
                  <span>{startError}</span>
                  <button type="button" onClick={() => setStartError(null)} className="text-rose-700 font-bold cursor-pointer shrink-0">
                    Tutup
                  </button>
                </div>
              )}

              {/* Form Inputs */}
              <div className="space-y-4">
                {/* Pilihan Batch Onboarding (Searchable Dropdown) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Pilih Kelas Batch Onboarding / Sumber Daftar Kru
                  </label>
                  <BatchSearchDropdown
                    batches={batches}
                    selectedBatchId={selectedBatchId}
                    onSelectBatch={setSelectedBatchId}
                    includeAllOption
                    allOptionLabel="Semua Kru Terdaftar Berdasarkan Cabang Outlet"
                  />
                </div>

                {/* Quick-Select Daftar Peserta Batch */}
                {displayedCandidates.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                        {selectedBatch ? `Daftar Peserta (${displayedCandidates.length})` : `Kru Terdaftar Outlet (${displayedCandidates.length})`}
                      </span>
                      <span className="text-[11px] text-slate-500">Klik nama untuk isi otomatis</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
                      {displayedCandidates.map((cand) => {
                        const isSelected = namaKru.trim().toLowerCase() === cand.nama_kru.toLowerCase();
                        return (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => {
                              setSelectedEmployeeId(cand.id);
                              setNamaKru(cand.nama_kru);
                              setSelectedOutlet(matchOutletCode(cand.placement, outlets));
                              setSelectedDivisi(cand.divisi || 'Kitchen');
                              setStartError(null);
                            }}
                            className={`text-left px-3 py-2 rounded-xl border transition-all cursor-pointer flex flex-col gap-0.5 ${
                              isSelected
                                ? 'bg-red-50 border-[#96171B] text-[#96171B] ring-1 ring-[#96171B]/20'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <span className="text-xs font-bold leading-tight truncate">{cand.nama_kru}</span>
                            <span className="text-[10px] text-slate-500 truncate">
                              {cand.jabatan && cand.jabatan.toLowerCase().includes('kepala outlet')
                                ? cand.jabatan
                                : `Outlet ${cand.placement}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Peserta Terpilih dari Roster <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={namaKru ? `${namaKru}${selectedEmployeeId ? ` (ID: ${selectedEmployeeId})` : ''}` : ''}
                    placeholder="Klik nama Anda pada daftar peserta di atas..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder-slate-400 bg-slate-100/80 cursor-default"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    PIN Sesi Ujian (dari Trainer / Admin) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={sessionPinInput}
                    onChange={(e) => {
                      setSessionPinInput(e.target.value.toUpperCase());
                      if (startError) setStartError(null);
                    }}
                    maxLength={12}
                    placeholder="Contoh: AB7K9Q"
                    autoComplete="off"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-mono uppercase tracking-widest text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 bg-slate-50/50 hover:bg-white focus:bg-white transition-all shadow-2xs"
                  />
                  <p className="text-[10.5px] text-slate-500 mt-1">
                    Ujian wajib menggunakan PIN Sesi unik yang aktif. Mode latihan Flashcard tetap terbuka tanpa PIN.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Cabang Outlet <span className="text-rose-500">*</span>
                  </label>
                  <HaraSelect
                    value={selectedOutlet}
                    onChange={(val) => setSelectedOutlet(val)}
                    options={outlets.map((o) => ({
                      value: o.kode_outlet,
                      label: `${o.nama_outlet} (${o.kode_outlet})`,
                    }))}
                    searchable
                    searchPlaceholder="Cari cabang outlet..."
                    size="md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Spesialisasi Stasiun Kerja <span className="text-rose-500">*</span>
                  </label>
                  <HaraSelect
                    value={selectedDivisi}
                    onChange={(val) => setSelectedDivisi(val as Division)}
                    options={[
                      { value: 'Kitchen', label: 'Kitchen & Fryer (Deep Fryer 175°C / Minyak 160°C)' },
                      { value: 'Geprek', label: 'Geprek & Sambal Bawang (Cobek 30g + Minyak Panas)' },
                      { value: 'Kasir', label: 'Kasir & POS ESB (Layanan Tamu 5S & Cash)' },
                      { value: 'Helper', label: 'Helper & Sanitasi (Disiplin 4 Warna Lap & K3)' },
                    ]}
                    size="md"
                  />
                </div>
              </div>

              {/* Cooldown Alert Banner jika kru masih dalam masa tunggu */}
              {cooldownRemaining > 0 && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-left space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                      <Clock size={15} className="text-rose-700" />
                      Masa Tunggu Cooldown: <span className="tabular-nums">{formatTimer(cooldownRemaining)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleUnlockCooldownTrainer}
                      className="text-[10px] text-rose-800 underline hover:font-bold cursor-pointer"
                    >
                      Buka Kunci Trainer
                    </button>
                  </div>
                  <p className="text-[11px] text-rose-700 leading-relaxed">
                    Ujian sebelumnya belum mencapai KKM 75. Silakan manfaatkan waktu 30 menit ini untuk mengulang materi SOP menggunakan Flashcard Drill:
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFlashcardIndex(0);
                      setIsCardFlipped(false);
                      setStage('flashcard');
                    }}
                    className="w-full py-2.5 rounded-xl bg-white border border-rose-300 text-rose-800 font-bold text-xs hover:bg-rose-100/50 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles size={14} className="text-amber-600" />
                    Buka Flashcard Drill Selama Cooldown
                  </button>
                </div>
              )}

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={() => void handleStartExam()}
                  disabled={!namaKru.trim() || !sessionPinInput.trim() || cooldownRemaining > 0 || isVerifyingPin}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#96171B] hover:bg-[#7A1216] active:bg-[#600E12] text-white font-bold text-sm shadow-md shadow-red-950/15 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>{isVerifyingPin ? 'Memverifikasi PIN Sesi...' : 'Verifikasi PIN & Mulai Ujian'}</span>
                  <ArrowRight size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFlashcardIndex(0);
                    setIsCardFlipped(false);
                    setStage('flashcard');
                  }}
                  className="w-full py-3 px-6 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                >
                  <Sparkles size={15} className="text-amber-600" />
                  <span>Smart SOP Flashcard Drill (Latihan Kilat)</span>
                </button>
              </div>

              <div className="text-center pt-1">
                <p className="text-[11px] text-slate-400">
                  Standar Kelulusan KKM: <span className="font-bold text-slate-700">75 Poin</span> • Waktu Pengerjaan: 30 Menit
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* ===================================================================
            TAHAP INTERAKTIF: SMART SOP FLASHCARD DRILL
            Latihan mandiri sebelum ujian atau selama masa tunggu cooldown
            =================================================================== */}
        {stage === 'flashcard' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="w-full max-w-xl mx-auto space-y-4"
          >
            {/* Top Navigation Bar Flashcard */}
            <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-red-50 text-[#96171B] border border-red-200 flex items-center justify-center font-bold text-xs font-mono">
                  {flashcardIndex + 1}
                </span>
                <div>
                  <h3 className="text-xs font-bold uppercase text-[#0F172A]">
                    Flashcard SOP {flashcardIndex + 1} dari {SOP_FLASHCARD_DRILLS.length}
                  </h3>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {SOP_FLASHCARD_DRILLS[flashcardIndex].station}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStage('setup')}
                className="text-xs font-bold text-slate-600 hover:text-[#96171B] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Kembali ke Form Ujian
              </button>
            </div>

            {/* Interactive 3D Flip Card */}
            <div
              onClick={() => setIsCardFlipped(!isCardFlipped)}
              className="bg-white border border-slate-200 hover:border-[#96171B]/50 transition-colors rounded-xl p-6 sm:p-8 shadow-sm cursor-pointer min-h-[300px] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-50 border border-slate-200 text-slate-700">
                    {SOP_FLASHCARD_DRILLS[flashcardIndex].category}
                  </span>
                  <span className="text-[10px] font-bold text-[#96171B] flex items-center gap-1">
                    <RotateCcw size={12} />
                    {isCardFlipped ? 'Klik untuk Lihat Pertanyaan' : 'Klik untuk Lihat Jawaban Baku'}
                  </span>
                </div>

                {!isCardFlipped ? (
                  /* FRONT: PERTANYAAN */
                  <div className="space-y-4 pt-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      Pertanyaan Parameter SOP:
                    </span>
                    <h2 className="text-lg sm:text-xl font-bold font-['Outfit'] text-[#0F172A] leading-snug">
                      "{SOP_FLASHCARD_DRILLS[flashcardIndex].question}"
                    </h2>
                    <p className="text-xs text-slate-400 italic">
                      Ingat kembali SOP dan titik kritis sebelum membalik kartu...
                    </p>
                  </div>
                ) : (
                  /* BACK: JAWABAN BAKU & TITIK KRITIS */
                  <div className="space-y-3 pt-2 animate-in fade-in">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
                      ✓ Jawaban Baku Resmi HARA:
                    </span>
                    <p className="text-sm font-bold text-[#0F172A] bg-emerald-50/70 border border-emerald-200 p-3 rounded-xl leading-relaxed">
                      {SOP_FLASHCARD_DRILLS[flashcardIndex].keyAnswer}
                    </p>

                    <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-1.5 text-xs">
                      <div className="font-bold text-[#96171B] flex items-center gap-1.5">
                        <AlertTriangle size={13} />
                        Titik Kritis SOP:
                      </div>
                      <p className="text-slate-700 leading-relaxed text-[11px]">
                        {SOP_FLASHCARD_DRILLS[flashcardIndex].criticalStandard}
                      </p>
                    </div>

                    <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200/80">
                      <span className="font-bold text-slate-700">Standar Toleransi: </span>
                      {SOP_FLASHCARD_DRILLS[flashcardIndex].tolerance}
                    </div>
                  </div>
                )}
              </div>

              {/* Progress & Flip Action */}
              <div className="pt-6 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                <span>Kartu {flashcardIndex + 1} dari {SOP_FLASHCARD_DRILLS.length}</span>
                <span className="font-bold text-[#96171B] underline">
                  {isCardFlipped ? 'Tampilkan Sisi Depan' : 'Buka Kunci Jawaban'}
                </span>
              </div>
            </div>

            {/* Bottom Controls: Prev / Next */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  if (flashcardIndex > 0) {
                    setFlashcardIndex(flashcardIndex - 1);
                    setIsCardFlipped(false);
                  }
                }}
                disabled={flashcardIndex === 0}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft size={16} />
                <span>Kartu Sebelumnya</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (flashcardIndex < SOP_FLASHCARD_DRILLS.length - 1) {
                    setFlashcardIndex(flashcardIndex + 1);
                    setIsCardFlipped(false);
                  } else {
                    setStage('setup');
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#96171B] hover:bg-[#7A1215] text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <span>{flashcardIndex === SOP_FLASHCARD_DRILLS.length - 1 ? 'Selesai Latihan' : 'Kartu Selanjutnya'}</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* ===================================================================
            TAHAP 2: RUANG ASESMEN MODERN
            Dengan 3 Bagian: PG SOP, Essay HOTS, & Asesmen Karakter SJT
            =================================================================== */}
        {stage === 'exam' && currentQ && (
          <motion.div
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="w-full max-w-2xl mx-auto space-y-4"
          >
            {/* 3-Section Jump Bar */}
            <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-xs p-2 flex items-center justify-between gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setActiveSectionFilter('PILIHAN_GANDA');
                  const firstIdx = questions.findIndex((q) => q.tipe === 'PILIHAN_GANDA');
                  if (firstIdx >= 0) setCurrentIndex(firstIdx);
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-center font-bold transition-all cursor-pointer ${
                  currentQ.tipe === 'PILIHAN_GANDA'
                    ? 'bg-red-50 text-[#96171B] border border-red-200/80 shadow-2xs'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="text-[10px] uppercase font-semibold text-slate-400">Bagian 1</div>
                <div className="tabular-nums">PG SOP ({sections.pgAnswered}/{sections.pg.length})</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSectionFilter('ESSAY_HOTS');
                  const firstIdx = questions.findIndex((q) => q.tipe === 'ESSAY_HOTS');
                  if (firstIdx >= 0) setCurrentIndex(firstIdx);
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-center font-bold transition-all cursor-pointer ${
                  currentQ.tipe === 'ESSAY_HOTS'
                    ? 'bg-red-50 text-[#96171B] border border-red-200/80 shadow-2xs'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="text-[10px] uppercase font-semibold text-slate-400">Bagian 2</div>
                <div className="tabular-nums">Essay HOTS ({sections.essayAnswered}/{sections.essay.length})</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSectionFilter('KARAKTERISTIK_PSIKOLOGIS');
                  const firstIdx = questions.findIndex((q) => q.tipe === 'KARAKTERISTIK_PSIKOLOGIS');
                  if (firstIdx >= 0) setCurrentIndex(firstIdx);
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-center font-bold transition-all cursor-pointer ${
                  currentQ.tipe === 'KARAKTERISTIK_PSIKOLOGIS'
                    ? 'bg-red-50 text-[#96171B] border border-red-200/80 shadow-2xs'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <div className="text-[10px] uppercase font-semibold text-slate-400">Bagian 3</div>
                <div className="tabular-nums">SJT Karakter ({sections.sjtAnswered}/{sections.sjt.length})</div>
              </button>
            </div>

            {/* Main Question Card (Reference 2 Elevated Floating Card) */}
            <div className="card-enterprise rounded-2xl p-6 sm:p-9 shadow-xs border border-slate-200/80">
              
              {/* Question Header */}
              <div className="space-y-4 pb-5 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#96171B] bg-red-50 border border-red-200/80 px-3 py-1 rounded-full font-mono">
                      Soal {currentIndex + 1} / {questions.length}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      ({currentQ.tipe === 'PILIHAN_GANDA' ? 'Pilihan Ganda SOP' : currentQ.tipe === 'ESSAY_HOTS' ? 'Kasus Essay HOTS' : 'Asesmen Karakter SJT'})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setFlaggedQuestions((prev) => ({
                          ...prev,
                          [currentQ.id]: !prev[currentQ.id],
                        }))
                      }
                      className={`text-xs px-3 py-1.5 rounded-full border transition-colors flex items-center gap-1 cursor-pointer ${
                        flaggedQuestions[currentQ.id]
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark size={12} className={flaggedQuestions[currentQ.id] ? 'fill-amber-600' : ''} />
                      <span className="hidden sm:inline">Ragu-ragu</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowQuestionGrid(!showQuestionGrid)}
                      className="text-xs px-3 py-1.5 rounded-full border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      Daftar Soal
                    </button>
                  </div>
                </div>

                {/* Linear Thin Progress Line (Reference 2 style) */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-[11px] font-mono text-slate-400">
                    <span>Progres Pengerjaan</span>
                    <span className="font-bold text-[#96171B]">{progressPercent}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#96171B] transition-all duration-300 rounded-full"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Question Text */}
              <div className="py-6 space-y-3">
                <p className="text-base sm:text-lg font-semibold font-['Outfit'] text-[#0F172A] leading-relaxed">
                  {currentQ.pertanyaan}
                </p>
                {currentQ.skenario_konteks && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                    <span className="font-bold text-slate-900">Skenario Lapangan:</span> {currentQ.skenario_konteks}
                  </div>
                )}
              </div>

              {/* Options for Multiple Choice or SJT (Reference 2 Option Card Style) */}
              {(currentQ.tipe === 'PILIHAN_GANDA' || currentQ.tipe === 'KARAKTERISTIK_PSIKOLOGIS') && currentQ.opsi && (
                <div className="space-y-3">
                  {currentQ.opsi.map((opsi) => {
                    const isSelected = answers[currentQ.id] === opsi.label;
                    return (
                      <button
                        key={opsi.label}
                        type="button"
                        onClick={() => handleSelectOption(currentQ.id, opsi.label)}
                        className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-3.5 cursor-pointer ${
                          isSelected
                            ? 'border-[#96171B] bg-red-50/70 text-[#0F172A] font-medium shadow-xs ring-1 ring-[#96171B]/25'
                            : 'border-slate-200/90 hover:border-slate-300 bg-white hover:bg-slate-50/80 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 flex-1">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold font-mono shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-[#96171B] text-white shadow-2xs'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {opsi.label}
                          </div>
                          <span className="text-sm sm:text-[15px] leading-relaxed">{opsi.teks}</span>
                        </div>

                        {/* Right Radio Indicator circle */}
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                            isSelected ? 'border-[#96171B] bg-white' : 'border-slate-300 bg-transparent'
                          }`}
                        >
                          {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-[#96171B]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Textarea for HOTS Essay */}
              {currentQ.tipe === 'ESSAY_HOTS' && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600">
                    Uraikan langkah analisis & penanganan Anda sesuai SOP Baku:
                  </label>
                  <textarea
                    rows={4}
                    value={answers[currentQ.id] || ''}
                    onChange={(e) => handleEssayChange(currentQ.id, e.target.value)}
                    placeholder="Jelaskan secara terperinci (misal: suhu kompor 175°C, suhu minyak 160°C, timer 12 menit, core temp ≥74°C, gramatur sambal 30g)..."
                    className="w-full p-4 rounded-2xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/15 bg-slate-50/50 hover:bg-white focus:bg-white transition-all leading-relaxed shadow-2xs"
                  />
                </div>
              )}

              {/* Bottom Navigation */}
              <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                >
                  <ChevronLeft size={16} />
                  <span>Sebelumnya</span>
                </button>

                {currentIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                    className="px-7 py-2.5 rounded-xl bg-[#96171B] hover:bg-[#7A1216] active:bg-[#600E12] text-white text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shadow-red-950/15"
                  >
                    <span>Lanjut</span>
                    <ChevronRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowConfirmSubmit(true)}
                    className="px-7 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-950/15"
                  >
                    <CheckCircle2 size={16} />
                    <span>Kumpulkan Ujian</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Question Grid Drawer */}
            {showQuestionGrid && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                  <span className="text-xs font-bold text-[#0F172A]">Navigasi Nomor Soal ({answeredCount}/{questions.length} Dijawab)</span>
                  <button
                    type="button"
                    onClick={() => setShowQuestionGrid(false)}
                    className="text-slate-500 hover:text-[#0F172A] cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                  {questions.map((q, idx) => {
                    const isDone = !!answers[q.id];
                    const isCurrent = idx === currentIndex;
                    const isFlagged = flaggedQuestions[q.id];
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setCurrentIndex(idx);
                          setShowQuestionGrid(false);
                        }}
                        className={`h-9 rounded-xl text-xs font-bold tabular-nums transition-all cursor-pointer ${
                          isCurrent
                            ? 'bg-[#96171B] text-white ring-2 ring-[#96171B]/30'
                            : isFlagged
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : isDone
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ===================================================================
            TAHAP 3: LAYAR RAPOR HASIL & PROFIL PSIKOLOGI INSTAN (DUAL-ENGINE)
            =================================================================== */}
        {stage === 'result' && submittedRecord && profilPsikometrikResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="w-full max-w-2xl mx-auto space-y-5"
          >
            {/* Header Status Card */}
            <div className="card-enterprise rounded-2xl p-7 sm:p-10 text-center space-y-5 shadow-xs border border-slate-200/80">
              <div className="flex justify-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center border-2 shadow-2xs ${
                  submittedRecord.skor_akhir_komposit >= 75
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {submittedRecord.skor_akhir_komposit >= 75 ? <CheckCircle2 size={36} /> : <AlertTriangle size={36} />}
                </div>
              </div>

              <div>
                <h2 className="text-2xl sm:text-3xl font-black font-['Outfit'] text-[#0F172A]">
                  {submittedRecord.skor_akhir_komposit >= 75 ? 'Selamat, Anda Lulus Evaluasi!' : 'Ujian Memerlukan Remedial'}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Hasil instan asesmen kognitif SOP dan profil psikometri kerja HARA Chicken
                </p>
              </div>

              {/* Dual-Scoring Big Metrics */}
              <div className="grid grid-cols-2 gap-3.5 pt-1">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 shadow-2xs">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Mesin 1 — Skor Kognitif SOP</div>
                  <div className="text-3xl sm:text-4xl font-black font-['Outfit'] text-[#0F172A] mt-1.5">
                    {submittedRecord.skor_akhir_komposit}
                    <span className="text-sm font-semibold text-slate-400"> / 100</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 font-mono">
                    PG: {submittedRecord.skor_pilihan_ganda} • Essay: {submittedRecord.skor_essay}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-red-50/60 border border-red-200/80 shadow-2xs">
                  <div className="text-[11px] font-bold text-[#96171B] uppercase tracking-wider">Mesin 2 — Indeks Karakter SJT</div>
                  <div className="text-3xl sm:text-4xl font-black font-['Outfit'] text-[#96171B] mt-1.5">
                    {profilPsikometrikResult.skor_rata_rata}
                    <span className="text-sm font-semibold text-slate-400"> %</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    6 Dimensi Perilaku Kerja
                  </div>
                </div>
              </div>

              {/* Archetype & Station Placement Card */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 text-left space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F172A]">Tipe Karakter Kerja:</span>
                  <span className="font-extrabold text-[#96171B] bg-white px-3 py-1 rounded-full border border-red-200 shadow-2xs">
                    {profilPsikometrikResult.archetype_name}
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">
                  <strong>Rekomendasi Stasiun:</strong> {profilPsikometrikResult.rekomendasi_stasiun}
                </p>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  <strong>Panduan Kepala Outlet:</strong> {profilPsikometrikResult.panduan_bimbingan_sm}
                </p>
              </div>

              {/* 6 Psychometric Dimensions Visual Bars */}
              <div className="text-left pt-2 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Profil 6 Dimensi Karakter Kerja
                </h4>
                <div className="space-y-2.5">
                  {[
                    { label: 'Integritas & Anti-Fraud', val: profilPsikometrikResult.integritas },
                    { label: 'Ketahanan Stres Rush Hour', val: profilPsikometrikResult.ketahanan_stres },
                    { label: 'Disiplin SOP & Higienitas', val: profilPsikometrikResult.disiplin_sop },
                    { label: 'Kolaborasi Tim Lintas Stasiun', val: profilPsikometrikResult.kerjasama_tim },
                    { label: 'Fokus Pelanggan 5S / L.A.S.T', val: profilPsikometrikResult.fokus_pelanggan },
                    { label: 'Inisiatif Kepemimpinan & Solo Shift', val: profilPsikometrikResult.inisiatif_kepemimpinan },
                  ].map((dim) => (
                    <div key={dim.label}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600 font-medium">{dim.label}</span>
                        <span className="font-bold text-[#0F172A] font-mono">{dim.val}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#96171B] to-rose-400 rounded-full"
                          style={{ width: `${dim.val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Remedial Study Mode (If score < 75) */}
              {submittedRecord.skor_akhir_komposit < 75 && (
                <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 text-left space-y-3">
                  <div className="flex items-center gap-2 text-amber-950 font-bold text-sm">
                    <Clock size={18} className="text-amber-700" />
                    <span>Mode Belajar Mandiri Sebelum Remedial</span>
                  </div>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    Sistem memberlakukan jeda waktu belajar selama 30 menit. Silakan pelajari ringkasan materi SOP berikut atau buka Flashcard Drill:
                  </p>
                  
                  {/* Standard SOP Quick Summary */}
                  <div className="p-3.5 bg-white rounded-2xl border border-amber-200 space-y-1.5 text-xs text-slate-800">
                    <div className="font-bold text-[#96171B]">Catatan Kunci Standar Mutu HARA:</div>
                    <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-600">
                      <li><strong>Suhu Deep Fryer:</strong> Setelan kompor 175°C, titik masuk ayam stabil pada 160°C.</li>
                      <li><strong>Waktu Menggoreng:</strong> Tepat 12 menit (goyang keranjang per 3 menit), core temp &gt;= 74°C.</li>
                      <li><strong>Holding Time Warmer:</strong> Maksimal 120 menit (suhu 60°C–70°C).</li>
                      <li><strong>Gramatur Sambal Bawang:</strong> 30 gram diuleg cobek batu asli disiram minyak panas 160°C.</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setFlashcardIndex(0);
                      setIsCardFlipped(false);
                      setStage('flashcard');
                    }}
                    className="w-full py-3 rounded-xl bg-[#96171B] hover:bg-[#7A1215] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-md shadow-red-950/15 cursor-pointer"
                  >
                    <Sparkles size={14} className="text-amber-400" />
                    Buka Smart SOP Flashcard Drill (Latihan Remedial)
                  </button>

                  <div className="flex items-center justify-between text-xs font-mono text-amber-950 pt-1">
                    <span className="tabular-nums">Countdown Jeda: {formatTimer(cooldownRemaining)}</span>
                    <button
                      type="button"
                      onClick={handleUnlockCooldownTrainer}
                      className="text-[11px] text-amber-800 underline hover:font-bold cursor-pointer"
                    >
                      Buka Kunci (Trainer Override)
                    </button>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-3 space-y-2.5">
                <button
                  type="button"
                  onClick={handleCopyReceipt}
                  className="w-full py-3.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-950/15"
                >
                  <Copy size={15} />
                  <span>{copiedReceipt ? 'Tersalin!' : 'Salin Bukti Hasil ke WhatsApp'}</span>
                </button>

                {onBackToHome && (
                  <button
                    type="button"
                    onClick={onBackToHome}
                    className="w-full py-3 px-6 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors cursor-pointer shadow-2xs"
                  >
                    Kembali ke Beranda
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

      </main>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirmSubmit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-6 text-center space-y-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#96171B] flex items-center justify-center mx-auto border border-red-100">
                <CheckSquare size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">Kumpulkan Lembar Ujian?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Anda telah menjawab <span className="font-bold text-[#0F172A] tabular-nums">{answeredCount}</span> dari{' '}
                  <span className="font-bold text-[#0F172A] tabular-nums">{questions.length}</span> butir soal.
                </p>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmSubmit(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Periksa Lagi
                </button>
                <button
                  type="button"
                  onClick={handleFinishExam}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Ya, Kumpulkan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="relative z-10 text-center py-4 text-xs text-slate-400">
        © 2026 HARA CHICKEN INDONESIA • Standar Operasional & Evaluasi Terpadu
      </footer>
    </div>
  );
};
