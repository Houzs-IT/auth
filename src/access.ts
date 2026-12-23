/** The position groups of the ERP's position policy. */
export enum PositionCohort {
  GOD = 'god',
  FULL = 'full',
  RESTRICTED = 'restricted',
  SALES = 'sales',
}

/** The ERP's page-access levels, as `page_access` carries them. */
export enum AccessLevel {
  NONE = 'none',
  PARTIAL = 'partial',
  VIEW = 'view',
  EDIT = 'edit',
  FULL = 'full',
}

/** The capabilities a position can be given on top of its page access. */
export enum PositionCapability {
  DO_LOAD = 'scm.do.load',
  DO_DISPATCH = 'scm.do.dispatch',
  DO_REVERT = 'scm.do.revert',
  DO_PROBLEMS = 'scm.do.problems',
  DO_COURIER_VIEW = 'scm.do.courier_view',
  DO_COURIER_MANAGE = 'scm.do.courier_manage',
  INVOICE_ISSUE = 'scm.invoice.issue',
  GRN_POST = 'scm.grn.post',
  TRANSFER_ACKNOWLEDGE = 'scm.transfer.acknowledge',
  TRANSFER_ARRANGE_DELIVERY = 'scm.transfer.arrange_delivery',
  POS_TEAM_SALES_TOTAL = 'pos.sales.teamTotal',
}

/** The fields of a signed-in user that the cohort check reads. */
export interface CohortCaller {
  readonly position_name?: string | null;
  readonly department_name?: string | null;
  readonly position_policy?: { readonly cohort: string } | null;
}

/** The fields of a signed-in user that the permission checks read. */
export interface PermissionCaller {
  readonly permissions: readonly string[];
}

/** The fields of a signed-in user that the SCM checks read. */
export interface ScmCaller extends PermissionCaller {
  readonly page_access?: Readonly<Record<string, string>>;
}

/** Whether the SCM page matrix is switched on for this user's position (HC-0305). */
export interface ScmMatrixCaller {
  readonly scm_l2_configured: boolean;
  readonly scm_finance_configured: boolean;
}

/** The fields of a signed-in user that the capability check reads. */
export interface CapabilityCaller extends PermissionCaller {
  readonly position_capabilities?: readonly string[] | null;
}

const COHORTS_BY_NAME: ReadonlyMap<string, PositionCohort> = new Map(Object.values(PositionCohort).map((cohort) => [cohort, cohort]));
const LEVELS_BY_NAME: ReadonlyMap<string, AccessLevel> = new Map(Object.values(AccessLevel).map((level) => [level, level]));
const LEVEL_RANK: ReadonlyMap<AccessLevel, number> = new Map([
  [AccessLevel.NONE, 0],
  [AccessLevel.PARTIAL, 1],
  [AccessLevel.VIEW, 1],
  [AccessLevel.EDIT, 2],
  [AccessLevel.FULL, 3],
]);
const SALES_POSITION = /^sales/i;

/** Parse a raw cohort name; `undefined` when it is not one. */
export function toPositionCohort(raw: string | undefined): PositionCohort | undefined {
  return raw === undefined ? undefined : COHORTS_BY_NAME.get(raw);
}

/** Parse a raw page-access level; `undefined` when it is not one. */
export function toAccessLevel(raw: string | undefined): AccessLevel | undefined {
  return raw === undefined ? undefined : LEVELS_BY_NAME.get(raw);
}

/** Order of the levels: none 0, partial and view 1, edit 2, full 3. Not a level counts as none. */
export function accessLevelRank(level: AccessLevel | undefined): number {
  return level === undefined ? 0 : (LEVEL_RANK.get(level) ?? 0);
}

/** True when `page_access[area]` is at least `required`. */
export function areaMeets(caller: ScmCaller, area: string, required: AccessLevel): boolean {
  return accessLevelRank(toAccessLevel(caller.page_access?.[area])) >= accessLevelRank(required);
}

/** True for a `*` user. */
export function hasWildcard(caller: PermissionCaller): boolean {
  return caller.permissions.includes('*');
}

/** Sales staff: the position policy's cohort when set, else a department containing "sales" or a position starting with "Sales". */
export function isSalesCohort(caller: CohortCaller): boolean {
  if (caller.position_policy) return toPositionCohort(caller.position_policy.cohort) === PositionCohort.SALES;
  if ((caller.department_name ?? '').toLowerCase().includes('sales')) return true;
  return SALES_POSITION.test((caller.position_name ?? '').trim());
}

/** Any SCM access: `*`, `scm.access`, or any `scm*` page not set to none. */
export function hasScmUmbrella(caller: ScmCaller): boolean {
  if (hasWildcard(caller) || caller.permissions.includes('scm.access')) return true;
  return Object.entries(caller.page_access ?? {}).some(([area, level]) => area.startsWith('scm') && toAccessLevel(level) !== AccessLevel.NONE);
}

/** True for `scm.finance` and the areas under it. */
export function isScmFinanceArea(area: string): boolean {
  return area === 'scm.finance' || area.startsWith('scm.finance.');
}

/** Whether the SCM page matrix applies to `area` for this user (HC-0305): all of SCM when configured, or only finance when only finance is. */
export function scmAreaEnforced(caller: ScmMatrixCaller, area: string): boolean {
  if (caller.scm_l2_configured) return true;
  return caller.scm_finance_configured && isScmFinanceArea(area);
}

/** True for a `*` user or a position given `capability`. */
export function hasPositionCapability(caller: CapabilityCaller, capability: PositionCapability): boolean {
  return hasWildcard(caller) || (caller.position_capabilities ?? []).includes(capability);
}
