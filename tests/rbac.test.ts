import { describe, it, expect } from 'vitest';
import {
  ALL_ACTIVE_STAFF_ROLES,
  ROLE_PERMISSIONS,
  canAccessOutlet,
  getScopedOutlets,
} from '../src/lib/rbac';

const SAMPLE_OUTLETS = [
  { id: 'out-1', kode_outlet: 'HC-GG', nama_outlet: 'Gito Gati' },
  { id: 'out-2', kode_outlet: 'HC-GL', nama_outlet: 'Glagahsari' },
  { id: 'out-3', kode_outlet: 'HC-PR', nama_outlet: 'Prambanan' },
];

describe('RBAC Fase 1: 7 Roles & Outlet Scoping', () => {
  it('supports all 7 active staff roles in ROLE_PERMISSIONS', () => {
    expect(ALL_ACTIVE_STAFF_ROLES).toHaveLength(7);
    for (const role of ALL_ACTIVE_STAFF_ROLES) {
      expect(ROLE_PERMISSIONS[role]).toBeDefined();
      expect(ROLE_PERMISSIONS[role].allowedTabs.length).toBeGreaterThan(0);
    }
  });

  it('restricts Area Supervisor to assigned_outlet_ids instead of all outlets', () => {
    expect(ROLE_PERMISSIONS['Area Supervisor'].canSwitchGlobalOutlet).toBe(false);

    const spv = {
      role: 'Area Supervisor',
      kode_outlet: 'Kantor Lempongsari',
      assigned_outlet_ids: ['HC-GG', 'HC-PR'],
    };

    expect(canAccessOutlet(spv, 'HC-GG')).toBe(true);
    expect(canAccessOutlet(spv, 'HC-PR')).toBe(true);
    expect(canAccessOutlet(spv, 'HC-GL')).toBe(false);

    const scoped = getScopedOutlets(spv, SAMPLE_OUTLETS);
    expect(scoped.map((o) => o.kode_outlet)).toEqual(['HC-GG', 'HC-PR']);

    // Unassigned Area Supervisor gets zero outlets rather than global leak
    const unassignedSpv = { role: 'Area Supervisor', assigned_outlet_ids: [] };
    expect(getScopedOutlets(unassignedSpv, SAMPLE_OUTLETS)).toEqual([]);
  });

  it('restricts Kepala Outlet strictly to their own outlet', () => {
    const ko = { role: 'Kepala Outlet', kode_outlet: 'HC-GL' };
    expect(canAccessOutlet(ko, 'HC-GL')).toBe(true);
    expect(canAccessOutlet(ko, 'HC-GG')).toBe(false);
    expect(getScopedOutlets(ko, SAMPLE_OUTLETS).map((o) => o.kode_outlet)).toEqual(['HC-GL']);
  });

  it('grants HQ roles full outlet visibility', () => {
    for (const role of ['Admin', 'Trainer', 'Onboarding', 'RnD', 'SPV Rekrutmen']) {
      expect(getScopedOutlets({ role }, SAMPLE_OUTLETS)).toHaveLength(3);
    }
  });
});
