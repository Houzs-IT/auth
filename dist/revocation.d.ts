/** The part of a Workers KV namespace the revocation list uses. */
export interface RevocationStore {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options: {
        expirationTtl: number;
    }): Promise<void>;
}
/** How long a revocation is kept: one pass lifetime plus an hour. */
export declare const REVOKE_TTL_SECONDS: number;
/** The session id of a login token: SHA-256, first 12 bytes as hex. */
export declare function sessionIdFor(loginToken: string): Promise<string>;
/** Revoke every pass of one session issued before `nowMs` (logout). Fails open: a store error is ignored. */
export declare function revokeSession(store: RevocationStore | null, sessionId: string, nowMs: number): Promise<void>;
/** Revoke every pass of one user issued before `nowMs` (role or access change). Fails open: a store error is ignored. */
export declare function revokeUser(store: RevocationStore | null, userId: number, nowMs: number): Promise<void>;
/** True when the pass was issued (`issuedAtMs`) before its user or its session was revoked. Fails open: no store or a store error means not revoked. */
export declare function passIsRevoked(store: RevocationStore | null, userId: number, sessionId: string | null, issuedAtMs: number): Promise<boolean>;
