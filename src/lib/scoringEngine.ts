/**
 * HARA TROS - Core SOP Practice Scoring & Anti-Duplicate Engine
 * Standar Resmi HARA Chicken:
 * - Pilar 1: Prosedur & Titik Kritis SOP (50%)
 * - Pilar 2: Ketepatan Waktu / Speed of Service (30%)
 * - Pilar 3: Pengetahuan Produk / Knowledge (20%)
 * - Titik Kritis Gagal: Skor otomatis dibatasi maksimal 65 & status Tidak Lulus / Wajib Remedial.
 */

export interface PracticeScoreInput {
  skorProsedur: number;
  skorWaktu: number;
  skorKnowledge: number;
  gagalTitikKritis?: boolean;
  passingScore?: number;
}

export interface PracticeScoreResult {
  skorProsedur: number;
  skorWaktu: number;
  skorKnowledge: number;
  skorAkhir: number;
  gagalTitikKritis: boolean;
  statusKelulusan: 'Lulus' | 'Perlu Pendampingan' | 'Tidak Lulus';
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Menghitung skor ketepatan waktu (0-100) berdasarkan waktu aktual vs target SOP (detik).
 */
export function computeSpeedScore(waktuDetik: number, targetDetik: number): number {
  if (!Number.isFinite(waktuDetik) || waktuDetik <= 0) return 0;
  const safeTarget = Number.isFinite(targetDetik) && targetDetik > 0 ? targetDetik : 180;
  if (waktuDetik <= safeTarget) return 100;
  const overtimeRatio = (waktuDetik - safeTarget) / safeTarget;
  // Setiap kelebihan 10% waktu mengurangi 10 poin (batas minimum 30 selama selesai)
  const penalty = Math.round(overtimeRatio * 100);
  return Math.max(30, Math.min(100, 100 - penalty));
}

/**
 * Menghitung skor akhir praktik produk SOP menggunakan bobot baku 50 / 30 / 20.
 */
export function calculatePracticeScore503020(input: PracticeScoreInput): PracticeScoreResult {
  const skorProsedur = clampScore(input.skorProsedur);
  const skorWaktu = clampScore(input.skorWaktu);
  const skorKnowledge = clampScore(input.skorKnowledge);
  const gagalTitikKritis = Boolean(input.gagalTitikKritis);
  const passingScore = Number.isFinite(input.passingScore) ? Number(input.passingScore) : 80;

  const rawWeighted = Math.round(skorProsedur * 0.5 + skorWaktu * 0.3 + skorKnowledge * 0.2);
  const skorAkhir = gagalTitikKritis ? Math.min(rawWeighted, 65) : clampScore(rawWeighted);

  let statusKelulusan: PracticeScoreResult['statusKelulusan'];
  if (gagalTitikKritis || skorAkhir < 70) {
    statusKelulusan = 'Tidak Lulus';
  } else if (skorAkhir >= passingScore) {
    statusKelulusan = 'Lulus';
  } else {
    statusKelulusan = 'Perlu Pendampingan';
  }

  return {
    skorProsedur,
    skorWaktu,
    skorKnowledge,
    skorAkhir,
    gagalTitikKritis,
    statusKelulusan,
  };
}

export interface PracticeIdentityFields {
  batch_id?: string | null;
  kru_id?: string | null;
  nama_kru?: string | null;
  produk_nama?: string | null;
  kode_sop?: string | null;
  tanggal?: string | null;
}

/**
 * Membangun kunci unik anti-dobel input penilaian praktik pada batch, kru, produk, dan tanggal yang sama.
 */
export function buildPracticeDedupKey(item: PracticeIdentityFields): string {
  const batch = String(item.batch_id || 'NO_BATCH').trim().toLowerCase();
  const crew = String(item.kru_id || item.nama_kru || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const product = String(item.kode_sop || item.produk_nama || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const dateOnly = String(item.tanggal || '').trim().slice(0, 10);
  return `${batch}::${crew}::${product}::${dateOnly}`;
}

export function findDuplicatePracticeRecord<T extends PracticeIdentityFields & { id?: string }>(
  existingRecords: T[],
  candidate: PracticeIdentityFields,
  ignoreId?: string
): T | null {
  const targetKey = buildPracticeDedupKey(candidate);
  if (!targetKey || targetKey.includes('::::')) return null;

  for (const rec of Array.isArray(existingRecords) ? existingRecords : []) {
    if (!rec) continue;
    if (ignoreId && rec.id === ignoreId) continue;
    if (buildPracticeDedupKey(rec) === targetKey) {
      return rec;
    }
  }
  return null;
}
