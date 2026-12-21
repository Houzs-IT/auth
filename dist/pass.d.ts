import { PassRefusal } from './refusals.js';
import { type RevocationStore } from './revocation.js';
import { type SessionClaims } from './token.js';
/** The fields every session pass carries, whatever its version. */
export interface PassCore extends SessionClaims {
    v: number;
    uid: number;
    sid: string;
    iat: number;
}
/** The input of `checkPass`. `minVersion` is the oldest pass version the caller can read. */
export interface PassCheck {
    pass: string;
    loginToken: string;
    signingKey: string;
    revocations: RevocationStore | null;
    nowMs: number;
    minVersion: number;
}
/** The result of `checkPass`. */
export type PassCheckVerdict = {
    ok: true;
    claims: PassCore;
} | {
    ok: false;
    reason: PassRefusal;
};
/** Check a session pass: signed, not expired, version `minVersion` or newer, issued for this login token, and not revoked. */
export declare function checkPass(input: PassCheck): Promise<PassCheckVerdict>;
