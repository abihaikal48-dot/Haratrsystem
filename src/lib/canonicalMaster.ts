import type {
  Kru,
  Outlet,
  OJTCrewMonitoringRecord,
  PenilaianPraktikOnboardingProduk,
  PraktikOJTV2Record,
  UjiLisanV2Record,
} from '../types';

export type OutletClassification =
  | 'outlet'
  | 'office'
  | 'spv_area'
  | 'pooling'
  | 'event'
  | 'test';

const TEST_OUTLET_CODES = new Set(['HC-CNT01', 'HC-HAC01', 'HC-XYZ', 'TEST', 'DUMMY']);

/**
 * Mengklasifikasikan entitas outlet agar kantor, tim pooling, event, SPV area,
 * dan data uji coba tidak mencemari agregasi performa cabang operasional.
 */
export function classifyOutletType(outlet: Partial<Outlet> & { outlet_type?: string }): OutletClassification {
  if (outlet.outlet_type) {
    const t = String(outlet.outlet_type).toLowerCase();
    if (t === 'office' || t === 'spv_area' || t === 'pooling' || t === 'event' || t === 'test') {
      return t;
    }
  }
  const code = String(outlet.kode_outlet || '').trim().toUpperCase();
  const name = String(outlet.nama_outlet || '').trim().toLowerCase();

  if (TEST_OUTLET_CODES.has(code) || /\b(dummy|contoh|testing|test)\b/i.test(name)) {
    return 'test';
  }
  if (name.includes('spv area') || code.includes('SPV')) {
    return 'spv_area';
  }
  if (name.includes('tim pooling') || name.includes('pooling')) {
    return 'pooling';
  }
  if (name.startsWith('event') || name.includes('event :') || name.includes('event:')) {
    return 'event';
  }
  if (
    name === 'office' ||
    name.includes('kantor lempongsari') ||
    name.includes('head office') ||
    code === 'HQ' ||
    code === 'OFFICE'
  ) {
    return 'office';
  }
  return 'outlet';
}

/**
 * Mengembalikan hanya cabang operasional aktif yang ter-deduplikasi berdasarkan nama/kode kanonik.
 */
export function getActiveOperationalOutlets<
  T extends Partial<Outlet> & { is_active?: boolean; outlet_type?: string }
>(outlets: T[]): T[] {
  if (!Array.isArray(outlets)) return [];
  const seenKeys = new Set<string>();
  const result: T[] = [];

  for (const o of outlets) {
    if (!o) continue;
    if (o.status_aktif === 'Nonaktif' || o.is_active === false) continue;
    if (classifyOutletType(o) !== 'outlet') continue;

    const normCode = String(o.kode_outlet || '').trim().toLowerCase();
    const normName = String(o.nama_outlet || '')
      .trim()
      .toLowerCase()
      .replace(/^hara\s+chicken\s+/i, '')
      .replace(/\s+/g, ' ');
    const dedupKey = normName || normCode;
    if (!dedupKey || seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);
    result.push(o);
  }
  return result;
}

/**
 * Membersihkan embel-embel status "(New)" agar nama kru tampil & terpetakan kanonik.
 */
