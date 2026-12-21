import { PassRefusal } from './refusals.js';
import { passIsRevoked, sessionIdFor } from './revocation.js';
import { verifySessionToken } from './token.js';
/** Check a session pass: signed, not expired, version `minVersion` or newer, issued for this login token, and not revoked. */
export async function checkPass(input) {
    if (!input.pass)
        return { ok: false, reason: PassRefusal.NO_PASS };
    if (!input.loginToken)
        return { ok: false, reason: PassRefusal.NO_TOKEN };
    const token = await verifySessionToken(input.pass, input.signingKey, input.nowMs);
    if (!token.ok)
        return token;
    const { v, uid, sid, iat } = token.claims;
    if (typeof v !== 'number' || v < input.minVersion)
        return { ok: false, reason: PassRefusal.OLD_VERSION };
    if (!Number.isSafeInteger(uid) || typeof sid !== 'string' || typeof iat !== 'number')
        return { ok: false, reason: PassRefusal.MALFORMED };
    if (sid !== (await sessionIdFor(input.loginToken)))
        return { ok: false, reason: PassRefusal.WRONG_SESSION };
    const userId = uid;
    if (await passIsRevoked(input.revocations, userId, sid, iat))
        return { ok: false, reason: PassRefusal.REVOKED };
    return { ok: true, claims: { ...token.claims, v, uid: userId, sid, iat } };
}
