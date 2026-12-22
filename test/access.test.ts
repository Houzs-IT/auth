import { describe, expect, it } from 'vitest';
import {
  AccessLevel,
  PositionCapability,
  accessLevelRank,
  areaMeets,
  hasPositionCapability,
  hasScmUmbrella,
  isSalesCohort,
  scmAreaEnforced,
  toAccessLevel,
} from '../src/index.js';

describe('isSalesCohort', () => {
  it('follows the position policy when there is one, whatever the names say', () => {
    expect(isSalesCohort({ position_policy: { cohort: 'sales' }, department_name: 'Operations' })).toBe(true);
    expect(isSalesCohort({ position_policy: { cohort: 'full' }, department_name: 'Sales KL' })).toBe(false);
  });

  it('falls back to the department, then the position name', () => {
    expect(isSalesCohort({ position_policy: null, department_name: 'Sales KL', position_name: null })).toBe(true);
    expect(isSalesCohort({ department_name: null, position_name: '  Sales Director' })).toBe(true);
    expect(isSalesCohort({ department_name: 'Operations', position_name: 'Presales Engineer' })).toBe(false);
    expect(isSalesCohort({})).toBe(false);
  });
});

describe('hasScmUmbrella', () => {
  it('is true for *, scm.access, or any SCM page not set to none', () => {
    expect(hasScmUmbrella({ permissions: ['*'] })).toBe(true);
    expect(hasScmUmbrella({ permissions: ['scm.access'] })).toBe(true);
    expect(hasScmUmbrella({ permissions: [], page_access: { 'scm.inventory': 'view' } })).toBe(true);
  });

  it('is false with only none on SCM pages or only other pages', () => {
    expect(hasScmUmbrella({ permissions: [], page_access: { 'scm.inventory': 'none', 'hr.leave': 'edit' } })).toBe(false);
    expect(hasScmUmbrella({ permissions: [] })).toBe(false);
  });
});

describe('scmAreaEnforced', () => {
  it('enforces all of SCM when configured, and only finance when only finance is', () => {
    expect(scmAreaEnforced({ scm_l2_configured: true, scm_finance_configured: false }, 'scm.sales.delivery')).toBe(true);
    expect(scmAreaEnforced({ scm_l2_configured: false, scm_finance_configured: true }, 'scm.finance.payables')).toBe(true);
    expect(scmAreaEnforced({ scm_l2_configured: false, scm_finance_configured: true }, 'scm.financer')).toBe(false);
    expect(scmAreaEnforced({ scm_l2_configured: false, scm_finance_configured: false }, 'scm.finance')).toBe(false);
  });
});

describe('page access levels', () => {
  it('ranks none < partial = view < edit < full, and an unknown level as none', () => {
    expect([AccessLevel.NONE, AccessLevel.PARTIAL, AccessLevel.VIEW, AccessLevel.EDIT, AccessLevel.FULL].map(accessLevelRank)).toEqual([0, 1, 1, 2, 3]);
    expect(toAccessLevel('owner')).toBeUndefined();
    expect(accessLevelRank(toAccessLevel('owner'))).toBe(0);
  });

  it('checks one area against a required level', () => {
    const caller = { permissions: [], page_access: { 'scm.sales.delivery': 'edit' } };
    expect(areaMeets(caller, 'scm.sales.delivery', AccessLevel.VIEW)).toBe(true);
    expect(areaMeets(caller, 'scm.sales.delivery', AccessLevel.FULL)).toBe(false);
    expect(areaMeets(caller, 'scm.sales.orders', AccessLevel.VIEW)).toBe(false);
  });
});

describe('hasPositionCapability', () => {
  it('is true for * or a position given the capability', () => {
    expect(hasPositionCapability({ permissions: ['*'] }, PositionCapability.DO_LOAD)).toBe(true);
    expect(hasPositionCapability({ permissions: [], position_capabilities: ['scm.do.load'] }, PositionCapability.DO_LOAD)).toBe(true);
    expect(hasPositionCapability({ permissions: [], position_capabilities: null }, PositionCapability.DO_LOAD)).toBe(false);
  });

  it.each([
    [PositionCapability.DO_COURIER_VIEW, 'scm.do.courier_view'],
    [PositionCapability.DO_COURIER_MANAGE, 'scm.do.courier_manage'],
  ])('knows the courier capability %s by its ERP key, and only that key grants it', (capability, key) => {
    expect(hasPositionCapability({ permissions: [], position_capabilities: [key] }, capability)).toBe(true);
    expect(hasPositionCapability({ permissions: [], position_capabilities: ['scm.do.load', 'scm.do.dispatch'] }, capability)).toBe(false);
  });
});
