import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, Play, Pause, RotateCcw, CheckCircle2, AlertTriangle,
  Scale, Thermometer, Search, Layers, Info,
} from 'lucide-react';
import { db } from '../lib/storage';
import { Kru, PenilaianPraktik, Division } from '../types';
import { HaraSelect } from './ui/HaraSelect';
import {
  EVALUATION_STANDARDS,
  classifyCanonicalGrade,
  formatCanonicalGradeLabel,
} from '../lib/evaluationStandards';
import {
  AnimatedTabPanel,
  AnimatedProgressBar,
  AnimatedScoreValue,
  SegmentedControl,
  StatusText,
  SectionTitle,
  HARA_TRANSITION,
} from './ui/MotionPrimitives';

interface PenilaianPraktikViewProps {
  selectedOutletCode: string;
}

interface OperationalSOPStandard {
  divisi: Division;
  judul: string;
  targetSosDetik: number;
  toleransiSosLabel: string;
  isTempRequired: boolean;
  targetTemp?: number;
  isGramRequired: boolean;
  targetGrams?: number;
  keterangan: string;
  rubrikLangkah: {
    no: number;
    judul: string;
    deskripsi: string;
    kunciKepatuhan: string;
  }[];
}

const OPERATIONAL_SOP_STANDARDS: Record<Division, OperationalSOPStandard> = {
  Kasir: {
    divisi: 'Kasir',
    judul: 'SOP Kasir POS ESB Lite & Speed of Service (SOS)',
    targetSosDetik: 90,
    toleransiSosLabel: 'Greeting < 5 dtk · Transaksi 60–90 dtk',
    isTempRequired: false,
    isGramRequired: false,
    keterangan: 'Greeting ramah 5S (< 5 dtk), input POS ESB tepat, upselling promo, pembayaran non-tunai/tunai, penanganan komplain LAST.',
    rubrikLangkah: [
      {
        no: 1,
        judul: 'Greeting 5S HARA & Response Time',
        deskripsi: 'Menyapa tamu dengan senyum, salam, sapa dalam waktu kurang dari 5 detik saat tamu tiba di depan meja kasir.',
        kunciKepatuhan: 'Response time < 5 detik, eye contact hangat, seragam & celemek rapi.',
      },
      {
        no: 2,
        judul: 'Kecepatan & Akurasi Input POS ESB',
        deskripsi: 'Memasukkan item pesanan, varian sambal, dan take-away/dine-in tanpa salah input menu.',
        kunciKepatuhan: 'Durasi transaksi 60–90 detik, konfirmasi ulang item pesanan ke tamu.',
      },
      {
        no: 3,
        judul: 'Inisiatif Upselling & Penawaran Menu',
        deskripsi: 'Menawarkan produk pendamping (Es Teh Jumbo, Ekstra Kulit, Sup Sayur) secara persuasif dan natural.',
        kunciKepatuhan: 'Menyebutkan minimal 1 item add-on resmi promo outlet.',
      },
      {
        no: 4,
        judul: 'Penyelesaian Transaksi & Struk Belanja',
        deskripsi: 'Menerima pembayaran tunai/QRIS, menyerahkan struk dan nomor antrean dengan sopan.',
        kunciKepatuhan: 'Uang kembalian tepat, struk tercetak jelas, ucapan terima kasih HARA.',
      },
    ],
  },
  Geprek: {
    divisi: 'Geprek',
    judul: 'SOP Perakitan Ayam Geprek & Packing SOS',
    targetSosDetik: 90,
    toleransiSosLabel: 'Target Assembly 60–90 dtk per porsi',
    isTempRequired: false,
    isGramRequired: true,
    targetGrams: 30,
    keterangan: 'Ulek sambal cobek batu (dilarang blender), timbang sambal 30g Zero/Tare, geprek ayam 2 ketukan, 2 slice timun 45°, packing rapi.',
    rubrikLangkah: [
      {
        no: 1,
        judul: 'Teknik Ulek Sambal Otentik di Cobek',
        deskripsi: 'Mengulek cabai rawit merah segar dan bawang putih di cobek batu secara kasar berkarakter (Kill-Switch: DILARANG diblender!).',
        kunciKepatuhan: 'Tekstur sambal kasar berbulir, minyak panas tersiram merata.',
      },
      {
        no: 2,
        judul: 'Akurasi Gramatur Sambal 30 Gram',
        deskripsi: 'Menimbang sambal menggunakan timbangan digital Zero/Tare sebelum dilumurkan ke ayam.',
        kunciKepatuhan: 'Toleransi 28–32 gram per porsi, tidak menggunakan takaran kira-kira.',
      },
      {
        no: 3,
        judul: 'Teknik Geprek & Topping Resmi',
        deskripsi: 'Menggeprek ayam krispi 2–3 ketukan hingga pipih tanpa hancur berantakan. Topping keju diparut langsung di atas piring/box (dilarang di cobek).',
        kunciKepatuhan: 'Bentuk ayam tetap utuh estetis, saus mentai di-torch harum (angkat pakai 2 solet).',
      },
      {
        no: 4,
        judul: 'Plating Dine-In & Packing Take-Away',
        deskripsi: 'Menata nasi pulen, ayam geprek sambal, dan wajib 2 slice timun segar potong miring 45 derajat.',
        kunciKepatuhan: 'Piring melamin bebas cipratan minyak, box take-away beralas plastik/kertas nasi rapi.',
      },
    ],
  },
  Kitchen: {
    divisi: 'Kitchen',
    judul: 'SOP Penggorengan Deep Fryer & Holding Display',
    targetSosDetik: 720,
    toleransiSosLabel: 'Waktu Goreng 12 Mnt · Minyak 160°C · Kompor 175°C',
    isTempRequired: true,
    targetTemp: EVALUATION_STANDARDS.deepFryerStandard.oilEntryTempC,
    isGramRequired: false,
    keterangan: 'Suhu minyak fryer 160°C (setelan kompor 175°C), penepungan 2x cubit berputar, goreng 12 mnt goyang tiap 3 mnt, core ≥ 74°C, warmer maks 120 mnt.',
    rubrikLangkah: [
      {
        no: 1,
        judul: 'Kalibrasi Suhu Minyak Deep Fryer',
        deskripsi: 'Memastikan minyak fryer stabil pada 160°C (setelan kompor 175°C) menggunakan termometer probe sebelum ayam masuk.',
        kunciKepatuhan: 'Suhu minyak terukur 155–165°C, minyak disaring bebas remah gosong.',
      },
      {
        no: 2,
        judul: 'Teknik Penepungan 2x Celup Berputar',
        deskripsi: 'Mengaduk ayam dalam tepung breader HARA 2 kali celupan dengan teknik angkat-putar tanpa ditekan bantat.',
        kunciKepatuhan: 'Tepung keriting mekar merata, ketuk keranjang sebelum masuk minyak.',
      },
      {
        no: 3,
        judul: 'Siklus Goreng 12 Menit & Goyang Tiap 3 Menit',
        deskripsi: 'Menggoreng ayam selama 12 menit tepat, menggoyang keranjang fryer tiap 3 menit agar ayam tidak menempel.',
        kunciKepatuhan: 'Warna golden brown merata, buih minyak mereda saat matang.',
      },
      {
        no: 4,
        judul: 'Pemeriksaan Core Temperature & Holding Warmer',
        deskripsi: 'Menancapkan probe termometer ke bagian daging terdalam dekat tulang. Suhu internal wajib ≥ 74°C tanpa darah.',
        kunciKepatuhan: 'Core ≥ 74°C, holding display warmer maks 120 menit berstiker timer.',
      },
    ],
  },
  Helper: {
    divisi: 'Helper',
    judul: 'SOP Sanitasi 4 Warna Lap & Clean-up Meja SOS',
    targetSosDetik: 120,
    toleransiSosLabel: 'Clean-up Meja Tamu < 2 Menit (120 dtk)',
    isTempRequired: false,
    isGramRequired: false,
    keterangan: 'Response time meja checkout < 2 mnt, disiplin 4 warna lap (Kanebo, Orange, Basah, Kering), K3 & pembuangan sampah terpilah.',
    rubrikLangkah: [
      {
        no: 1,
        judul: 'Response Time Clean-up Meja < 2 Menit',
        deskripsi: 'Membersihkan meja dan mengangkat sisa makanan segera setelah tamu meninggalkan area makan outlet.',
        kunciKepatuhan: 'Kecepatan response < 2 menit, tidak membiarkan meja kotor menumpuk saat rush hour.',
      },
      {
        no: 2,
        judul: 'Kepatuhan Zonasi 4 Warna Lap HARA',
        deskripsi: 'Menggunakan lap sesuai peruntukan: Kanebo (kaca/dispenser), Orange (meja makan), Basah desinfektan, Kering (final polish).',
        kunciKepatuhan: 'Dilarang mencampur lap meja dengan lap lantai/kaca. Lap dicuci berkala.',
      },
      {
        no: 3,
        judul: 'Sanitasi Kursi, Meja & Penataan Ulang',
        deskripsi: 'Menyemprotkan cairan food-grade sanitizer, mengelap kering, merapikan posisi kursi dan wadah bumbu.',
        kunciKepatuhan: 'Permukaan meja kering tidak lengket, kursi sejajar rapi.',
      },
      {
        no: 4,
        judul: 'Pengelolaan Sampah Terpilah & Lantai Bersih',
        deskripsi: 'Membuang sisa makanan ke tempat sampah organik, sisa plastik/kertas ke anorganik, memastikan lantai kering bebas licin.',
        kunciKepatuhan: 'Tempat sampah tertutup tidak overload, lantai bersih bebas risiko K3 terpeleset.',
      },
    ],
  },
};

