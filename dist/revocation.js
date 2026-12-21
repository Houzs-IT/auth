/** How long a revocation is kept: one pass lifetime plus an hour. */
export const REVOKE_TTL_SECONDS = 9 * 60 * 60;
const sessionKey = (sessionId) => `sess:revoked-sid:${sessionId}`;
const userKey = (userId) => `sess:revoked-uid:${String(userId)}`;
/** The session id of a login token: SHA-256, first 12 bytes as hex. */
export async function sessionIdFor(loginToken) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(loginToken)));
    return Array.from(digest.subarray(0, 12), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
/** Revoke every pass of one session issued before `nowMs` (logout). Fails open: a store error is ignored. */
export async function revokeSession(store, sessionId, nowMs) {
    if (!store)
        return;
    try {
        await store.put(sessionKey(sessionId), String(nowMs), { expirationTtl: REVOKE_TTL_SECONDS });
    }
    catch {
        return;
    }
}
/** Revoke every pass of one user issued before `nowMs` (role or access change). Fails open: a store error is ignored. */
export async function revokeUser(store, userId, nowMs) {
    if (!store)
        return;
    try {
        await store.put(userKey(userId), String(nowMs), { expirationTtl: REVOKE_TTL_SECONDS });
    }
    catch {
        return;
    }
}
/** True when the pass was issued (`issuedAtMs`) before its user or its session was revoked. Fails open: no store or a store error means not revoked. */
export async function passIsRevoked(store, userId, sessionId, issuedAtMs) {
    if (!store)
        return false;
    try {
        const [userRevokedAt, sessionRevokedAt] = await Promise.all([
            store.get(userKey(userId)),
            sessionId ? store.get(sessionKey(sessionId)) : Promise.resolve(null),
        ]);
        const revokedAfterIssue = (stamp) => stamp !== null && Number(stamp) > 0 && issuedAtMs < Number(stamp);
        return revokedAfterIssue(userRevokedAt) || revokedAfterIssue(sessionRevokedAt);
    }
    catch {
        return false;
    }
}
