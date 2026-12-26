import { HARA_ONBOARDING_PRODUCTS_MASTER, OnboardingProductItem } from '../data/haraOnboardingProducts';
import { BankSOP } from '../types';

export interface ProductSopMapping {
  productId: string;
  productKode: string;
  productNama: string;
  day: string;
  station: string;
  sopKode: string;
  effectiveDate?: string;
}

export interface UnmappedBankSopProduct {
  kode_sop: string;
  judul_sop: string;
  kategori: string;
  effectiveDate?: string;
  reason: string;
}

export interface SopCatalogAuditReport {
  totalMasterProducts: number;
  totalBankSop: number;
  totalMappedProducts: number;
  detectedCodeGaps: string[];
  latestRevisions: Array<{ kode_sop: string; judul_sop: string; effectiveDate: string }>;
  unmappedProductSops: UnmappedBankSopProduct[];
}

/**
 * Pemetaan kanonik dari produk onboarding (33 item) ke kode dokumen Bank SOP resmi.
 */
export const ONBOARDING_PRODUCT_SOP_MAP: ProductSopMapping[] = HARA_ONBOARDING_PRODUCTS_MASTER.map(
  (p: OnboardingProductItem) => {
    const desc = String(p.deskripsi || '');
    let sopKode = 'HC-SOP-11-PKP';
    let effectiveDate: string | undefined;

    if (desc.includes('SOP-SausAyoli-01')) {
      sopKode = 'SOP-SausAyoli-01';
      effectiveDate = '2026-05-13';
    } else if (desc.includes('SOP-AyamSausMentai-01')) {
      sopKode = 'SOP-AyamSausMentai-01';
      effectiveDate = '2026-05-11';
    } else if (desc.includes('SOP-NasGorTelur-02')) {
      sopKode = 'SOP-NasGorTelur-02';
      effectiveDate = '2025-10-10';
    } else if (p.id === 'd2-s1-milkshake') {
      sopKode = 'HC-SOP-GPK-10';
    } else if (p.id === 'd2-s2-sucok') {
      sopKode = 'HC-SOP-GPK-08';
    } else if (p.id === 'd2-s2-sambal-matah') {
      sopKode = 'HC-SOP-GPK-01';
    } else if (p.id === 'd2-s2-sambal-daun-jeruk') {
      sopKode = 'HC-SOP-GPK-02';
    } else if (p.id === 'd1-s3-sambal-1-variant') {
      sopKode = 'HC-SOP-GPK-03';
    } else if (p.id === 'd1-s2-goreng-ayam' || p.id === 'd2-s3-menggoreng-ayam') {
      sopKode = 'HC-SOP-KIT-02';
    } else if (p.id === 'd2-s1-goreng-kulit') {
      sopKode = 'HC-SOP-KIT-03';
    } else if (p.id === 'd1-s3-goreng-ayam-utuh') {
      sopKode = 'HC-SOP-KIT-04';
    } else if (p.id === 'd2-s3-kentang') {
      sopKode = 'HC-SOP-KIT-08';
    } else if (p.id === 'd1-s1-sup-sayur') {
      sopKode = 'HC-SOP-KIT-09';
    } else if (p.id === 'd1-s3-goreng-terong') {
      sopKode = 'HC-SOP-KIT-11';
    } else if (p.id === 'd2-s3-goreng-jamur') {
      sopKode = 'HC-SOP-KIT-12';
    } else if (p.id === 'd1-s2-spinach') {
      sopKode = 'HC-SOP-KIT-13';
    } else if (p.id === 'd1-s2-scrembel') {
      sopKode = 'HC-SOP-KIT-14';
    } else if (p.id === 'd1-s1-teh-10lt' || p.id === 'd2-s2-teh-8lt') {
      sopKode = 'HC-SOP-KIT-16';
    } else if (p.id === 'd2-s3-orange-1-porsi') {
      sopKode = 'HC-SOP-KIT-19';
    } else if (p.id === 'd1-s1-nasi-4cup' || p.id === 'd2-s1-nasi-4cup') {
      sopKode = 'HC-SOP-KIT-01';
    } else if (p.id === 'd1-s2-indomie-geprek') {
      sopKode = 'HC-SOP-KIT-25';
    }

    return {
      productId: p.id,
      productKode: p.kode,
      productNama: p.nama,
      day: p.day,
      station: p.station,
      sopKode,
      effectiveDate,
    };
  }
);

