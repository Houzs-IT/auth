/** The position groups of the ERP's position policy. */
export var PositionCohort;
(function (PositionCohort) {
    PositionCohort["GOD"] = "god";
    PositionCohort["FULL"] = "full";
    PositionCohort["RESTRICTED"] = "restricted";
    PositionCohort["SALES"] = "sales";
})(PositionCohort || (PositionCohort = {}));
/** The ERP's page-access levels, as `page_access` carries them. */
export var AccessLevel;
(function (AccessLevel) {
    AccessLevel["NONE"] = "none";
    AccessLevel["PARTIAL"] = "partial";
    AccessLevel["VIEW"] = "view";
    AccessLevel["EDIT"] = "edit";
    AccessLevel["FULL"] = "full";
})(AccessLevel || (AccessLevel = {}));
/** The capabilities a position can be given on top of its page access. */
export var PositionCapability;
(function (PositionCapability) {
    PositionCapability["DO_LOAD"] = "scm.do.load";
    PositionCapability["DO_DISPATCH"] = "scm.do.dispatch";
    PositionCapability["DO_REVERT"] = "scm.do.revert";
    PositionCapability["DO_PROBLEMS"] = "scm.do.problems";
    PositionCapability["INVOICE_ISSUE"] = "scm.invoice.issue";
    PositionCapability["GRN_POST"] = "scm.grn.post";
    PositionCapability["TRANSFER_ACKNOWLEDGE"] = "scm.transfer.acknowledge";
    PositionCapability["TRANSFER_ARRANGE_DELIVERY"] = "scm.transfer.arrange_delivery";
    PositionCapability["POS_TEAM_SALES_TOTAL"] = "pos.sales.teamTotal";
})(PositionCapability || (PositionCapability = {}));
const COHORTS_BY_NAME = new Map(Object.values(PositionCohort).map((cohort) => [cohort, cohort]));
const LEVELS_BY_NAME = new Map(Object.values(AccessLevel).map((level) => [level, level]));
const LEVEL_RANK = new Map([
    [AccessLevel.NONE, 0],
    [AccessLevel.PARTIAL, 1],
    [AccessLevel.VIEW, 1],
    [AccessLevel.EDIT, 2],
    [AccessLevel.FULL, 3],
]);
const SALES_POSITION = /^sales/i;
/** Parse a raw cohort name; `undefined` when it is not one. */
export function toPositionCohort(raw) {
    return raw === undefined ? undefined : COHORTS_BY_NAME.get(raw);
}
/** Parse a raw page-access level; `undefined` when it is not one. */
export function toAccessLevel(raw) {
    return raw === undefined ? undefined : LEVELS_BY_NAME.get(raw);
}
/** Order of the levels: none 0, partial and view 1, edit 2, full 3. Not a level counts as none. */
export function accessLevelRank(level) {
    return level === undefined ? 0 : (LEVEL_RANK.get(level) ?? 0);
}
/** True when `page_access[area]` is at least `required`. */
export function areaMeets(caller, area, required) {
    return accessLevelRank(toAccessLevel(caller.page_access?.[area])) >= accessLevelRank(required);
}
/** True for a `*` user. */
export function hasWildcard(caller) {
    return caller.permissions.includes('*');
}
/** Sales staff: the position policy's cohort when set, else a department containing "sales" or a position starting with "Sales". */
export function isSalesCohort(caller) {
    if (caller.position_policy)
        return toPositionCohort(caller.position_policy.cohort) === PositionCohort.SALES;
    if ((caller.department_name ?? '').toLowerCase().includes('sales'))
        return true;
    return SALES_POSITION.test((caller.position_name ?? '').trim());
}
/** Any SCM access: `*`, `scm.access`, or any `scm*` page not set to none. */
export function hasScmUmbrella(caller) {
    if (hasWildcard(caller) || caller.permissions.includes('scm.access'))
        return true;
    return Object.entries(caller.page_access ?? {}).some(([area, level]) => area.startsWith('scm') && toAccessLevel(level) !== AccessLevel.NONE);
}
/** True for `scm.finance` and the areas under it. */
export function isScmFinanceArea(area) {
    return area === 'scm.finance' || area.startsWith('scm.finance.');
}
/** Whether the SCM page matrix applies to `area` for this user (HC-0305): all of SCM when configured, or only finance when only finance is. */
export function scmAreaEnforced(caller, area) {
    if (caller.scm_l2_configured)
        return true;
    return caller.scm_finance_configured && isScmFinanceArea(area);
}
/** True for a `*` user or a position given `capability`. */
export function hasPositionCapability(caller, capability) {
    return hasWildcard(caller) || (caller.position_capabilities ?? []).includes(capability);
}
