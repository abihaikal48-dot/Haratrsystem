import { db } from './storage';
import { getSupabaseConfig, syncTableToSupabase } from './supabase';
import { resolveRealOutletName } from './googleSheetSync';
import { recalculateLegacyPracticeRecord } from './onboardingScoring';
import { buildPracticeDedupKey } from './scoringEngine';
import { stripHaraPrefix, getReadableOutletName } from './outletAutoCode';
import {
  HasilUjianKruMingguan,
  Kru,
  OnboardingBatch,
  Outlet,
  PenilaianPraktikOnboardingProduk,
  TNA,
  CoachingLog,
  ObservasiLapangan,
  OJTCrewMonitoringRecord,
  UjiLisanV2Record,
  PraktikOJTV2Record,
} from '../types';

export interface DataRepairSummary {
  recalculatedPracticeCount: number;
  removedEmptyBatchCount: number;
  mergedDuplicateBatchCount: number;
  normalizedOutletRecords: number;
  normalizedKruOutletCount: number;
  backfilledKruIdCount: number;
  recoveredBatchIdCount: number;
  removedDuplicatePracticeCount: number;
  pushedTables: string[];
  ranAt: string;
}

export interface DataIntegrityReport {
  totalOutlets: number;
  totalKru: number;
  totalPractices: number;
  totalBatches: number;
  nonCanonicalKruOutlets: number;
  unmatchedKruOutlets: number;
  unlinkedPracticeKruIds: number;
  autoLinkablePracticeKruIds: number;
  duplicatePracticeRecords: number;
  missingPracticeBatchIds: number;
  recoverablePracticeBatchIds: number;
  emptyCorruptBatches: number;
  outletsMissingKepala: number;
  totalFixableIssues: number;
}

const REPAIR_META_KEY = 'hara_data_repair_v2_canonical_meta';

/**
 * Alias eksplisit teks outlet bebas / kode legacy menuju kode cabang kanonik (HC-XXX / HQ-XXX).
 */
const EXPLICIT_OUTLET_CODE_ALIASES: Record<string, string> = {
  pooling: 'HC-POOL01',
  'tim pooling': 'HC-POOL01',
  'support mobile outlet': 'HC-POOL01',
  'crew support mobile outlet (tim pooling)': 'HC-POOL01',
  'mobile outlet': 'HC-MOBILE',
  mobile: 'HC-MOBILE',
  smo: 'HC-MOBILE',
  office: 'HC-LMP01',
  'kantor lempongsari': 'HC-LMP01',
  'tc-lmp01': 'HC-LMP01',
  'out-tc': 'HC-LMP01',
  lmp: 'HC-LMP01',
  'spv area': 'HQ-SPV01',
  damai: 'HC-DMI01',
  'jl damai': 'HC-DMI01',
  'hc-dma01': 'HC-DMI01',
  'jl parangtritis': 'HC-PRS01',
  parangtritis: 'HC-PRS01',
  'event : jl parangtritis': 'HC-PRS01',
  'event jl parangtritis': 'HC-PRS01',
  prg: 'HC-PRS01',
  'jl paris': 'HC-PRS01',
  'jl wonosari': 'HC-WNS07',
  'jalan wonosari km 7': 'HC-WNS07',
  'wonosari km 7': 'HC-WNS07',
  wonosari: 'HC-WNS01',
  wns: 'HC-WNS07',
  'jakal 13': 'HC-JKL13',
  jkl13: 'HC-JKL13',
  'magelang tidar': 'HC-MGL01',
  tidar: 'HC-MGL01',
  mgl: 'HC-MGL01',
  'bantul niten': 'HC-NTN01',
  'hc-btnt01': 'HC-NTN01',
  'gito gati': 'HC-GTG01',
  gitogati: 'HC-GTG01',
  gto: 'HC-GTG01',
  glagahsari: 'HC-GLG01',
  glg: 'HC-GLG01',
  borobudur: 'HC-BBD01',
  'hc-brd01': 'HC-BBD01',
  brb: 'HC-BRB01',
  pandega: 'HC-JKL06',
  'jakal pandega': 'HC-JKL06',
  'hc-pdg01': 'HC-JKL06',
  pdg: 'HC-JKL06',
  pandowoharjo: 'HC-PDW01',
  pandowo: 'HC-PDW01',
  pdw: 'HC-PDW01',
  jambon: 'HC-JMB01',
  jmb: 'HC-JMB01',
  purworejo: 'HC-PWJ01',
  'hc-pwr01': 'HC-PWJ01',
  pwj: 'HC-PWJ01',
  sorogenen: 'HC-UAD01',
  soregenen: 'HC-UAD01',
  uad: 'HC-UAD01',
  'uad (sorogenen)': 'HC-UAD01',
  'hc-srg01': 'HC-UAD01',
  srg: 'HC-UAD01',
  monjali: 'HC-MJL01',
  mjl: 'HC-MJL01',
  kamdanen: 'HC-KMD01',
  kmd: 'HC-KMD01',
  kertek: 'HC-KRT01',
  'hc-ktk01': 'HC-KRT01',
  krt: 'HC-KRT01',
  rsi: 'HC-RSI01',
  'area godean': 'HC-GDN01',
  'godean km 5': 'HC-GDN05',
  'pasar godean': 'HC-PGD01',
  gdn: 'HC-GDN01',
  palagan: 'HC-PLG01',
  'kepala outlet palagan': 'HC-PLG01',
  jangkang: 'HC-JKK01',
  'hc-jkg01': 'HC-JKK01',
  krapyak: 'HC-KPY01',
  'hc-krp01': 'HC-KPY01',
  'imogiri barat': 'HC-IMB01',
  'hc-img01': 'HC-IMB01',
  'imogiri timur': 'HC-IMT01',
  pandean: 'HC-TMG01',
  temanggung: 'HC-TMG01',
  'hc-pdn01': 'HC-TMG01',
  'wates kemiri': 'HC-WTS01',
  'wates 1 (kemiri)': 'HC-WTS01',
  'hc-wtk01': 'HC-WTS01',
  'wates sutijab': 'HC-WTS02',
  'wates sutijab (2) kota': 'HC-WTS02',
  'hc-wtj01': 'HC-WTS02',
  'wates bendungan': 'HC-WTS03',
  'wates (3) bendungan': 'HC-WTS03',
  'hc-wtb01': 'HC-WTS03',
  'blok o': 'HC-BLO01',
  gayamprit: 'HC-GYP01',
  brajan: 'HC-BRJ01',
  kotagede: 'HC-KGD01',
  madurejo: 'HC-MDR01',
  ngasem: 'HC-NGS01',
  samalo: 'HC-SML01',
  piyungan: 'HC-PYG01',
  secang: 'HC-SCG01',
  ngadirejo: 'HC-NGR01',
  ronggolawe: 'HC-WSB01',
  'ronggolawe (wonosobo)': 'HC-WSB01',
  seyegan: 'HC-SYG01',
  grabag: 'HC-GRB01',
  tajem: 'HC-TJM01',
  'bantul karang': 'HC-BTL01',
};