/**
 * Mendeteksi celah nomor urut kode produk dalam kelompok Day + Station yang sama
 * (mis. HC-D2-S1-05 langsung loncat ke HC-D2-S1-08 -> 06 & 07 kosong).
 */
export function detectProductCodeGaps(
  products: OnboardingProductItem[] = HARA_ONBOARDING_PRODUCTS_MASTER
): string[] {
  const byPrefix = new Map<string, number[]>();
  for (const p of products) {
    const match = /^(.+)-(\d+)$/.exec(String(p.kode || '').trim());
    if (!match) continue;
    const [, prefix, numStr] = match;
    const num = Number(numStr);
    if (!Number.isFinite(num)) continue;
    if (!byPrefix.has(prefix)) byPrefix.set(prefix, []);
    byPrefix.get(prefix)!.push(num);
  }

  const gaps: string[] = [];
  for (const [prefix, nums] of byPrefix.entries()) {
    const sorted = [...new Set(nums)].sort((a, b) => a - b);
    if (sorted.length < 2) continue;
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const set = new Set(sorted);
    for (let i = min; i <= max; i++) {
      if (!set.has(i)) {
        gaps.push(`${prefix}-${String(i).padStart(2, '0')}`);
      }
    }
  }
  return gaps.sort();
}

const KNOWN_PRODUCT_SOP_CANDIDATES: ReadonlyArray<{ kode: string; reason: string }> = [
  { kode: 'SOP-PenyajianSausRendang-01', reason: 'SOP revisi Feb 2026 aktif di Bank SOP, belum masuk checklist onboarding' },
  { kode: 'HC-SOP-KIT-15', reason: 'Menu Ayam Utuh Nashville tersedia di Bank SOP' },
  { kode: 'HC-SOP-KIT-10', reason: 'SOP Marinasi Extra tersedia di Bank SOP' },
  { kode: 'HC-SOP-KIT-23', reason: 'SOP Thawing Ayam tersedia di Bank SOP' },
];

/**
 * Menu yang sudah resmi dihentikan / diarsipkan dari operasional aktif.
 * Tetap dipertahankan pada riwayat transaksi lama, namun dikunci agar tidak
 * muncul lagi pada dropdown input praktik aktif.
 */
export const DISCONTINUED_PRODUCT_PATTERNS: ReadonlyArray<{ pattern: RegExp; label: string }> = [
  { pattern: /\b(nasi\s*goreng|nasgor)\b/i, label: 'Nasi Goreng / Nasgor Geprek' },
  { pattern: /\brice\s*bowl\b/i, label: 'Rice Bowl' },
  { pattern: /\bkol\s*goreng\b/i, label: 'Kol Goreng' },
  { pattern: /\btelur\s*(dadar|berenda|renda)\b/i, label: 'Telur Dadar / Berenda' },
  { pattern: /\bmilo\b/i, label: 'Milo' },
  { pattern: /\bkopi\s*susu\b/i, label: 'Kopi Susu' },
  { pattern: /\btahu\b/i, label: 'Tahu' },
  { pattern: /\btempe\b/i, label: 'Tempe' },
  { pattern: /\blemon\s*tea\b/i, label: 'Lemon Tea' },
  { pattern: /\bes\s*jeruk\b/i, label: 'Es Jeruk' },
];

export function isDiscontinuedProduct(productName: string | null | undefined): boolean {
  const clean = String(productName || '').trim();
  if (!clean) return false;
  return DISCONTINUED_PRODUCT_PATTERNS.some((item) => item.pattern.test(clean));
}

