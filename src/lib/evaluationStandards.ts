/**
 * Single Source of Truth untuk seluruh standar KKM, bobot instrumen,
 * dan terminologi grade di HARA TROS v2.0.
 *
 * Setiap modul UI, laporan PDF, Ringkasan WA, dan kalkulasi wajib
 * merujuk ke konstanta dan helper di file ini agar tidak terjadi konflik rumus.
 */

export type CanonicalGrade = 'Mahir' | 'Lulus' | 'Remedial';

export interface GradeBandDefinition {
  grade: CanonicalGrade;
  minScore: number;
  maxScore: number;
  label: string;
}

export const CANONICAL_GRADE_BANDS: ReadonlyArray<GradeBandDefinition> = [
  { grade: 'Mahir', minScore: 85, maxScore: 100, label: 'Mahir (≥85)' },
  { grade: 'Lulus', minScore: 70, maxScore: 84.99, label: 'Lulus (70–84)' },
  { grade: 'Remedial', minScore: 0, maxScore: 69.99, label: 'Remedial (<70)' },
];

export const EVALUATION_STANDARDS = {
  /**
   * 1. Praktik Onboarding (Training Center)
   * Rumus baku: 50% Prosedur SOP + 30% Waktu Stopwatch SOS + 20% Knowledge SOP
   */
  onboardingPracticeTC: {
    instrumentKey: 'onboarding_practice_tc',
    label: 'Praktik Onboarding (TC)',
    kkm: 70,
    mahirThreshold: 85,
    weights: {
      prosedurSop: 50,
      waktuStopwatchSos: 30,
      knowledgeSop: 20,
    },
    formulaLabel: 'Prosedur SOP 50% · Waktu Stopwatch SOS 30% · Knowledge SOP 20%',
  },

  /**
   * 2. Uji Lisan SOP v2 (15 sampling dari 38 topik, skala 1–5 maks 75)
   * Catatan akurasi matematika: 57 / 75 = 76% (bukan 75%)
   */
  ujiLisanV2: {
    instrumentKey: 'uji_lisan_v2',
    label: 'Uji Lisan SOP v2',
    totalBankTopics: 38,
    sampledTopics: 15,
    maxScore: 75,
    passingScore: 57,
    passingPercent: Math.round((57 / 75) * 100), // 76%
    formulaLabel: '15/38 Topik · Skala 1–5 (Maks 75) · Lulus ≥ 57/75 (76%)',
  },

  /**
   * 3. Praktik OJT v2 (90 item non-kasir dari 97 item total)
   */
  praktikOjtV2: {
    instrumentKey: 'praktik_ojt_v2',
    label: 'Praktik OJT v2',
    totalItems: 97,
    nonCashierItems: 90,
    passingPercent: 85,
    windowDaysNewCrew: 30,
    windowDaysExistingCrew: 14,
    formulaLabel: '90 Item Non-Kasir (dari 97 item) · Lulus ≥ 85%',
  },

  /**
   * 4. Audit Budaya H.A.R.A (Bobot tunggal diselaraskan = 25%)
   */
  budayaHara: {
    instrumentKey: 'budaya_hara',
    label: 'Audit Budaya H.A.R.A',
    weightPercent: 25,
    pillars: ['Halal & Higienis', 'Amanah', 'Responsif', 'Adaptif'] as const,
  },

  /**
   * 5. Komposit Monitoring OJT (Total = 100%, selaras Budaya H.A.R.A 25%)
   */
  ojtCompositeWeights: {
    harian: 0.20,
    gates: 0.35,
    teori: 0.20,
    budayaHara: 0.25,
    formulaText: 'Harian 20% · Gate 1–4 35% · Teori 20% · Budaya H.A.R.A 25%',
  },

  /**
   * 6. Standar Suhu Deep Fryer Resmi (HC-SOP-11-PKP)
   */
  deepFryerStandard: {
    stoveTempC: 175,
    oilEntryTempC: 160,
    oilToleranceMinC: 155,
    oilToleranceMaxC: 165,
    coreChickenMinC: 74,
    label: 'Setelan Kompor 175°C · Minyak Masuk Ayam 160°C · Core ≥ 74°C',
  },
} as const;

export function classifyCanonicalGrade(
  score: number,
  kkm: number = EVALUATION_STANDARDS.onboardingPracticeTC.kkm,
  mahirThreshold: number = EVALUATION_STANDARDS.onboardingPracticeTC.mahirThreshold
): CanonicalGrade {
  const num = Number(score);
  if (!Number.isFinite(num) || num < kkm) return 'Remedial';
  if (num >= mahirThreshold) return 'Mahir';
  return 'Lulus';
}

export function formatCanonicalGradeLabel(
  score: number,
  kkm: number = EVALUATION_STANDARDS.onboardingPracticeTC.kkm,
  mahirThreshold: number = EVALUATION_STANDARDS.onboardingPracticeTC.mahirThreshold
): string {
  const grade = classifyCanonicalGrade(score, kkm, mahirThreshold);
  if (grade === 'Mahir') return `Mahir (≥${mahirThreshold})`;
  if (grade === 'Lulus') return `Lulus (${kkm}–${mahirThreshold - 1})`;
  return `Remedial (<${kkm})`;
}

/**
 * Menghitung selisih Pre → Post secara presisi 1 desimal tanpa bias pembulatan ganda
 * (contoh: 86.9 → 87.1 = +0.2, bukan +0.3).
 */
export function computePrePostDelta(preScore: number, postScore: number): number {
  const pre = Number(preScore);
  const post = Number(postScore);
  if (!Number.isFinite(pre) || !Number.isFinite(post)) return 0;
  return Number((post - pre).toFixed(1));
}

export function formatSignedDelta(delta: number | null): string {
  if (delta === null || !Number.isFinite(delta)) return '—';
  const rounded = Number(delta.toFixed(1));
  if (rounded > 0) return `+${rounded}`;
  return String(rounded);
}

export function computeUjiLisanPercent(totalSkor: number): number {
  const clamped = Math.max(0, Math.min(EVALUATION_STANDARDS.ujiLisanV2.maxScore, Number(totalSkor) || 0));
  return Math.round((clamped / EVALUATION_STANDARDS.ujiLisanV2.maxScore) * 100);
}