const CANONICAL_TO_LEGACY_CODE: Record<string, string> = {
  'HC-DMI01': 'HC-DMA01',
  'HC-NTN01': 'HC-BTNT01',
  'HC-BBD01': 'HC-BRD01',
  'HC-JKL06': 'HC-PDG01',
  'HC-PWJ01': 'HC-PWR01',
  'HC-UAD01': 'HC-SRG01',
  'HC-KRT01': 'HC-KTK01',
  'HC-JKK01': 'HC-JKG01',
  'HC-KPY01': 'HC-KRP01',
  'HC-IMB01': 'HC-IMG01',
  'HC-TMG01': 'HC-PDN01',
  'HC-WTS01': 'HC-WTK01',
  'HC-WTS02': 'HC-WTJ01',
  'HC-WTS03': 'HC-WTB01',
};

export function normalizeNameKey(raw?: string | null): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeBatchKey(name?: string): string {
  return (name || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim();
}

/**
 * Kontrak tunggal kanonik: mengubah teks bebas cabang atau kode legacy menjadi `kode_outlet` baku
 * yang terdaftar pada tabel master `outlets` (mis. "Magelang Tidar" -> "HC-MGL01").
 * Jika cabang benar-benar belum terdaftar di master `outlets`, mengembalikan teks asli yang sudah di-trim
 * agar tidak merusak data.
 */
export function resolveCanonicalOutletCode(
  raw: string | undefined | null,
  outlets: Outlet[]
): string {
  const defaultCode =
    outlets.find((o) => (o.kode_outlet || '').toUpperCase() === 'HC-LMP01')?.kode_outlet ||
    'HC-LMP01';

  const trimmed = String(raw || '').trim();
  if (!trimmed) return defaultCode;

  const lower = trimmed.toLowerCase();
  const strippedLower = stripHaraPrefix(trimmed).toLowerCase();

  // 1. Cocok langsung dengan kode_outlet master (prioritaskan HC-LMP01 atas TC-LMP01 bila alias)
  if (lower === 'tc-lmp01' || lower === 'out-tc') {
    const lmp = outlets.find((o) => (o.kode_outlet || '').toUpperCase() === 'HC-LMP01');
    if (lmp) return lmp.kode_outlet;
  }

  const exactCode = outlets.find(
    (o) => (o.kode_outlet || '').trim().toLowerCase() === lower
  );
  if (exactCode) return exactCode.kode_outlet;

  // 2. Cek tabel alias eksplisit -> validasi keberadaannya di master outlets (dengan fallback kode legacy)
  const aliasTarget =
    EXPLICIT_OUTLET_CODE_ALIASES[lower] || EXPLICIT_OUTLET_CODE_ALIASES[strippedLower];
  if (aliasTarget) {
    const aliasOutlet = outlets.find(
      (o) => (o.kode_outlet || '').trim().toUpperCase() === aliasTarget.toUpperCase()
    );
    if (aliasOutlet) return aliasOutlet.kode_outlet;

    const legacyTarget = CANONICAL_TO_LEGACY_CODE[aliasTarget.toUpperCase()];
    if (legacyTarget) {
      const legacyOutlet = outlets.find(
        (o) => (o.kode_outlet || '').trim().toUpperCase() === legacyTarget.toUpperCase()
      );
      if (legacyOutlet) return legacyOutlet.kode_outlet;
    }
  }

  // 3. Cocok dengan nama_outlet penuh atau nama tanpa prefiks "Hara Chicken "
  const byName = outlets.find((o) => {
    const full = (o.nama_outlet || '').trim().toLowerCase();
    const short = stripHaraPrefix(o.nama_outlet || '').toLowerCase();
    return full === lower || short === lower || short === strippedLower;
  });
  if (byName) return byName.kode_outlet;

  // 4. Fallback via peta nama real Google Sheets lalu cocokkan lagi ke master outlets
  const resolvedRealName = resolveRealOutletName(trimmed);
  if (resolvedRealName && resolvedRealName.toLowerCase() !== lower) {
    const realLower = resolvedRealName.toLowerCase();
    const realStripped = stripHaraPrefix(resolvedRealName).toLowerCase();
    const viaRealAlias = EXPLICIT_OUTLET_CODE_ALIASES[realLower];
    if (viaRealAlias) {
      const aliasOutlet = outlets.find(
        (o) => (o.kode_outlet || '').trim().toUpperCase() === viaRealAlias.toUpperCase()
      );
      if (aliasOutlet) return aliasOutlet.kode_outlet;
    }
    const viaRealName = outlets.find((o) => {
      const full = (o.nama_outlet || '').trim().toLowerCase();
      const short = stripHaraPrefix(o.nama_outlet || '').toLowerCase();
      return full === realLower || short === realLower || short === realStripped;
    });
    if (viaRealName) return viaRealName.kode_outlet;
  }

  return trimmed;
}

export function isCorruptEmptyBatch(
  batch: OnboardingBatch,
  referencedBatchIds: Set<string>
): boolean {
  if (!batch || !batch.id) return true;
  const pesertaCount = Array.isArray(batch.peserta) ? batch.peserta.length : 0;
  if (pesertaCount > 0) return false;
  if (referencedBatchIds.has(batch.id)) return false;

  const idLower = String(batch.id).toLowerCase();
  const nameLower = String(batch.nama_batch || '').toLowerCase();
  if (
    idLower.startsWith('rapor-kru-') ||
    /^batch-\d{10,}$/.test(idLower) ||
    pesertaCount === 0 ||
    nameLower.includes('kosong')
  ) {
    return true;
  }
  return false;
}

/**
 * Menghubungkan `kru_id` yang kosong pada rekaman penilaian praktik produk ke tabel master `kru`
 * berdasarkan kecocokan nama ternormalisasi (+ outlet sebagai tie-breaker).
 */
export function backfillPracticeKruIds(
  practices: PenilaianPraktikOnboardingProduk[],
  kruList: Kru[],
  outlets: Outlet[]
): {
  records: PenilaianPraktikOnboardingProduk[];
  backfilledCount: number;
  normalizedOutletCount: number;
} {
  const kruById = new Map<string, Kru>();
  const kruByName = new Map<string, Kru[]>();

  for (const k of Array.isArray(kruList) ? kruList : []) {
    if (!k || !k.id) continue;
    kruById.set(k.id, k);
    const key = normalizeNameKey(k.nama_kru);
    if (!key) continue;
    const list = kruByName.get(key) || [];
    list.push(k);
    kruByName.set(key, list);
  }

  let backfilledCount = 0;
  let normalizedOutletCount = 0;

  const records = (Array.isArray(practices) ? practices : []).map((item) => {
    let next = item;
    let mutated = false;

    const currentKruId = String(item.kru_id || '').trim();
    const hasValidKruId = currentKruId !== '' && kruById.has(currentKruId);

    if (!hasValidKruId) {
      const nameKey = normalizeNameKey(item.nama_kru || item.kru_nama);
      const candidates = nameKey ? kruByName.get(nameKey) : undefined;
      if (candidates && candidates.length > 0) {
        const itemOutletCode = resolveCanonicalOutletCode(
          item.kode_outlet || item.outlet_penempatan || item.nama_outlet,
          outlets
        );
        const matched =
          candidates.length === 1
            ? candidates[0]
            : candidates.find(
                (c) => resolveCanonicalOutletCode(c.kode_outlet, outlets) === itemOutletCode
              ) || candidates[0];

        if (matched?.id) {
          next = {
            ...next,
            kru_id: matched.id,
            nama_kru: next.nama_kru || matched.nama_kru,
          };
          backfilledCount += 1;
          mutated = true;
        }
      }
    }

    // Normalisasi kode_outlet kanonik & nama_outlet ramah baca
    const rawOutlet = next.kode_outlet || next.outlet_penempatan || next.nama_outlet;
    if (rawOutlet && outlets.length > 0) {
      const canonicalCode = resolveCanonicalOutletCode(rawOutlet, outlets);
      const readableName = getReadableOutletName(canonicalCode, outlets);
      if (
        (next.kode_outlet && next.kode_outlet !== canonicalCode) ||
        (!next.kode_outlet && canonicalCode)
      ) {
        next = {
          ...next,
          kode_outlet: canonicalCode,
          nama_outlet: readableName,
        };
        normalizedOutletCount += 1;
        mutated = true;
      }
    }

    return mutated ? next : item;
  });

  return { records, backfilledCount, normalizedOutletCount };
}

/**
 * Memulihkan `batch_id` kosong pada rekaman penilaian praktik produk dengan mencocokkan:
 * 1. Keanggotaan peserta pada `onboarding_batches.peserta` (berdasarkan `kru_id` atau nama).
 * 2. Rentang tanggal batch (`tanggal_mulai` .. `tanggal_selesai`) terhadap `practice.tanggal`.
 */
export function recoverMissingPracticeBatchIds(
  practices: PenilaianPraktikOnboardingProduk[],
  batches: OnboardingBatch[]
): {
  records: PenilaianPraktikOnboardingProduk[];
  recoveredCount: number;
} {
  const validBatches = (Array.isArray(batches) ? batches : []).filter((b) => b && b.id);
  let recoveredCount = 0;

  const records = (Array.isArray(practices) ? practices : []).map((item) => {
    const existingBatch = String(item.batch_id || '').trim();
    if (existingBatch) return item;

    const itemDate = String(item.tanggal || '').trim().slice(0, 10);
    const itemKruId = String(item.kru_id || '').trim();
    const itemNameKey = normalizeNameKey(item.nama_kru || item.kru_nama);

    // 1. Cari batch yang memuat kru sebagai peserta
    const memberBatches = validBatches.filter((b) =>
      Array.isArray(b.peserta)
        ? b.peserta.some(
            (p) =>
              (itemKruId && p.kru_id && p.kru_id === itemKruId) ||
              (itemNameKey && normalizeNameKey(p.nama_kru) === itemNameKey)
          )
        : false
    );

    let matchedBatch: OnboardingBatch | undefined;
    if (memberBatches.length === 1) {
      matchedBatch = memberBatches[0];
    } else if (memberBatches.length > 1 && itemDate) {
      matchedBatch =
        memberBatches.find(
          (b) =>
            b.tanggal_mulai &&
            b.tanggal_selesai &&
            itemDate >= b.tanggal_mulai.slice(0, 10) &&
            itemDate <= b.tanggal_selesai.slice(0, 10)
        ) || memberBatches[0];
    }

    // 2. Fallback rentang tanggal batch
    if (!matchedBatch && itemDate) {
      matchedBatch = validBatches.find((b) => {
        const start = String(b.tanggal_mulai || '').slice(0, 10);
        const end = String(b.tanggal_selesai || '').slice(0, 10);
        return Boolean(start && end && itemDate >= start && itemDate <= end);
      });
    }

    if (matchedBatch) {
      recoveredCount += 1;
      return {
        ...item,
        batch_id: matchedBatch.id,
        batch_name: item.batch_name || matchedBatch.nama_batch,
      };
    }

    return item;
  });

  return { records, recoveredCount };
}

function practiceCompletenessRank(item: PenilaianPraktikOnboardingProduk): number {
  let score = 0;
  if (item.kru_id && String(item.kru_id).trim()) score += 4;
  if (item.batch_id && String(item.batch_id).trim()) score += 3;
  if (typeof item.skor_prosedur === 'number' && item.skor_prosedur > 0) score += 2;
  if (typeof item.skor_waktu === 'number' && item.skor_waktu > 0) score += 2;
  if (typeof item.skor_knowledge === 'number' && item.skor_knowledge > 0) score += 2;
  if (Number(item.waktu_detik || item.durasi_detik || 0) > 0) score += 2;
  if (item.catatan && String(item.catatan).trim().length > 2) score += 1;
  if (Array.isArray((item as any).detail_langkah) && (item as any).detail_langkah.length > 0) score += 2;
  return score;
}

function extractRecordTimestamp(item: PenilaianPraktikOnboardingProduk): number {
  const candidates = [(item as any).updated_at, item.created_at, item.tanggal];
  for (const c of candidates) {
    if (!c) continue;
    const parsed = Date.parse(String(c));
    if (Number.isFinite(parsed)) return parsed;
  }
  const idDigits = String(item.id || '').match(/(\d{10,13})/);
  if (idDigits) return Number(idDigits[1]);
  return 0;
}

/**
 * Deduplikasi historis penilaian praktik produk menggunakan kunci baku `buildPracticeDedupKey`
 * (batch + kru + produk + tanggal), termasuk normalisasi nama saat salah satu rekaman belum punya `kru_id`.
 */
export function deduplicateHistoricalPractices(
  practices: PenilaianPraktikOnboardingProduk[]
): {
  records: PenilaianPraktikOnboardingProduk[];
  removedDuplicateCount: number;
} {
  const dedupMap = new Map<string, PenilaianPraktikOnboardingProduk>();
  let removedDuplicateCount = 0;

  for (const item of Array.isArray(practices) ? practices : []) {
    if (!item) continue;
    // Gunakan nama ternormalisasi jika tersedia agar duplikat dengan/tanpa kru_id tetap terdeteksi
    const normalizedCrew = normalizeNameKey(item.nama_kru || item.kru_nama);
    const key = normalizedCrew
      ? buildPracticeDedupKey({ ...item, kru_id: undefined, nama_kru: normalizedCrew })
      : buildPracticeDedupKey(item);

    // Jika identitas terlalu kosong, pertahankan dengan id unik agar tidak hilang
    const safeKey =
      !key || key.includes('::::') ? `unique::${item.id || Math.random().toString(36)}` : key;

    const existing = dedupMap.get(safeKey);
    if (!existing) {
      dedupMap.set(safeKey, item);
      continue;
    }

    removedDuplicateCount += 1;
    const existingRank = practiceCompletenessRank(existing);
    const currRank = practiceCompletenessRank(item);
    if (currRank > existingRank) {
      dedupMap.set(safeKey, item);
    } else if (currRank === existingRank) {
      if (extractRecordTimestamp(item) >= extractRecordTimestamp(existing)) {
        dedupMap.set(safeKey, item);
      }
    }
  }

  return {
    records: Array.from(dedupMap.values()),
    removedDuplicateCount,
  };
}

/**
 * Memindai kondisi integritas data secara read-only (tanpa mengubah database)
 * untuk ditampilkan di panel Diagnostik & Audit Admin.
 */
export function auditDataIntegrity(snapshot?: {
  outlets?: Outlet[];
  kru?: Kru[];
  batches?: OnboardingBatch[];
  practices?: PenilaianPraktikOnboardingProduk[];
}): DataIntegrityReport {
  const outlets = snapshot?.outlets ?? db.getTable<Outlet>('outlets');
  const kru = snapshot?.kru ?? db.getTable<Kru>('kru');
  const batches = snapshot?.batches ?? db.getTable<OnboardingBatch>('onboarding_batches');
  const practices =
    snapshot?.practices ??
    db.getTable<PenilaianPraktikOnboardingProduk>('penilaian_praktik_onboarding_produk');

  const outletCodeSet = new Set(outlets.map((o) => o.kode_outlet));
  let nonCanonicalKruOutlets = 0;
  let unmatchedKruOutlets = 0;
  for (const k of kru) {
    const raw = String(k.kode_outlet || '').trim();
    if (!outletCodeSet.has(raw)) {
      const resolved = resolveCanonicalOutletCode(raw, outlets);
      if (outletCodeSet.has(resolved) && resolved !== raw) {
        nonCanonicalKruOutlets += 1;
      } else {
        unmatchedKruOutlets += 1;
      }
    }
  }

  const kruIdSet = new Set(kru.map((k) => k.id));
  const unlinkedPracticeKruIds = practices.filter(
    (p) => !p.kru_id || !kruIdSet.has(String(p.kru_id).trim())
  ).length;
  const { backfilledCount: autoLinkablePracticeKruIds, records: linkedPractices } =
    backfillPracticeKruIds(practices, kru, outlets);

  const missingPracticeBatchIds = practices.filter(
    (p) => !p.batch_id || !String(p.batch_id).trim()
  ).length;
  const { recoveredCount: recoverablePracticeBatchIds, records: batchRecoveredPractices } =
    recoverMissingPracticeBatchIds(linkedPractices, batches);

  const { removedDuplicateCount: duplicatePracticeRecords } =
    deduplicateHistoricalPractices(batchRecoveredPractices);

  const referencedBatchIds = new Set(
    batchRecoveredPractices.map((p) => p.batch_id).filter((id): id is string => Boolean(id))
  );
  const emptyCorruptBatches = batches.filter((b) =>
    isCorruptEmptyBatch(b, referencedBatchIds)
  ).length;

  const outletsMissingKepala = outlets.filter(
    (o) => !o.kepala_outlet || !String(o.kepala_outlet).trim()
  ).length;

  const totalFixableIssues =
    nonCanonicalKruOutlets +
    autoLinkablePracticeKruIds +
    duplicatePracticeRecords +
    recoverablePracticeBatchIds +
    emptyCorruptBatches;

  return {
    totalOutlets: outlets.length,
    totalKru: kru.length,
    totalPractices: practices.length,
    totalBatches: batches.length,
    nonCanonicalKruOutlets,
    unmatchedKruOutlets,
    unlinkedPracticeKruIds,
    autoLinkablePracticeKruIds,
    duplicatePracticeRecords,
    missingPracticeBatchIds,
    recoverablePracticeBatchIds,
    emptyCorruptBatches,
    outletsMissingKepala,
    totalFixableIssues,
  };
}

/**
 * Rutinitas perbaikan integritas data idempoten (Lokal + Backend/Supabase):
 * 1. Merapikan tabel master `outlets` (pertahankan kode_outlet kanonik HC-XXX / HQ-XXX).
 * 2. Menormalisasi `kode_outlet` pada `kru`, ujian mingguan, TNA, coaching, observasi, OJT, dan peserta batch ke kode kanonik.
 * 3. Menghitung ulang skor praktik produk lama ke bobot 50/30/20.
 * 4. Memulihkan `batch_id` kosong & melakukan backfill `kru_id` pada penilaian praktik produk.
 * 5. Menghapus rekaman penilaian praktik duplikat historis & batch kosong/korup.
 */
export async function runDataIntegrityRepair(options?: {
  force?: boolean;
  pushToCloud?: boolean;
}): Promise<DataRepairSummary> {
  const pushToCloud = options?.pushToCloud ?? true;
  const changedTables: Set<string> = new Set();

  let recalculatedPracticeCount = 0;
  let removedEmptyBatchCount = 0;
  let mergedDuplicateBatchCount = 0;
  let normalizedOutletRecords = 0;
  let normalizedKruOutletCount = 0;
  let backfilledKruIdCount = 0;
  let recoveredBatchIdCount = 0;
  let removedDuplicatePracticeCount = 0;

  const persistRepairedTable = (tableName: string, rows: any[]) => {
    if (pushToCloud) {
      db.setTable(tableName, rows);
    } else {
      db.setDirectLocalOnly(tableName, rows);
      if (tableName === 'penilaian_praktik_onboarding_produk') {
        db.setDirectLocalOnly('penilaian_onboarding_rnd', rows);
        db.setDirectLocalOnly('penilaian_onboarding_tc', rows);
      }
    }
    changedTables.add(tableName);
  };

  // -------------------------------------------------------------------------
  // 1. MASTER OUTLET (PERTAHANKAN KODE KANONIK, DEDUPLIKASI KODE IDENTIK)
  // -------------------------------------------------------------------------
  const rawOutlets = db.getTable<Outlet>('outlets');
  let activeOutlets = rawOutlets;
  if (Array.isArray(rawOutlets) && rawOutlets.length > 0) {
    let outletChanged = false;
    const seenCodes = new Set<string>();
    const cleanedOutlets: Outlet[] = [];

    for (const o of rawOutlets) {
      const cleanCode = String(o.kode_outlet || '').trim();
      const codeKey = cleanCode.toLowerCase();
      if (!codeKey) continue;
      if (seenCodes.has(codeKey)) {
        outletChanged = true;
        normalizedOutletRecords += 1;
        continue;
      }
      seenCodes.add(codeKey);

      const cleanName = String(o.nama_outlet || '').trim() || resolveRealOutletName(cleanCode);
      if (o.kode_outlet !== cleanCode || o.nama_outlet !== cleanName) {
        outletChanged = true;
        normalizedOutletRecords += 1;
        cleanedOutlets.push({ ...o, kode_outlet: cleanCode, nama_outlet: cleanName });
      } else {
        cleanedOutlets.push(o);
      }
    }

    activeOutlets = cleanedOutlets;
    if (outletChanged) {
      persistRepairedTable('outlets', cleanedOutlets);
    }
  }

  // -------------------------------------------------------------------------
  // 2. NORMALISASI KODE OUTLET KANONIK PADA KRU
  // -------------------------------------------------------------------------
  const rawKru = db.getTable<Kru>('kru');
  let activeKru = rawKru;
  if (Array.isArray(rawKru) && rawKru.length > 0 && activeOutlets.length > 0) {
    let kruChanged = false;
    const cleanedKru = rawKru.map((k) => {
      const canonical = resolveCanonicalOutletCode(k.kode_outlet, activeOutlets);
      if (k.kode_outlet !== canonical) {
        kruChanged = true;
        normalizedKruOutletCount += 1;
        normalizedOutletRecords += 1;
        return { ...k, kode_outlet: canonical };
      }
      return k;
    });
    activeKru = cleanedKru;
    if (kruChanged) {
      persistRepairedTable('kru', cleanedKru);
    }
  }

  // -------------------------------------------------------------------------
  // 3. NORMALISASI KODE OUTLET PADA TABEL OPERASIONAL & EVALUASI LAINNYA
  // -------------------------------------------------------------------------
  const normalizeTableOutletCodes = <T extends { kode_outlet?: string }>(tableName: string) => {
    if (activeOutlets.length === 0) return;
    const rows = db.getTable<T>(tableName);
    if (!Array.isArray(rows) || rows.length === 0) return;
    let changed = false;
    const updated = rows.map((row) => {
      if (!row.kode_outlet) return row;
      const canonical = resolveCanonicalOutletCode(row.kode_outlet, activeOutlets);
      if (row.kode_outlet !== canonical) {
        changed = true;
        normalizedOutletRecords += 1;
        return { ...row, kode_outlet: canonical };
      }
      return row;
    });
    if (changed) {
      persistRepairedTable(tableName, updated);
    }
  };

  normalizeTableOutletCodes<HasilUjianKruMingguan>('hasil_ujian_mingguan');
  normalizeTableOutletCodes<TNA>('tna');
  normalizeTableOutletCodes<CoachingLog>('coaching_log');
  normalizeTableOutletCodes<ObservasiLapangan>('observasi_lapangan');
  normalizeTableOutletCodes<OJTCrewMonitoringRecord>('ojt_monitoring');
  normalizeTableOutletCodes<UjiLisanV2Record>('uji_lisan_v2');
  normalizeTableOutletCodes<PraktikOJTV2Record>('praktik_ojt_v2');

  // -------------------------------------------------------------------------
  // 4. BERSIHKAN BATCH KOSONG/KORUP/DUPLIKAT & KANONISASI OUTLET PESERTA
  // -------------------------------------------------------------------------
  const rawPracticesInitial = db.getTable<PenilaianPraktikOnboardingProduk>(
    'penilaian_praktik_onboarding_produk'
  );
  const rawBatches = db.getTable<OnboardingBatch>('onboarding_batches');
  let activeBatches = rawBatches;

  if (Array.isArray(rawBatches) && rawBatches.length > 0) {
    const referencedBatchIds = new Set<string>(
      (Array.isArray(rawPracticesInitial) ? rawPracticesInitial : [])
        .map((p) => p.batch_id)
        .filter((id): id is string => Boolean(id))
    );

    const keptNonEmpty: OnboardingBatch[] = [];
    let batchOutletModified = false;

    for (const batch of rawBatches) {
      if (isCorruptEmptyBatch(batch, referencedBatchIds)) {
        removedEmptyBatchCount += 1;
        continue;
      }

      const cleanedPeserta = Array.isArray(batch.peserta)
        ? batch.peserta.map((p) => {
            const cleanOut =
              activeOutlets.length > 0
                ? resolveCanonicalOutletCode(p.kode_outlet, activeOutlets)
                : p.kode_outlet;
            if (p.kode_outlet !== cleanOut) {
              batchOutletModified = true;
              normalizedOutletRecords += 1;
              return { ...p, kode_outlet: cleanOut };
            }
            return p;
          })
        : [];

      keptNonEmpty.push({ ...batch, peserta: cleanedPeserta });
    }

    const dedupMap = new Map<string, OnboardingBatch>();
    for (const batch of keptNonEmpty) {
      const key = normalizeBatchKey(batch.nama_batch) || batch.id;
      const existing = dedupMap.get(key);
      if (!existing) {
        dedupMap.set(key, batch);
      } else {
        mergedDuplicateBatchCount += 1;
        const existingLen = Array.isArray(existing.peserta) ? existing.peserta.length : 0;
        const currLen = Array.isArray(batch.peserta) ? batch.peserta.length : 0;
        if (currLen > existingLen) {
          dedupMap.set(key, batch);
        }
      }
    }

    activeBatches = Array.from(dedupMap.values());
    if (removedEmptyBatchCount > 0 || mergedDuplicateBatchCount > 0 || batchOutletModified) {
      persistRepairedTable('onboarding_batches', activeBatches);
    }
  }

  // -------------------------------------------------------------------------
  // 5. PRAKTIK PRODUK: SKOR 50/30/20 + BACKFILL KRU_ID + PULIHKAN BATCH + DEDUP
  // -------------------------------------------------------------------------
  if (Array.isArray(rawPracticesInitial) && rawPracticesInitial.length > 0) {
    let practicesChanged = false;

    const rescored = rawPracticesInitial.map((item) => {
      const { updated, changed } = recalculateLegacyPracticeRecord(item);
      if (changed) {
        recalculatedPracticeCount += 1;
        practicesChanged = true;
      }
      return updated;
    });

    const kruLinked = backfillPracticeKruIds(rescored, activeKru, activeOutlets);
    if (kruLinked.backfilledCount > 0) {
      backfilledKruIdCount = kruLinked.backfilledCount;
      practicesChanged = true;
    }
    if (kruLinked.normalizedOutletCount > 0) {
      normalizedOutletRecords += kruLinked.normalizedOutletCount;
      practicesChanged = true;
    }

    const batchRecovered = recoverMissingPracticeBatchIds(kruLinked.records, activeBatches);
    if (batchRecovered.recoveredCount > 0) {
      recoveredBatchIdCount = batchRecovered.recoveredCount;
      practicesChanged = true;
    }

    const deduped = deduplicateHistoricalPractices(batchRecovered.records);
    if (deduped.removedDuplicateCount > 0) {
      removedDuplicatePracticeCount = deduped.removedDuplicateCount;
      practicesChanged = true;
    }

    if (practicesChanged) {
      persistRepairedTable('penilaian_praktik_onboarding_produk', deduped.records);
    }
  }

  // -------------------------------------------------------------------------
  // 6. DORONG HASIL PERBAIKAN KE SUPABASE CLOUD (JIKA DIKONFIGURASI)
  // -------------------------------------------------------------------------
  const pushedTables: string[] = [];
  if (pushToCloud && changedTables.size > 0) {
    const { isConfigured } = getSupabaseConfig();
    if (isConfigured) {
      for (const table of Array.from(changedTables)) {
        try {
          const data = db.getTable<any>(table);
          const ok = await syncTableToSupabase(table, data);
          if (ok) pushedTables.push(table);
        } catch {
          // Jangan hentikan proses bila offline
        }
      }
    }
  }

  const summary: DataRepairSummary = {
    recalculatedPracticeCount,
    removedEmptyBatchCount,
    mergedDuplicateBatchCount,
    normalizedOutletRecords,
    normalizedKruOutletCount,
    backfilledKruIdCount,
    recoveredBatchIdCount,
    removedDuplicatePracticeCount,
    pushedTables,
    ranAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(REPAIR_META_KEY, JSON.stringify(summary));
  } catch {
    // ignore storage quota
  }

  const totalChanges =
    recalculatedPracticeCount +
    removedEmptyBatchCount +
    mergedDuplicateBatchCount +
    normalizedOutletRecords +
    backfilledKruIdCount +
    recoveredBatchIdCount +
    removedDuplicatePracticeCount;

  if (totalChanges > 0) {
    db.addLog(
      'UBAH',
      'Integritas Data',
      `Perbaikan otomatis: ${normalizedKruOutletCount} outlet kru dibakukan, ${backfilledKruIdCount} kru_id ditautkan, ${recoveredBatchIdCount} batch_id dipulihkan, ${removedDuplicatePracticeCount} duplikat praktik dibersihkan, ${recalculatedPracticeCount} skor dihitung ulang.`
    );
  }

  return summary;
}

export function getLastDataRepairSummary(): DataRepairSummary | null {
  try {
    const raw = localStorage.getItem(REPAIR_META_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DataRepairSummary;
  } catch {
    return null;
  }
}