const PRODUCT_ALIAS_RULES: ReadonlyArray<{ match: RegExp; canonicalName: string; canonicalId: string }> = [
  { match: /indomie\s*(\(\s*indomie\s*geprek\s*\)|geprek)/i, canonicalId: 'prod-indomie-geprek', canonicalName: 'Indomie Geprek' },
  { match: /sambal\s*bawang/i, canonicalId: 'prod-sambal-bawang', canonicalName: 'Sambal Bawang' },
  { match: /sambal\s*mattah|sambal\s*matah/i, canonicalId: 'prod-sambal-matah', canonicalName: 'Sambal Matah' },
  { match: /\b(bayam\s*krispi|spinach)\b/i, canonicalId: 'prod-bayam-krispi', canonicalName: 'Bayam Krispi (Spinach)' },
  { match: /teh\s*\(\s*(8\s*lt|racikan\s*8\s*liter.*)\s*\)/i, canonicalId: 'prod-teh-8lt', canonicalName: 'Teh (Racikan 8 Liter)' },
  { match: /nasi\s*4\s*cup/i, canonicalId: 'prod-nasi-4cup', canonicalName: 'Nasi 4 Cup' },
];

export function normalizeCanonicalProductName(rawName: string | null | undefined): {
  canonicalId: string | null;
  canonicalName: string;
} {
  const clean = String(rawName || '').trim().replace(/\s+/g, ' ');
  if (!clean) return { canonicalId: null, canonicalName: '' };
  for (const rule of PRODUCT_ALIAS_RULES) {
    if (rule.match.test(clean)) {
      return { canonicalId: rule.canonicalId, canonicalName: rule.canonicalName };
    }
  }
  return { canonicalId: null, canonicalName: clean };
}

export function getActiveMasterProducts(
  products: OnboardingProductItem[] = HARA_ONBOARDING_PRODUCTS_MASTER
): OnboardingProductItem[] {
  return (Array.isArray(products) ? products : []).filter(
    (p) => p && !isDiscontinuedProduct(p.nama)
  );
}

export function auditSopCatalogAlignment(bankSopList: BankSOP[]): SopCatalogAuditReport {
  const safeSop = Array.isArray(bankSopList) ? bankSopList : [];
  const mappedSopCodes = new Set(ONBOARDING_PRODUCT_SOP_MAP.map((m) => m.sopKode));
  const sopByCode = new Map<string, BankSOP>();
  for (const s of safeSop) {
    if (s?.kode_sop) {
      sopByCode.set(String(s.kode_sop).trim(), s);
    }
  }

  const unmappedProductSops: UnmappedBankSopProduct[] = [];
  for (const cand of KNOWN_PRODUCT_SOP_CANDIDATES) {
    const legacyTypoCode = cand.kode.replace('Penyajian', 'Penyejian');
    const found = sopByCode.get(cand.kode) || sopByCode.get(legacyTypoCode);
    if (found && !mappedSopCodes.has(cand.kode) && !mappedSopCodes.has(legacyTypoCode)) {
      unmappedProductSops.push({
        kode_sop: cand.kode,
        judul_sop: found.judul_sop || cand.kode,
        kategori: found.kategori || found.divisi || 'Kitchen',
        effectiveDate: found.created_at ? String(found.created_at).slice(0, 10) : undefined,
        reason: cand.reason,
      });
    }
  }

  const latestRevisions = safeSop
    .filter((s) => s?.status_aktif !== 'Nonaktif' && /^SOP-/i.test(String(s?.kode_sop || '')))
    .map((s) => ({
      kode_sop: String(s.kode_sop),
      judul_sop: String(s.judul_sop || s.kode_sop),
      effectiveDate: String(s.created_at || '').slice(0, 10) || '—',
    }))
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate));

  return {
    totalMasterProducts: HARA_ONBOARDING_PRODUCTS_MASTER.length,
    totalBankSop: safeSop.length,
    totalMappedProducts: ONBOARDING_PRODUCT_SOP_MAP.length,
    detectedCodeGaps: detectProductCodeGaps(HARA_ONBOARDING_PRODUCTS_MASTER),
    latestRevisions,
    unmappedProductSops,
  };
}
