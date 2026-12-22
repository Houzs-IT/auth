import { describe, expect, it } from 'vitest';
import { REVOKE_TTL_SECONDS, passIsRevoked, revokeSession, revokeUser, sessionIdFor, type RevocationReader } from '../src/index.js';
import { MemoryStore, NOW, failingStore } from './helpers.js';

describe('sessionIdFor', () => {
  it('is the first 12 bytes of SHA-256 as hex', async () => {
    expect(await sessionIdFor('abc')).toBe('ba7816bf8f01cfea414140de');
  });
});

describe('revoking', () => {
  it('writes the ERP key names with the revoke time and a 9-hour expiry', async () => {
    const store = new MemoryStore();
    await revokeUser(store, 42, NOW);
    await revokeSession(store, 'abc', NOW);
    expect(Object.fromEntries(store.entries)).toEqual({
      'sess:revoked-uid:42': { value: String(NOW), expirationTtl: REVOKE_TTL_SECONDS },
      'sess:revoked-sid:abc': { value: String(NOW), expirationTtl: REVOKE_TTL_SECONDS },
    });
  });

  it('ignores a missing or failing store', async () => {
    await expect(revokeUser(null, 42, NOW)).resolves.toBeUndefined();
    await expect(revokeSession(failingStore, 'abc', NOW)).resolves.toBeUndefined();
  });
});

describe('passIsRevoked', () => {
  it('is true for a pass issued before its user or its session was revoked', async () => {
    const byUser = new MemoryStore();
    await revokeUser(byUser, 42, NOW);
    const bySession = new MemoryStore();
    await revokeSession(bySession, 'abc', NOW);
    expect(await passIsRevoked(byUser, 42, 'abc', NOW - 1)).toBe(true);
    expect(await passIsRevoked(bySession, 42, 'abc', NOW - 1)).toBe(true);
  });

  it('is false for a pass issued at or after the revoke, or for another user or session', async () => {
    const store = new MemoryStore();
    await revokeUser(store, 42, NOW);
    await revokeSession(store, 'abc', NOW);
    expect(await passIsRevoked(store, 42, 'abc', NOW)).toBe(false);
    expect(await passIsRevoked(store, 7, 'def', NOW - 1)).toBe(false);
  });

  it('skips the session check when there is no session id', async () => {
    const store = new MemoryStore();
    await revokeSession(store, 'abc', NOW);
    expect(await passIsRevoked(store, 42, null, NOW - 1)).toBe(false);
  });

  it('reads a store that can only get, and recording a sign-out needs one that can put', async () => {
    const store = new MemoryStore();
    await revokeUser(store, 42, NOW);
    const getOnly: RevocationReader = { get: (key) => store.get(key) };
    expect(await passIsRevoked(getOnly, 42, 'abc', NOW - 1)).toBe(true);
    // @ts-expect-error -- a get-only store cannot record a user's sign-out
    await revokeUser(getOnly, 7, NOW);
    // @ts-expect-error -- a get-only store cannot record a session's sign-out
    await revokeSession(getOnly, 'def', NOW);
    expect([...store.entries.keys()]).toEqual(['sess:revoked-uid:42']);
  });

  it('fails open when the store is missing or fails', async () => {
    expect(await passIsRevoked(null, 42, 'abc', NOW - 1)).toBe(false);
    expect(await passIsRevoked(failingStore, 42, 'abc', NOW - 1)).toBe(false);
  });
});