const DIVISION_OPTIONS: ReadonlyArray<{ value: Division; label: string }> = [
  { value: 'Kasir', label: 'Kasir' },
  { value: 'Geprek', label: 'Geprek' },
  { value: 'Kitchen', label: 'Kitchen' },
  { value: 'Helper', label: 'Helper' },
];

const SCORE_LEVELS = [
  { value: 1, label: 'Kurang', activeClass: 'bg-rose-600 text-white border-rose-600' },
  { value: 2, label: 'Standar', activeClass: 'bg-amber-600 text-white border-amber-600' },
  { value: 3, label: 'Mahir', activeClass: 'bg-emerald-600 text-white border-emerald-600' },
] as const;

const TC_STANDARD = EVALUATION_STANDARDS.onboardingPracticeTC;

export const PenilaianPraktikView: React.FC<PenilaianPraktikViewProps> = ({ selectedOutletCode }) => {
  const [kruList, setKruList] = useState<Kru[]>(() => {
    try {
      return db.getTable<Kru>('kru').filter((k) => k && k.status_aktif === 'Aktif' && !k.nama_kru.toLowerCase().includes('ridha'));
    } catch {
      return [];
    }
  });

  const [history, setHistory] = useState<PenilaianPraktik[]>(() => {
    try {
      return db.getTable<PenilaianPraktik>('penilaian_praktik').filter(Boolean);
    } catch {
      return [];
    }
  });

  const [selectedDivisi, setSelectedDivisi] = useState<Division>('Kasir');
  const [selectedKruId, setSelectedKruId] = useState<string>('');
  const [searchKruQuery, setSearchKruQuery] = useState<string>('');
  const [historySearch, setHistorySearch] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const currentStandard = OPERATIONAL_SOP_STANDARDS[selectedDivisi] || OPERATIONAL_SOP_STANDARDS.Kasir;

  useEffect(() => {
    const syncData = () => {
      try {
        const all = db.getTable<Kru>('kru').filter((k) => k && k.status_aktif === 'Aktif' && !k.nama_kru.toLowerCase().includes('ridha'));
        setKruList(all);
        setHistory(db.getTable<PenilaianPraktik>('penilaian_praktik').filter(Boolean));
      } catch {
        setKruList([]);
      }
    };
    syncData();
    const unsub = db.subscribe('*', syncData);
    return () => unsub();
  }, []);

  const filteredKruList = useMemo(() => {
    const query = searchKruQuery.trim().toLowerCase();
    const list = kruList.filter((k) => {
      const isTC = k.jabatan?.includes('Onboarding') || k.catatan?.includes('Peserta');
      const matchOutlet = selectedOutletCode === 'ALL' || k.kode_outlet === selectedOutletCode || isTC;
      const matchDivisi = k.divisi === selectedDivisi;
      const matchSearch = query ? k.nama_kru.toLowerCase().includes(query) : true;
      return matchOutlet && matchDivisi && matchSearch;
    });

    if (list.length > 0) return list;

    return kruList.filter((k) => {
      const isTC = k.jabatan?.includes('Onboarding') || k.catatan?.includes('Peserta');
      const matchOutlet = selectedOutletCode === 'ALL' || k.kode_outlet === selectedOutletCode || isTC;
      const matchSearch = query ? k.nama_kru.toLowerCase().includes(query) : true;
      return matchOutlet && matchSearch;
    });
  }, [kruList, selectedOutletCode, selectedDivisi, searchKruQuery]);

  useEffect(() => {
    if (filteredKruList.length > 0) {
      if (!filteredKruList.some((k) => k.id === selectedKruId)) {
        setSelectedKruId(filteredKruList[0].id);
      }
    } else {
      setSelectedKruId('');
    }
  }, [filteredKruList, selectedKruId]);

  const activeKru = useMemo(() => {
    return kruList.find((k) => k.id === selectedKruId) || null;
  }, [kruList, selectedKruId]);

  // Stopwatch SOS State
  const [seconds, setSeconds] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  const handleResetTimer = () => {
    setIsRunning(false);
    setSeconds(0);
  };

  // Rubrik Langkah Scores (1..3 per langkah)
  const [stepScores, setStepScores] = useState<Record<number, number>>({
    0: 3,
    1: 3,
    2: 3,
    3: 3,
  });

  // Knowledge SOP (20% — transparan & bisa disesuaikan trainer)
  const [knowledgeScore, setKnowledgeScore] = useState<number>(90);

  // Technical Measurements
  const [measuredTemp, setMeasuredTemp] = useState<number>(EVALUATION_STANDARDS.deepFryerStandard.oilEntryTempC);
  const [measuredGrams, setMeasuredGrams] = useState<number>(30);
  const [catatanTrainer, setCatatanTrainer] = useState<string>('');

  // Kalkulasi kanonik selaras EVALUATION_STANDARDS.onboardingPracticeTC (50 / 30 / 20)
  const scoreBreakdown = useMemo(() => {
    const scoreValues: number[] = currentStandard.rubrikLangkah.map((_, idx) => stepScores[idx] ?? 3);
    const totalEarned = scoreValues.reduce((sum, v) => sum + v, 0);
    const maxEarned = (currentStandard.rubrikLangkah.length || 4) * 3;
    const skorProsedur = maxEarned > 0 ? Math.round((totalEarned / maxEarned) * 100) : 100;

    const stdDetik = currentStandard.targetSosDetik;
    let skorWaktu = 100;
    if (seconds > stdDetik && stdDetik > 0) {
      const overPct = ((seconds - stdDetik) / stdDetik) * 100;
      skorWaktu = Math.max(0, Math.round(100 - overPct * 2));
    }

    const skorKnowledge = Math.max(0, Math.min(100, Math.round(knowledgeScore)));

    const wP = TC_STANDARD.weights.prosedurSop / 100;
    const wW = TC_STANDARD.weights.waktuStopwatchSos / 100;
    const wK = TC_STANDARD.weights.knowledgeSop / 100;
    const finalScore = Math.min(100, Math.max(0, Math.round(skorProsedur * wP + skorWaktu * wW + skorKnowledge * wK)));

    return {
      skorProsedur,
      skorWaktu,
      skorKnowledge,
      finalScore,
    };
  }, [stepScores, seconds, currentStandard, knowledgeScore]);

  const canonicalGrade = classifyCanonicalGrade(scoreBreakdown.finalScore);
  const gradeTone: 'emerald' | 'sky' | 'rose' =
    canonicalGrade === 'Mahir' ? 'emerald' : canonicalGrade === 'Lulus' ? 'sky' : 'rose';
  const gradeProgressTone: 'emerald' | 'brand' | 'rose' =
    canonicalGrade === 'Mahir' ? 'emerald' : canonicalGrade === 'Lulus' ? 'brand' : 'rose';

  const sosRatioPct = useMemo(() => {
    if (currentStandard.targetSosDetik <= 0) return 0;
    return Math.min(100, (seconds / currentStandard.targetSosDetik) * 100);
  }, [seconds, currentStandard.targetSosDetik]);

  const sosStatus = useMemo((): { tone: 'slate' | 'emerald' | 'amber' | 'rose'; label: string; barTone: 'slate' | 'emerald' | 'amber' | 'rose' } => {
    if (seconds === 0) return { tone: 'slate', label: 'Timer siap', barTone: 'slate' };
    if (seconds <= currentStandard.targetSosDetik) return { tone: 'emerald', label: 'Sesuai target SOS', barTone: 'emerald' };
    if (seconds <= currentStandard.targetSosDetik * 1.3) return { tone: 'amber', label: 'Toleransi waktu', barTone: 'amber' };
    return { tone: 'rose', label: 'Melewati target', barTone: 'rose' };
  }, [seconds, currentStandard.targetSosDetik]);

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return history.filter((item) => {
      if (!q) return true;
      return (
        (item.nama_kru || '').toLowerCase().includes(q) ||
        (item.kode_outlet || '').toLowerCase().includes(q) ||
        (item.sop_terkait || '').toLowerCase().includes(q)
      );
    });
  }, [history, historySearch]);

  const handleSaveEvaluation = () => {
    if (!activeKru) {
      setValidationError('Pilih personil kru yang dinilai terlebih dahulu.');
      return;
    }
    setValidationError(null);

    const newRecord: Partial<PenilaianPraktik> = {
      tanggal: new Date().toISOString(),
      nama_kru: activeKru.nama_kru,
      kru_id: activeKru.id,
      kode_outlet: activeKru.kode_outlet,
      sop_terkait: currentStandard.judul,
      detail_skor_langkah: currentStandard.rubrikLangkah.map((_, idx) => stepScores[idx] ?? 3),
      waktu_detik: seconds > 0 ? seconds : currentStandard.targetSosDetik,
      target_detik: currentStandard.targetSosDetik,
      suhu_minyak: currentStandard.isTempRequired ? measuredTemp : undefined,
      gramatur: currentStandard.isGramRequired ? measuredGrams : undefined,
      skor_akhir: scoreBreakdown.finalScore,
      catatan:
        catatanTrainer.trim() ||
        `Uji Praktik SOS ${selectedDivisi}: ${scoreBreakdown.finalScore}/100 (${canonicalGrade}). Prosedur ${scoreBreakdown.skorProsedur} · Waktu ${scoreBreakdown.skorWaktu} · Knowledge ${scoreBreakdown.skorKnowledge}.`,
    };

    const saved = db.insertRow<PenilaianPraktik>('penilaian_praktik', newRecord);
    setHistory((prev) => [saved, ...prev]);

    if (scoreBreakdown.finalScore < TC_STANDARD.kkm) {
      db.triggerAutoRemedialAndTNA({
        nama_kru: activeKru.nama_kru,
        kru_id: activeKru.id,
        kode_outlet: activeKru.kode_outlet,
        divisi: selectedDivisi,
        skor: scoreBreakdown.finalScore,
        sumberTemuan: `Uji Praktik SOS Stasiun ${selectedDivisi}`,
        catatan: `Skor praktik (${scoreBreakdown.finalScore}/100) di bawah KKM ${TC_STANDARD.kkm}. Waktu: ${seconds} dtk. Perlu coaching dan uji ulang.`,
      });
    }

    setSaveFeedback(
      `Evaluasi "${activeKru.nama_kru}" tersimpan (${scoreBreakdown.finalScore}/100 · ${canonicalGrade}).`
    );
    setTimeout(() => setSaveFeedback(null), 4000);

    setIsRunning(false);
    setSeconds(0);
    setCatatanTrainer('');
  };

  return (
    <div className="space-y-5">
      {/* Feedback Banners */}
      <AnimatePresence>
        {validationError && (
          <motion.div
            key="val-err"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={HARA_TRANSITION}
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle size={15} className="text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationError(null)}
              className="text-rose-700 hover:text-rose-950 font-semibold whitespace-nowrap cursor-pointer"
            >
              Tutup
            </button>
          </motion.div>
        )}
        {saveFeedback && (
          <motion.div
            key="save-ok"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={HARA_TRANSITION}
            className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
              <span>{saveFeedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveFeedback(null)}
              className="text-emerald-700 hover:text-emerald-950 font-semibold whitespace-nowrap cursor-pointer"
            >
              Tutup
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Selection Bar: Division Switcher + Crew Selection */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <SectionTitle
          kicker={`Evaluasi Praktik Lapangan · KKM ${TC_STANDARD.kkm}`}
          title="Observasi Stasiun & Stopwatch Speed of Service"
          description={TC_STANDARD.formulaLabel}
          right={
            <SegmentedControl
              options={DIVISION_OPTIONS}
              value={selectedDivisi}
              onChange={(div) => {
                setSelectedDivisi(div);
                handleResetTimer();
              }}
              layoutId="penilaian-praktik-division"
              size="sm"
              className="overflow-x-auto max-w-full"
            />
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-7">
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Kru yang dinilai ({selectedDivisi})
            </label>
            {filteredKruList.length > 0 ? (
              <HaraSelect
                value={selectedKruId}
                onChange={(val) => setSelectedKruId(val)}
                options={filteredKruList.map((kru) => ({
                  value: kru.id,
                  label: `${kru.nama_kru} · ${kru.kode_outlet} · ${kru.level_kompetensi || 'Trainee'}`,
                }))}
                searchable
                searchPlaceholder="Cari kru di daftar..."
                size="sm"
              />
            ) : (
              <div className="min-h-[40px] px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center">
                Tidak ada kru aktif divisi {selectedDivisi} pada outlet ini.
              </div>
            )}
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Saring cepat nama personil
            </label>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Ketik nama personil..."
                value={searchKruQuery}
                onChange={(e) => setSearchKruQuery(e.target.value)}
                className="w-full min-h-[40px] bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-sm sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/10 transition-colors"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Workspace (8 cols form / 4 cols sticky live summary) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8">
          <AnimatedTabPanel panelKey={selectedDivisi} className="space-y-5">
            {/* Stopwatch SOS Card */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold font-['Outfit'] text-slate-900">
                    {currentStandard.judul}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">{currentStandard.toleransiSosLabel}</p>
                </div>
                <StatusText tone={sosStatus.tone}>{sosStatus.label}</StatusText>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-[#96171B] flex items-center justify-center shrink-0">
                      <Clock size={22} />
                    </div>
                    <div>
                      <div className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-slate-900 tracking-tight leading-none">
                        {formatTime(seconds)}
                      </div>
                      <div className="text-xs text-slate-500 font-medium mt-1 font-mono tabular-nums">
                        Target {formatTime(currentStandard.targetSosDetik)} ({currentStandard.targetSosDetik} dtk)
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRunning(!isRunning)}
                      className={`min-h-[42px] px-4 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer flex-1 sm:flex-initial ${
                        isRunning
                          ? 'bg-amber-600 hover:bg-amber-700 text-white'
                          : 'bg-[#96171B] hover:bg-[#7A1215] text-white'
                      }`}
                    >
                      {isRunning ? <Pause size={15} /> : <Play size={15} />}
                      <span>{isRunning ? 'Jeda' : seconds > 0 ? 'Lanjutkan' : 'Mulai'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetTimer}
                      className="min-h-[42px] px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                      title="Reset Stopwatch"
                    >
                      <RotateCcw size={14} />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>

                <AnimatedProgressBar
                  value={sosRatioPct}
                  tone={sosStatus.barTone}
                  heightClass="h-2"
                  label="Progres durasi Speed of Service"
                />
              </div>

              {/* Technical Measurements (Temp / Grams) */}
              {(currentStandard.isTempRequired || currentStandard.isGramRequired) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {currentStandard.isTempRequired && (
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                        <span className="flex items-center gap-1.5 text-slate-700">
                          <Thermometer size={15} className="text-amber-600" />
                          Suhu minyak deep fryer
                        </span>
                        <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                          {measuredTemp}°C
                        </span>
                      </div>
                      <input
                        type="range"
                        min={140}
                        max={180}
                        value={measuredTemp}
                        onChange={(e) => setMeasuredTemp(Number(e.target.value))}
                        className="w-full accent-[#96171B] cursor-pointer"
                      />
                      <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                        <span>155°C</span>
                        <span className="font-semibold text-slate-700">Target 160°C</span>
                        <span>165°C</span>
                      </div>
                    </div>
                  )}

                  {currentStandard.isGramRequired && (
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                        <span className="flex items-center gap-1.5 text-slate-700">
                          <Scale size={15} className="text-[#96171B]" />
                          Gramatur sambal (Zero/Tare)
                        </span>
                        <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                          {measuredGrams} g
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={45}
                        value={measuredGrams}
                        onChange={(e) => setMeasuredGrams(Number(e.target.value))}
                        className="w-full accent-[#96171B] cursor-pointer"
                      />
                      <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                        <span>25 g</span>
                        <span className="font-semibold text-slate-700">Standar 30 g</span>
                        <span>35 g</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Rubric Checklist Card */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <h4 className="text-sm font-bold font-['Outfit'] text-slate-900">
                    Rubrik Langkah SOP {selectedDivisi}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pilih nilai tiap langkah · bobot {TC_STANDARD.weights.prosedurSop}% dari skor akhir
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-500 font-mono tabular-nums">
                  {scoreBreakdown.skorProsedur}/100
                </span>
              </div>

              <div className="divide-y divide-slate-200">
                {currentStandard.rubrikLangkah.map((langkah, idx) => {
                  const currentScore = stepScores[idx] ?? 3;
                  return (
                    <div key={langkah.no} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                            {langkah.no}
                          </span>
                          <div className="min-w-0 space-y-1">
                            <h5 className="font-semibold text-sm text-slate-900 leading-snug">
                              {langkah.judul}
                            </h5>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {langkah.deskripsi}
                            </p>
                            <p className="text-[11px] text-slate-500 flex items-start gap-1.5 pt-0.5">
                              <Info size={12} className="text-slate-400 shrink-0 mt-0.5" />
                              <span><strong className="text-slate-700 font-semibold">Kunci kepatuhan:</strong> {langkah.kunciKepatuhan}</span>
                            </p>
                          </div>
                        </div>

                        {/* Accessible >=40px segmented rating control */}
                        <div
                          className="grid grid-cols-3 gap-1 shrink-0 w-full md:w-auto bg-slate-100 p-1 rounded-xl border border-slate-200/80"
                          role="radiogroup"
                          aria-label={`Skor langkah ${langkah.no}`}
                        >
                          {SCORE_LEVELS.map((lvl) => {
                            const selected = currentScore === lvl.value;
                            return (
                              <button
                                key={lvl.value}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                onClick={() => setStepScores((prev) => ({ ...prev, [idx]: lvl.value }))}
                                className={`min-h-[40px] px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                                  selected
                                    ? lvl.activeClass
                                    : 'bg-transparent border-transparent text-slate-600 hover:bg-white hover:text-slate-900'
                                }`}
                              >
                                {lvl.value} · {lvl.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Knowledge SOP Quick Input (20% transparent weight) */}
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="knowledge-slider" className="font-semibold text-slate-800">
                    Pemahaman lisan / Knowledge SOP ({TC_STANDARD.weights.knowledgeSop}%)
                  </label>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {knowledgeScore} / 100
                  </span>
                </div>
                <input
                  id="knowledge-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={knowledgeScore}
                  onChange={(e) => setKnowledgeScore(Number(e.target.value))}
                  className="w-full accent-[#96171B] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                  <span>0</span>
                  <span>KKM {TC_STANDARD.kkm}</span>
                  <span>100</span>
                </div>
              </div>

              {/* Trainer Observation Notes */}
              <div className="pt-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Catatan observasi & tindak lanjut trainer
                </label>
                <textarea
                  rows={2}
                  value={catatanTrainer}
                  onChange={(e) => setCatatanTrainer(e.target.value)}
                  placeholder="Tulis kelebihan atau perbaikan teknik kerja kru..."
                  className="w-full p-3 rounded-lg border border-slate-200 text-sm sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#96171B] focus:ring-2 focus:ring-[#96171B]/10 transition-colors"
                />
              </div>
            </div>
          </AnimatedTabPanel>
        </div>

        {/* Sticky Right Summary Column */}
        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
            <div className="text-center space-y-2 pb-4 border-b border-slate-200">
              <div className="text-xs font-medium text-slate-500">
                Skor praktik terhitung
              </div>
              <div className="text-5xl font-bold font-mono tabular-nums text-slate-900 tracking-tight leading-none">
                <AnimatedScoreValue value={scoreBreakdown.finalScore} />
              </div>
              <div className="pt-1 flex justify-center">
                <StatusText tone={gradeTone}>
                  {formatCanonicalGradeLabel(scoreBreakdown.finalScore)}
                </StatusText>
              </div>
              <AnimatedProgressBar
                value={scoreBreakdown.finalScore}
                tone={gradeProgressTone}
                heightClass="h-2"
                label="Skor akhir praktik"
                className="mt-2"
              />
            </div>

            {/* Weight Breakdown */}
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Prosedur SOP ({TC_STANDARD.weights.prosedurSop}%)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{scoreBreakdown.skorProsedur}</span>
                </div>
                <AnimatedProgressBar value={scoreBreakdown.skorProsedur} tone="slate" heightClass="h-1.5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Waktu stopwatch SOS ({TC_STANDARD.weights.waktuStopwatchSos}%)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{scoreBreakdown.skorWaktu}</span>
                </div>
                <AnimatedProgressBar value={scoreBreakdown.skorWaktu} tone={sosStatus.barTone} heightClass="h-1.5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Knowledge SOP ({TC_STANDARD.weights.knowledgeSop}%)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{scoreBreakdown.skorKnowledge}</span>
                </div>
                <AnimatedProgressBar value={scoreBreakdown.skorKnowledge} tone="slate" heightClass="h-1.5" />
              </div>
            </div>

            {/* Live Parameters */}
            <div className="space-y-2 pt-3 border-t border-slate-200 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Durasi SOS</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatTime(seconds)} / {formatTime(currentStandard.targetSosDetik)}
                </span>
              </div>
              {currentStandard.isTempRequired && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Suhu minyak</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{measuredTemp}°C</span>
                </div>
              )}
              {currentStandard.isGramRequired && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Gramatur sambal</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{measuredGrams} g</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Standar kelulusan</span>
                <span className="font-mono tabular-nums font-semibold text-slate-700">
                  KKM {TC_STANDARD.kkm} · Mahir ≥ {TC_STANDARD.mahirThreshold}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveEvaluation}
              disabled={!activeKru}
              className="w-full min-h-[44px] px-4 rounded-lg bg-[#96171B] hover:bg-[#7A1215] disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 size={16} />
              <span className="truncate">
                Simpan {activeKru ? activeKru.nama_kru : 'Evaluasi'}
              </span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Layers size={14} className="text-[#96171B]" />
              <span>Keterkaitan otomatis</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Skor di bawah <strong className="font-semibold text-slate-800">KKM {TC_STANDARD.kkm}</strong> otomatis masuk antrean remedial & TNA untuk coaching lanjutan oleh kepala outlet atau trainer.
            </p>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold font-['Outfit'] text-slate-900">
              Riwayat evaluasi praktik cabang
            </h4>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {filteredHistory.length} catatan tersimpan
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Cari kru, outlet, atau SOP..."
              className="w-full min-h-[38px] bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#96171B] transition-colors"
            />
          </div>
        </div>

        {filteredHistory.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Nama kru</th>
                  <th className="py-3 px-4">Outlet</th>
                  <th className="py-3 px-4">SOP terkait</th>
                  <th className="py-3 px-4">Durasi SOS</th>
                  <th className="py-3 px-4">Pengukuran</th>
                  <th className="py-3 px-4 text-right">Skor</th>
                  <th className="py-3 px-4">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.slice(0, 20).map((item, idx) => {
                  const rowGrade = classifyCanonicalGrade(item.skor_akhir);
                  const rowTone: 'emerald' | 'sky' | 'rose' =
                    rowGrade === 'Mahir' ? 'emerald' : rowGrade === 'Lulus' ? 'sky' : 'rose';
                  return (
                    <tr key={item.id || idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {item.tanggal
                          ? new Date(item.tanggal).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
                          : '—'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {item.nama_kru}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {item.kode_outlet}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={item.sop_terkait}>
                        {item.sop_terkait}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {item.waktu_detik} dtk
                        {item.target_detik ? (
                          <span className="text-slate-400"> / {item.target_detik}s</span>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {item.suhu_minyak ? `${item.suhu_minyak}°C ` : ''}
                        {item.gramatur ? `${item.gramatur}g` : ''}
                        {!item.suhu_minyak && !item.gramatur ? '—' : ''}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {item.skor_akhir}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusText tone={rowTone}>{rowGrade}</StatusText>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-medium text-slate-600">Belum ada catatan yang cocok</p>
            <p className="text-xs text-slate-400">
              {historySearch
                ? 'Ubah kata kunci pencarian untuk melihat riwayat lain.'
                : 'Simpan hasil observasi di atas untuk mulai mencatat riwayat praktik cabang.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