export function normalizeCrewName(raw: string | null | undefined): string {
  return String(raw || '')
    .replace(/\s*\(\s*new\s*\)\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Mendeteksi baris kru sampah/testing seperti "Contoh", "contohhhhh", "Contoh 1".
 */
export function isTestOrGarbageKru(
  kru: Partial<Kru> & { is_test_data?: boolean }
): boolean {
  if (kru.is_test_data === true) return true;
  const cleanName = normalizeCrewName(kru.nama_kru).toLowerCase();
  if (!cleanName || cleanName.length < 2) return true;
  if (/^contoh+[\s\d]*$/i.test(cleanName)) return true;
  if (/^(test|testing|dummy|sample|coba)\b/i.test(cleanName)) return true;
  return false;
}

export function getActiveCanonicalKru<
  T extends Partial<Kru> & { is_test_data?: boolean; is_active?: boolean }
>(kruList: T[]): T[] {
  if (!Array.isArray(kruList)) return [];
  return kruList.filter(
    (k) => k && k.status_aktif !== 'Nonaktif' && k.is_active !== false && !isTestOrGarbageKru(k)
  );
}

/**
 * Mencari employee_id kanonik dari roster kru (prioritas ID persis -> nama ternormalisasi).
 */
export function resolveCanonicalEmployeeId(
  kruList: Partial<Kru>[],
  candidateId?: string | null,
  candidateName?: string | null
): string | null {
  const cleanId = String(candidateId || '').trim();
  if (cleanId) {
    const byId = kruList.find((k) => String(k.id || '').trim() === cleanId);
    if (byId?.id) return byId.id;
    return cleanId;
  }
  const cleanName = normalizeCrewName(candidateName).toLowerCase();
  if (!cleanName) return null;

  const exact = kruList.find(
    (k) => normalizeCrewName(k.nama_kru).toLowerCase() === cleanName
  );
  if (exact?.id) return exact.id;

  // Fallback nama depan + nama tengah yang unik (mis. "Akhmad Rusdi" -> "Akhmad Rusdi Prasetya")
  const prefixMatches = kruList.filter((k) => {
    const kn = normalizeCrewName(k.nama_kru).toLowerCase();
    return kn.startsWith(cleanName + ' ') || cleanName.startsWith(kn + ' ');
  });
  if (prefixMatches.length === 1 && prefixMatches[0].id) {
    return prefixMatches[0].id;
  }
  return null;
}

export interface PairedRetentionResult {
  status: 'ready' | 'waiting_ojt' | 'no_pairs';
  pairedEmployeeCount: number;
  tcAvg: number | null;
  ojtAvg: number | null;
  delta: number | null;
  label: string;
}

/**
 * Menghitung Delta Retensi (OJT - TC) HANYA untuk kru yang sama (berpasangan
 * lewat employee_id kanonik) yang memiliki skor TC maupun Praktik OJT v2.
 * Jika data Praktik OJT masih kosong, mengembalikan status "Menunggu Data OJT"
 * agar dashboard tidak menampilkan selisih palsu negatif (mis. 61 - 87 = -26).
 */
export function computePairedRetentionDelta(
  tcPractices: Partial<PenilaianPraktikOnboardingProduk>[],
  praktikOjtRecords: Partial<PraktikOJTV2Record>[],
  ujiLisanRecords: Partial<UjiLisanV2Record>[] = [],
  kruRoster: Partial<Kru>[] = []
): PairedRetentionResult {
  const activePraktikOjt = Array.isArray(praktikOjtRecords) ? praktikOjtRecords : [];
  if (activePraktikOjt.length === 0) {
    return {
      status: 'waiting_ojt',
      pairedEmployeeCount: 0,
      tcAvg: null,
      ojtAvg: null,
      delta: null,
      label: 'Menunggu Data OJT',
    };
  }

  const tcByEmp = new Map<string, number[]>();
  for (const tc of tcPractices || []) {
    const score = Number(tc?.skor_akhir);
    if (!Number.isFinite(score)) continue;
    const empId =
      resolveCanonicalEmployeeId(kruRoster, tc?.kru_id, tc?.nama_kru) ||
      normalizeCrewName(tc?.nama_kru).toLowerCase();
    if (!empId) continue;
    if (!tcByEmp.has(empId)) tcByEmp.set(empId, []);
    tcByEmp.get(empId)!.push(score);
  }

  const lisanByEmp = new Map<string, number[]>();
  for (const u of ujiLisanRecords || []) {
    const score = Number(u?.nilai_persen);
    if (!Number.isFinite(score)) continue;
    const empId =
      resolveCanonicalEmployeeId(kruRoster, u?.kru_id, u?.nama_kru) ||
      normalizeCrewName(u?.nama_kru).toLowerCase();
    if (!empId) continue;
    if (!lisanByEmp.has(empId)) lisanByEmp.set(empId, []);
    lisanByEmp.get(empId)!.push(score);
  }

  const ojtByEmp = new Map<string, number[]>();
  for (const ojt of activePraktikOjt) {
    const score = Number(ojt?.capaian_persen);
    if (!Number.isFinite(score)) continue;
    const empId =
      resolveCanonicalEmployeeId(kruRoster, ojt?.kru_id, ojt?.nama_kru) ||
      normalizeCrewName(ojt?.nama_kru).toLowerCase();
    if (!empId) continue;
    if (!ojtByEmp.has(empId)) ojtByEmp.set(empId, []);
    ojtByEmp.get(empId)!.push(score);
  }

  const pairedTc: number[] = [];
  const pairedOjt: number[] = [];

  for (const [empId, ojtScores] of ojtByEmp.entries()) {
    const tcScores = tcByEmp.get(empId);
    if (!tcScores || tcScores.length === 0) continue;

    const avgTc = tcScores.reduce((a, b) => a + b, 0) / tcScores.length;
    const avgPraktikOjt = ojtScores.reduce((a, b) => a + b, 0) / ojtScores.length;
    const lisanScores = lisanByEmp.get(empId);
    const combinedOjt =
      lisanScores && lisanScores.length > 0
        ? avgPraktikOjt * 0.6 + (lisanScores.reduce((a, b) => a + b, 0) / lisanScores.length) * 0.4
        : avgPraktikOjt;

    pairedTc.push(avgTc);
    pairedOjt.push(combinedOjt);
  }

  if (pairedTc.length === 0) {
    return {
      status: 'no_pairs',
      pairedEmployeeCount: 0,
      tcAvg: null,
      ojtAvg: null,
      delta: null,
      label: 'Belum Ada Kru Berpasangan TC ↔ OJT',
    };
  }

  const tcAvg = Number((pairedTc.reduce((a, b) => a + b, 0) / pairedTc.length).toFixed(1));
  const ojtAvg = Number((pairedOjt.reduce((a, b) => a + b, 0) / pairedOjt.length).toFixed(1));
  const delta = Number((ojtAvg - tcAvg).toFixed(1));

  return {
    status: 'ready',
    pairedEmployeeCount: pairedTc.length,
    tcAvg,
    ojtAvg,
    delta,
    label: `${delta > 0 ? '+' : ''}${delta} poin (${pairedTc.length} kru berpasangan)`,
  };
}

/**
 * Validasi wajib 4 Gate (Gate 1, 2, 3, dan 4) terisi & lulus sebelum status OJT
 * diizinkan menjadi "Lulus Bersertifikat".
 */
export function areAllOjtGatesPassed(
  gates?: OJTCrewMonitoringRecord['evaluasi_gates'] | null
): boolean {
  if (!gates) return false;
  const required = [
    gates.gate_1_day_7,
    gates.gate_2_day_14,
    gates.gate_3_day_21,
    gates.gate_4_day_30,
  ];
  return required.every(
    (g) => g && (g.status === 'LULUS_MANDIRI' || g.status === 'LULUS_BERSYARAT')
  );
}
