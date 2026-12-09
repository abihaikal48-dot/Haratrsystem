import { db } from './storage';
import { getSupabaseConfig, syncTableToSupabase } from './supabase';
import { resolveRealOutletName } from './googleSheetSync';
import { recalculateLegacyPracticeRecord } from './onboardingScoring';
import {
  HasilUjianKruMingguan,
  Kru,
  OnboardingBatch,
  Outlet,
  PenilaianPraktikOnboardingProduk,
} from '../types';

export interface DataRepairSummary {
  recalculatedPracticeCount: number;
  removedEmptyBatchCount: number;
  mergedDuplicateBatchCount: number;
  normalizedOutletRecords: number;
  pushedTables: string[];
  ranAt: string;
}

const REPAIR_META_KEY = 'hara_data_repair_v50_30_20_meta';

function isCorruptEmptyBatch(batch: OnboardingBatch, referencedBatchIds: Set<string>): boolean {
  if (!batch || !batch.id) return true;
  const pesertaCount = Array.isArray(batch.peserta) ? batch.peserta.length : 0;
  if (pesertaCount > 0) return false;
  if (referencedBatchIds.has(batch.id)) return false;

  // Artefak lama/corrupt 0 peserta (rapor-kru-01/02, batch timestamp kosong, batch kosong lama)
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

function normalizeBatchKey(name?: string): string {
  return (name || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim();
}

function normalizeOutletText(raw?: string): string {
  if (!raw || !raw.trim()) return 'Kantor Lempongsari';
  const trimmed = raw.trim();
  if (/^HC-JTS01$/i.test(trimmed)) return 'Kantor Lempongsari';
  return resolveRealOutletName(trimmed);
}

/**
 * Rutinitas perbaikan integritas data idempoten (Lokal + Supabase):
 * 1. Menghitung ulang skor praktik produk lama ke bobot 50% Prosedur / 30% Waktu / 20% Knowledge.
 * 2. Membersihkan batch kosong/korup/duplikat (0 peserta & tidak direferensikan penilaian).
 * 3. Menormalisasi nama/kode outlet lama agar konsisten di seluruh modul.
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

  // -------------------------------------------------------------------------
  // 1. HITUNG ULANG SKOR PRAKTIK PRODUK KE 50/30/20 & RAPIKAN OUTLET
  // -------------------------------------------------------------------------
  const rawPractices = db.getTable<PenilaianPraktikOnboardingProduk>(
    'penilaian_praktik_onboarding_produk'
  );
  const referencedBatchIds = new Set<string>();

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

  if (Array.isArray(rawPractices) && rawPractices.length > 0) {
    const repairedPractices = rawPractices.map((item) => {
      if (item.batch_id) referencedBatchIds.add(item.batch_id);
      const { updated, changed } = recalculateLegacyPracticeRecord(item);
      if (changed) {
        recalculatedPracticeCount += 1;
      }
      return updated;
    });

    if (recalculatedPracticeCount > 0) {
      persistRepairedTable('penilaian_praktik_onboarding_produk', repairedPractices);
    }
  }

  // -------------------------------------------------------------------------
  // 2. BERSIHKAN BATCH KOSONG/KORUP/DUPLIKAT & RAPIKAN OUTLET PESERTA
  // -------------------------------------------------------------------------
  const rawBatches = db.getTable<OnboardingBatch>('onboarding_batches');
  if (Array.isArray(rawBatches) && rawBatches.length > 0) {
    const keptNonEmpty: OnboardingBatch[] = [];
    let batchOutletModified = false;

    for (const batch of rawBatches) {
      if (isCorruptEmptyBatch(batch, referencedBatchIds)) {
        removedEmptyBatchCount += 1;
        continue;
      }

      const cleanedPeserta = Array.isArray(batch.peserta)
        ? batch.peserta.map((p) => {
            const cleanOut = normalizeOutletText(p.kode_outlet);
            if (p.kode_outlet !== cleanOut) {
              batchOutletModified = true;
              normalizedOutletRecords += 1;
              return {
                ...p,
                kode_outlet: cleanOut,
              };
            }
            return p;
          })
        : [];

      keptNonEmpty.push({
        ...batch,
        peserta: cleanedPeserta,
      });
    }

    // Deduplikasi batch dengan nama identik (pertahankan yang jumlah pesertanya terbanyak)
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

    const finalBatches = Array.from(dedupMap.values());
    if (
      removedEmptyBatchCount > 0 ||
      mergedDuplicateBatchCount > 0 ||
      batchOutletModified
    ) {
      persistRepairedTable('onboarding_batches', finalBatches);
    }
  }

  // -------------------------------------------------------------------------
  // 3. NORMALISASI OUTLET PADA TABEL MASTER OUTLET, KRU & HASIL UJIAN
  // -------------------------------------------------------------------------
  const rawOutlets = db.getTable<Outlet>('outlets');
  if (Array.isArray(rawOutlets) && rawOutlets.length > 0) {
    let outletChanged = false;
    const seenNames = new Set<string>();
    const cleanedOutlets: Outlet[] = [];

    for (const o of rawOutlets) {
      const normalizedName = normalizeOutletText(o.nama_outlet || o.kode_outlet);
      const nameKey = normalizedName.toLowerCase();
      if (seenNames.has(nameKey)) {
        outletChanged = true;
        normalizedOutletRecords += 1;
        continue;
      }
      seenNames.add(nameKey);

      if (o.nama_outlet !== normalizedName) {
        outletChanged = true;
        normalizedOutletRecords += 1;
        cleanedOutlets.push({ ...o, nama_outlet: normalizedName });
      } else {
        cleanedOutlets.push(o);
      }
    }

    if (outletChanged) {
      persistRepairedTable('outlets', cleanedOutlets);
    }
  }

  const rawKru = db.getTable<Kru>('kru');
  if (Array.isArray(rawKru) && rawKru.length > 0) {
    let kruChanged = false;
    const cleanedKru = rawKru.map((k) => {
      if (k.kode_outlet && /^HC-JTS01$/i.test(k.kode_outlet.trim())) {
        kruChanged = true;
        normalizedOutletRecords += 1;
        return { ...k, kode_outlet: 'Kantor Lempongsari' };
      }
      return k;
    });
    if (kruChanged) {
      persistRepairedTable('kru', cleanedKru);
    }
  }

  const rawExams = db.getTable<HasilUjianKruMingguan>('hasil_ujian_mingguan');
  if (Array.isArray(rawExams) && rawExams.length > 0) {
    let examChanged = false;
    const cleanedExams = rawExams.map((ex) => {
      if (ex.kode_outlet && /^HC-JTS01$/i.test(ex.kode_outlet.trim())) {
        examChanged = true;
        normalizedOutletRecords += 1;
        return { ...ex, kode_outlet: 'Kantor Lempongsari' };
      }
      return ex;
    });
    if (examChanged) {
      persistRepairedTable('hasil_ujian_mingguan', cleanedExams);
    }
  }

  // -------------------------------------------------------------------------
  // 4. DORONG HASIL PERBAIKAN KE SUPABASE CLOUD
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
          // Jangan hentikan boot bila offline
        }
      }
    }
  }

  const summary: DataRepairSummary = {
    recalculatedPracticeCount,
    removedEmptyBatchCount,
    mergedDuplicateBatchCount,
    normalizedOutletRecords,
    pushedTables,
    ranAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(REPAIR_META_KEY, JSON.stringify(summary));
  } catch {
    // ignore storage quota
  }

  if (
    recalculatedPracticeCount > 0 ||
    removedEmptyBatchCount > 0 ||
    mergedDuplicateBatchCount > 0 ||
    normalizedOutletRecords > 0
  ) {
    db.addLog(
      'UBAH',
      'Integritas Data',
      `Perbaikan otomatis 50/30/20: ${recalculatedPracticeCount} skor praktik dihitung ulang, ${removedEmptyBatchCount} batch kosong dibersihkan, ${mergedDuplicateBatchCount} duplikat digabung, ${normalizedOutletRecords} nama outlet dirapikan.`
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
