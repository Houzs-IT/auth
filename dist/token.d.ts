import { PassRefusal } from './refusals.js';
/** The prefix of every signed Houzs session token. */
export declare const SESSION_TOKEN_PREFIX = "hst1.";
/** The payload of a signed token: `exp` and `iat` in epoch milliseconds, then any fields the issuer adds. */
export interface SessionClaims {
    exp: number;
    iat?: number;
    [field: string]: unknown;
}
/** Why `verifySessionToken` refused a token. */
export type TokenRefusal = PassRefusal.NOT_SIGNED | PassRefusal.MALFORMED | PassRefusal.BAD_SIGNATURE | PassRefusal.EXPIRED;
/** The result of `verifySessionToken`. */
export type TokenVerdict = {
    ok: true;
    claims: SessionClaims;
} | {
    ok: false;
    reason: TokenRefusal;
};
/** Sign `claims` as `hst1.<payload>.<HMAC-SHA256>`, stamping `iat` with `nowMs`. Throws on an empty secret or an `exp` not after `nowMs`. */
export declare function signSessionToken(claims: SessionClaims, secret: string, nowMs: number): Promise<string>;
/** Check a token's signature and expiry. A token at its `exp` is expired. */
export declare function verifySessionToken(token: string, secret: string, nowMs: number): Promise<TokenVerdict>;
