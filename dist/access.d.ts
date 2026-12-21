/** The position groups of the ERP's position policy. */
export declare enum PositionCohort {
    GOD = "god",
    FULL = "full",
    RESTRICTED = "restricted",
    SALES = "sales"
}
/** The ERP's page-access levels, as `page_access` carries them. */
export declare enum AccessLevel {
    NONE = "none",
    PARTIAL = "partial",
    VIEW = "view",
    EDIT = "edit",
    FULL = "full"
}
/** The capabilities a position can be given on top of its page access. */
export declare enum PositionCapability {
    DO_LOAD = "scm.do.load",
    DO_DISPATCH = "scm.do.dispatch",
    DO_REVERT = "scm.do.revert",
    DO_PROBLEMS = "scm.do.problems",
    INVOICE_ISSUE = "scm.invoice.issue",
    GRN_POST = "scm.grn.post",
    TRANSFER_ACKNOWLEDGE = "scm.transfer.acknowledge",
    TRANSFER_ARRANGE_DELIVERY = "scm.transfer.arrange_delivery",
    POS_TEAM_SALES_TOTAL = "pos.sales.teamTotal"
}
/** The fields of a signed-in user that the cohort check reads. */
export interface CohortCaller {
    readonly position_name?: string | null;
    readonly department_name?: string | null;
    readonly position_policy?: {
        readonly cohort: string;
    } | null;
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
/** Parse a raw cohort name; `undefined` when it is not one. */
export declare function toPositionCohort(raw: string | undefined): PositionCohort | undefined;
/** Parse a raw page-access level; `undefined` when it is not one. */
export declare function toAccessLevel(raw: string | undefined): AccessLevel | undefined;
/** Order of the levels: none 0, partial and view 1, edit 2, full 3. Not a level counts as none. */
export declare function accessLevelRank(level: AccessLevel | undefined): number;
/** True when `page_access[area]` is at least `required`. */
export declare function areaMeets(caller: ScmCaller, area: string, required: AccessLevel): boolean;
/** True for a `*` user. */
export declare function hasWildcard(caller: PermissionCaller): boolean;
/** Sales staff: the position policy's cohort when set, else a department containing "sales" or a position starting with "Sales". */
export declare function isSalesCohort(caller: CohortCaller): boolean;
/** Any SCM access: `*`, `scm.access`, or any `scm*` page not set to none. */
export declare function hasScmUmbrella(caller: ScmCaller): boolean;
/** True for `scm.finance` and the areas under it. */
export declare function isScmFinanceArea(area: string): boolean;
/** Whether the SCM page matrix applies to `area` for this user (HC-0305): all of SCM when configured, or only finance when only finance is. */
export declare function scmAreaEnforced(caller: ScmMatrixCaller, area: string): boolean;
/** True for a `*` user or a position given `capability`. */
export declare function hasPositionCapability(caller: CapabilityCaller, capability: PositionCapability): boolean;
