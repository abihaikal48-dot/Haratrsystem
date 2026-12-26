import { describe, it, expect } from 'vitest';
import {
  ONBOARDING_PRODUCT_SOP_MAP,
  detectProductCodeGaps,
  auditSopCatalogAlignment,
} from '../src/lib/sopProductCatalog';
import { HARA_ONBOARDING_PRODUCTS_MASTER } from '../src/data/haraOnboardingProducts';
import { OFFICIAL_HARA_SOP_DATABASE } from '../src/lib/sopData';

describe('SOP Product Catalog Alignment', () => {
  it('maps every active onboarding product to a canonical SOP code', () => {
    expect(ONBOARDING_PRODUCT_SOP_MAP.length).toBe(HARA_ONBOARDING_PRODUCTS_MASTER.length);
    for (const item of ONBOARDING_PRODUCT_SOP_MAP) {
      expect(item.sopKode.length).toBeGreaterThan(0);
    }
  });

  it('detects existing sequence gaps in Day 2 Station 1 codes', () => {
    const gaps = detectProductCodeGaps(HARA_ONBOARDING_PRODUCTS_MASTER);
    expect(gaps).toContain('HC-D2-S1-06');
    expect(gaps).toContain('HC-D2-S1-07');
  });

  it('flags Saus Rendang (Feb 2026) as active in Bank SOP but unmapped to onboarding practice', () => {
    const report = auditSopCatalogAlignment(OFFICIAL_HARA_SOP_DATABASE);
    expect(report.totalMasterProducts).toBe(33);
    expect(report.unmappedProductSops.some((u) => u.kode_sop === 'SOP-PenyajianSausRendang-01')).toBe(true);
    expect(report.latestRevisions[0]?.kode_sop).toBe('SOP-SausAyoli-01');
  });
});
