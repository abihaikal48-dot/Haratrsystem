import { OnboardingProductItem } from '../data/haraOnboardingProducts';
import { PenilaianPraktikOnboardingProduk } from '../types';
import { resolveRealOutletName } from './googleSheetSync';

/**
 * Standar Baku Bobot Penilaian Praktik Produk Onboarding HARA:
 * - Prosedur Keterampilan Kerja (SOP): 50%
 * - Waktu Akumulasi (SOS): 30%
 * - Knowledge SOP (Terikat Langkah Prosedur & Titik Kritis): 20%
 */
export const WEIGHT_PROSEDUR = 0.5;
export const WEIGHT_WAKTU = 0.3;
export const WEIGHT_KNOWLEDGE = 0.2;
export const SCORING_WEIGHT_VERSION = '50-30-20' as const;

export const CRITICAL_PROSEDUR_CAP = 60;
export const CRITICAL_KNOWLEDGE_CAP = 60;
export const CRITICAL_FINAL_SCORE_CAP = 69;

export interface ChecklistStepItem {
  nomor: number;
  langkah: string;
  tercapai: boolean;
  isKritis?: boolean;
}

export interface LinkedKnowledgeQuestion {
  index: number;
  tanya: string;
  kunci: string;
  linkedStepNomor: number | null;
  linkedStepTeks: string | null;
  isLinkedKritis: boolean;
  linkedStepFailed: boolean;
}

export interface OnboardingPracticeScoreInput {
  checklist: ChecklistStepItem[];
  actualSeconds: number;
  targetSeconds: number;
  knowledgeAnswers: Record<number, boolean>;
  rawKnowledgeFallback?: number;
  product?: OnboardingProductItem;
  suhuMinyakProbe?: number;
  skorKebersihan?: number;
  skorKerjasama?: number;
}

export interface OnboardingPracticeScoreResult {
  skorProsedur: number;
  skorWaktu: number;
  skorKnowledgeAwal: number;
  skorKnowledge: number;
  knowledgeCappedByCritical: boolean;
  linkedQuestions: LinkedKnowledgeQuestion[];
  skorKebersihan: number;
  skorKerjaSama: number;
  skorKeaktifan: number;
  skorKetepatan: number;
  subskorTeknis: number;
  subskorSikap: number;
  skorAkhir: number;
  isKompetenMandiri: boolean;
  isLulusKompeten: boolean;
  isRemedial: boolean;
  statusKelulusan: string;
  hasTitikKritisViolation: boolean;
  failedCriticalPoints: string[];
  timeDiff: number;
  bobotVersi: typeof SCORING_WEIGHT_VERSION;
}

const STOPWORDS = new Set([
  'yang', 'dan', 'atau', 'untuk', 'pada', 'dari', 'dengan', 'dalam', 'agar',
  'tidak', 'harus', 'berapa', 'mengapa', 'bagaimana', 'kapan', 'dimana', 'apa',
  'saat', 'ketika', 'sebelum', 'sesudah', 'setelah', 'hingga', 'sampai', 'oleh',
  'cara', 'bila', 'jika', 'akan', 'bisa', 'dapat', 'lebih', 'kurang', 'adalah',
  'minimal', 'maksimal', 'standar', 'resmi', 'hara', 'produk', 'menu', 'langkah',
]);

