/** The sign-out list for a system that only checks passes: it can read the list, never write it. */
export interface RevocationReader {
  get(key: string): Promise<string | null>;
}

/** The sign-out list for the system that owns sign-in (the ERP), which also records sign-outs. */
export interface RevocationStore extends RevocationReader {
  put(key: string, value: string, options: { expirationTtl: number }): Promise<void>;
}

/** How long a revocation is kept: one pass lifetime plus an hour. */
export const REVOKE_TTL_SECONDS = 9 * 60 * 60;

const sessionKey = (sessionId: string) => `sess:revoked-sid:${sessionId}`;
const userKey = (userId: number) => `sess:revoked-uid:${String(userId)}`;

/** The session id of a login token: SHA-256, first 12 bytes as hex. */
export async function sessionIdFor(loginToken: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(loginToken)));
  return Array.from(digest.subarray(0, 12), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Revoke every pass of one session issued before `nowMs` (logout). Fails open: a store error is ignored. */
export async function revokeSession(store: RevocationStore | null, sessionId: string, nowMs: number): Promise<void> {
  if (!store) return;
  try {
    await store.put(sessionKey(sessionId), String(nowMs), { expirationTtl: REVOKE_TTL_SECONDS });
  } catch {
    return;
  }
}

/** Revoke every pass of one user issued before `nowMs` (role or access change). Fails open: a store error is ignored. */
export async function revokeUser(store: RevocationStore | null, userId: number, nowMs: number): Promise<void> {
  if (!store) return;
  try {
    await store.put(userKey(userId), String(nowMs), { expirationTtl: REVOKE_TTL_SECONDS });
  } catch {
    return;
  }
}

/** True when the pass was issued (`issuedAtMs`) before its user or its session was revoked. Fails open: no store or a store error means not revoked. */
export async function passIsRevoked(store: RevocationReader | null, userId: number, sessionId: string | null, issuedAtMs: number): Promise<boolean> {
  if (!store) return false;
  try {
    const [userRevokedAt, sessionRevokedAt] = await Promise.all([
      store.get(userKey(userId)),
      sessionId ? store.get(sessionKey(sessionId)) : Promise.resolve(null),
    ]);
    const revokedAfterIssue = (stamp: string | null) => stamp !== null && Number(stamp) > 0 && issuedAtMs < Number(stamp);
    return revokedAfterIssue(userRevokedAt) || revokedAfterIssue(sessionRevokedAt);
  } catch {
    return false;
  }
}