function tokenizeIndonesian(text: string): string[] {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9°\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

/**
 * Memetakan setiap pertanyaan Knowledge SOP pada produk ke langkah prosedur SOP
 * yang paling relevan (memprioritaskan langkah Titik Kritis agar keterkaitan SOP <-> Knowledge jelas).
 */
export function mapQuestionsToSOPSteps(
  product?: OnboardingProductItem,
  checklist?: ChecklistStepItem[]
): LinkedKnowledgeQuestion[] {
  if (!product || !Array.isArray(product.autoQuestions)) return [];

  const steps = (checklist && checklist.length > 0
    ? checklist
    : (product.langkahSOP || []).map((s) => ({
        nomor: s.nomor,
        langkah: s.teks,
        tercapai: true,
        isKritis: s.isKritis,
      })));

  const criticalSteps = steps.filter((s) => s.isKritis);

  return product.autoQuestions.map((q, qIdx) => {
    const qTokens = new Set(tokenizeIndonesian(`${q.tanya} ${q.kunci}`));
    let bestStep: ChecklistStepItem | null = null;
    let bestScore = -1;

    for (const step of steps) {
      const sTokens = tokenizeIndonesian(step.langkah);
      let overlap = 0;
      for (const tok of sTokens) {
        if (qTokens.has(tok)) overlap += 2;
      }
      // Bonus untuk langkah titik kritis karena soal lisan menguji kontrol kritis SOP
      if (step.isKritis) overlap += 1.5;

      if (overlap > bestScore) {
        bestScore = overlap;
        bestStep = step;
      }
    }

    // Fallback deterministik ke langkah titik kritis yang berkorespondensi dengan indeks soal
    if ((!bestStep || bestScore <= 1.5) && criticalSteps.length > 0) {
      bestStep = criticalSteps[qIdx % criticalSteps.length];
    } else if (!bestStep && steps.length > 0) {
      bestStep = steps[qIdx % steps.length];
    }

    return {
      index: qIdx,
      tanya: q.tanya,
      kunci: q.kunci,
      linkedStepNomor: bestStep ? bestStep.nomor : null,
      linkedStepTeks: bestStep ? bestStep.langkah : null,
      isLinkedKritis: Boolean(bestStep?.isKritis),
      linkedStepFailed: Boolean(bestStep && !bestStep.tercapai),
    };
  });
}

export function clampScore(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/**
 * Menghitung skor Waktu Akumulasi (SOS) terhadap standar durasi produk.
 */
export function calculateWaktuScore(actualSeconds: number, targetSeconds: number): number {
  if (!targetSeconds || targetSeconds <= 0) return 100;
  if (actualSeconds <= targetSeconds) return 100;
  const overSec = actualSeconds - targetSeconds;
  const overPct = (overSec / targetSeconds) * 100;
  return Math.max(0, Math.round(100 - overPct * 2));
}

/**
 * Menghitung skor komposit 50/30/20 dari komponen angka mentah.
 */
export function computeComposite503020(
  skorProsedur: number,
  skorWaktu: number,
  skorKnowledge: number,
  hasTitikKritisViolation: boolean
): {
  skorProsedur: number;
  skorWaktu: number;
  skorKnowledge: number;
  knowledgeCappedByCritical: boolean;
  subskorTeknis: number;
  skorAkhir: number;
  statusKelulusan: string;
} {
  const safeProcRaw = clampScore(skorProsedur, 0);
  const safeWaktu = clampScore(skorWaktu, 0);
  const safeKnowRaw = clampScore(skorKnowledge, 0);

  const effectiveProsedur = hasTitikKritisViolation
    ? Math.min(safeProcRaw, CRITICAL_PROSEDUR_CAP)
    : safeProcRaw;

  const effectiveKnowledge = hasTitikKritisViolation
    ? Math.min(safeKnowRaw, CRITICAL_KNOWLEDGE_CAP)
    : safeKnowRaw;

  const knowledgeCappedByCritical = hasTitikKritisViolation && safeKnowRaw > CRITICAL_KNOWLEDGE_CAP;

  const subskorTeknis = Math.round(
    effectiveProsedur * WEIGHT_PROSEDUR +
      safeWaktu * WEIGHT_WAKTU +
      effectiveKnowledge * WEIGHT_KNOWLEDGE
  );

  const skorAkhir = hasTitikKritisViolation
    ? Math.min(subskorTeknis, CRITICAL_FINAL_SCORE_CAP)
    : subskorTeknis;

  const statusKelulusan =
    !hasTitikKritisViolation && skorAkhir >= 85
      ? 'LULUS MAHIR (GRADE A)'
      : !hasTitikKritisViolation && skorAkhir >= 70
      ? 'LULUS KOMPETEN (KKM ≥ 70)'
      : 'WAJIB REMEDIAL (< 70)';

  return {
    skorProsedur: effectiveProsedur,
    skorWaktu: safeWaktu,
    skorKnowledge: effectiveKnowledge,
    knowledgeCappedByCritical,
    subskorTeknis,
    skorAkhir,
    statusKelulusan,
  };
}

/**
 * Mesin kalkulasi tunggal untuk formulir Praktik Onboarding Produk (50/30/20).
 */
export function calculateOnboardingPracticeScore(
  input: OnboardingPracticeScoreInput
): OnboardingPracticeScoreResult {
  const {
    checklist,
    actualSeconds,
    targetSeconds,
    knowledgeAnswers,
    rawKnowledgeFallback = 100,
    product,
    suhuMinyakProbe,
    skorKebersihan = 90,
    skorKerjasama = 90,
  } = input;

  // 1. Prosedur Keterampilan Kerja (Bobot 50%)
  const totalSteps = checklist.length;
  const passedSteps = checklist.filter((s) => s.tercapai).length;
  const rawProsedur = totalSteps > 0 ? Math.round((passedSteps / totalSteps) * 100) : 100;

  const missedKritis = checklist.filter((s) => s.isKritis && !s.tercapai);
  const failedCriticalPoints = missedKritis.map((m) => `Langkah #${m.nomor}: ${m.langkah}`);

  // Catatan: Penilaian suhu minyak deep fryer ditiadakan karena suhu sudah disetting langsung oleh tim onboarding.
  void suhuMinyakProbe;

  const hasTitikKritisViolation = failedCriticalPoints.length > 0;

  // 2. Waktu Akumulasi SOS (Bobot 30%)
  const timeDiff = actualSeconds - targetSeconds;
  const skorWaktu = calculateWaktuScore(actualSeconds, targetSeconds);

  // 3. Knowledge SOP Terikat Prosedur (Bobot 20%)
  const linkedQuestions = mapQuestionsToSOPSteps(product, checklist);
  let skorKnowledgeAwal = clampScore(rawKnowledgeFallback, 100);

  if (linkedQuestions.length > 0) {
    // Jika pertanyaan dijawab benar namun langkah SOP yang terikat langsung gagal,
    // poin pemahaman untuk butir terkait dipotong setengah (karena teori belum terwujud di praktik)
    let earnedPoints = 0;
    linkedQuestions.forEach((q) => {
      const answeredRight = knowledgeAnswers[q.index] ?? true;
      if (answeredRight) {
        earnedPoints += q.linkedStepFailed ? 0.5 : 1;
      }
    });
    skorKnowledgeAwal = Math.round((earnedPoints / linkedQuestions.length) * 100);
  }

  const composite = computeComposite503020(
    rawProsedur,
    skorWaktu,
    skorKnowledgeAwal,
    hasTitikKritisViolation
  );

  const subskorSikap = Math.round(skorKebersihan * 0.5 + skorKerjasama * 0.5);
  const isKompetenMandiri = composite.skorAkhir >= 85 && !hasTitikKritisViolation;
  const isLulusKompeten =
    composite.skorAkhir >= 70 && composite.skorAkhir < 85 && !hasTitikKritisViolation;
  const isRemedial = composite.skorAkhir < 70 || hasTitikKritisViolation;

  return {
    skorProsedur: composite.skorProsedur,
    skorWaktu: composite.skorWaktu,
    skorKnowledgeAwal,
    skorKnowledge: composite.skorKnowledge,
    knowledgeCappedByCritical: composite.knowledgeCappedByCritical,
    linkedQuestions,
    skorKebersihan,
    skorKerjaSama: skorKerjasama,
    skorKeaktifan: 90,
    skorKetepatan: composite.skorProsedur,
    subskorTeknis: composite.subskorTeknis,
    subskorSikap,
    skorAkhir: composite.skorAkhir,
    isKompetenMandiri,
    isLulusKompeten,
    isRemedial,
    statusKelulusan: composite.statusKelulusan,
    hasTitikKritisViolation,
    failedCriticalPoints,
    timeDiff,
    bobotVersi: SCORING_WEIGHT_VERSION,
  };
}

/**
 * Menghitung ulang rekaman penilaian praktik produk lama ke standar baku 50/30/20
 * sekaligus menormalisasi nama outlet.
 */
export function recalculateLegacyPracticeRecord(
  record: PenilaianPraktikOnboardingProduk
): { updated: PenilaianPraktikOnboardingProduk; changed: boolean } {
  const rawProc = clampScore(
    record.skor_prosedur ?? record.skor_langkah_sop ?? record.skor_ketepatan ?? record.skor_akhir,
    80
  );
  const rawWaktu = clampScore(
    record.skor_waktu ?? record.skor_kecepatan ?? calculateWaktuScore(
      record.waktu_detik ?? record.durasi_detik ?? 0,
      record.target_detik ?? record.standar_durasi_detik ?? 0
    ),
    85
  );
  const rawKnow = clampScore(record.skor_knowledge_awal ?? record.skor_knowledge, 85);
  const hasCritical = Boolean(record.gagal_titik_kritis);

  const composite = computeComposite503020(rawProc, rawWaktu, rawKnow, hasCritical);

  const rawOutlet =
    record.outlet_penempatan || record.nama_outlet || record.kode_outlet || record.outlet || '';
  const cleanOutletName = resolveRealOutletName(rawOutlet);
  const cleanKodeOutlet =
    record.kode_outlet && !/^HC-JTS01$/i.test(record.kode_outlet.trim())
      ? record.kode_outlet
      : cleanOutletName;

  const changed =
    record.bobot_versi !== SCORING_WEIGHT_VERSION ||
    record.skor_prosedur !== composite.skorProsedur ||
    record.skor_waktu !== composite.skorWaktu ||
    record.skor_knowledge !== composite.skorKnowledge ||
    record.subskor_teknis !== composite.subskorTeknis ||
    record.skor_akhir !== composite.skorAkhir ||
    record.status_kelulusan !== composite.statusKelulusan ||
    record.nama_outlet !== cleanOutletName ||
    record.outlet_penempatan !== cleanOutletName ||
    record.kode_outlet !== cleanKodeOutlet;

  const updated: PenilaianPraktikOnboardingProduk = {
    ...record,
    bobot_versi: SCORING_WEIGHT_VERSION,
    kode_outlet: cleanKodeOutlet,
    nama_outlet: cleanOutletName,
    outlet_penempatan: cleanOutletName,
    skor_prosedur: composite.skorProsedur,
    skor_langkah_sop: composite.skorProsedur,
    skor_ketepatan: composite.skorProsedur,
    skor_waktu: composite.skorWaktu,
    skor_knowledge_awal: rawKnow,
    skor_knowledge: composite.skorKnowledge,
    penalti_knowledge_kritis: composite.knowledgeCappedByCritical,
    subskor_teknis: composite.subskorTeknis,
    skor_akhir: composite.skorAkhir,
    total_skor: composite.skorAkhir,
    status: composite.statusKelulusan,
    status_kelulusan: composite.statusKelulusan,
  };

  return { updated, changed };
}
