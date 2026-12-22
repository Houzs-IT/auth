import { describe, expect, it } from 'vitest';
import { PassRefusal, checkPass, revokeSession, revokeUser, sessionIdFor, type PassCheck } from '../src/index.js';
import { LOGIN_TOKEN, MemoryStore, NOW, SIGNING_KEY, signRaw } from './helpers.js';

async function pass(extra: Record<string, unknown>): Promise<string> {
  return signRaw({ v: 6, uid: 42, sid: await sessionIdFor(LOGIN_TOKEN), iat: NOW - 60_000, exp: NOW + 3_600_000, companies: [1], ...extra }, SIGNING_KEY);
}

async function check(token: string, overrides: Partial<PassCheck>) {
  return checkPass({ pass: token, loginToken: LOGIN_TOKEN, signingKey: SIGNING_KEY, revocations: new MemoryStore(), nowMs: NOW, minVersion: 6, ...overrides });
}

describe('checkPass', () => {
  it('accepts a current pass for its own login token and returns every claim', async () => {
    const verdict = await check(await pass({}), {});
    expect(verdict.ok && verdict.claims).toMatchObject({ v: 6, uid: 42, companies: [1] });
  });

  it('accepts a newer version and refuses an older one', async () => {
    expect((await check(await pass({ v: 9 }), {})).ok).toBe(true);
    expect(await check(await pass({ v: 5 }), {})).toEqual({ ok: false, reason: PassRefusal.OLD_VERSION });
    expect(await check(await pass({ v: '6' }), {})).toEqual({ ok: false, reason: PassRefusal.OLD_VERSION });
  });

  it.each([
    ['a user id that is not an integer', { uid: '42' }],
    ['no session id', { sid: null }],
    ['no issue time', { iat: undefined }],
  ])('refuses a pass with %s', async (_label, extra) => {
    expect(await check(await pass(extra), {})).toEqual({ ok: false, reason: PassRefusal.MALFORMED });
  });

  it('passes a token refusal through', async () => {
    expect(await check(await pass({}), { nowMs: NOW + 3_600_000 })).toEqual({ ok: false, reason: PassRefusal.EXPIRED });
  });

  it('refuses a pass sent with another login token', async () => {
    expect(await check(await pass({}), { loginToken: 'someone-elses-token' })).toEqual({ ok: false, reason: PassRefusal.WRONG_SESSION });
  });

  it('refuses a request with no pass or no login token', async () => {
    expect(await check('', {})).toEqual({ ok: false, reason: PassRefusal.NO_PASS });
    expect(await check(await pass({}), { loginToken: '' })).toEqual({ ok: false, reason: PassRefusal.NO_TOKEN });
  });

  it('refuses a pass issued before its user or session was signed out, and accepts one issued after', async () => {
    const byUser = new MemoryStore();
    await revokeUser(byUser, 42, NOW - 1_000);
    const bySession = new MemoryStore();
    await revokeSession(bySession, await sessionIdFor(LOGIN_TOKEN), NOW - 1_000);
    const earlier = new MemoryStore();
    await revokeUser(earlier, 42, NOW - 120_000);
    expect(await check(await pass({}), { revocations: byUser })).toEqual({ ok: false, reason: PassRefusal.REVOKED });
    expect(await check(await pass({}), { revocations: bySession })).toEqual({ ok: false, reason: PassRefusal.REVOKED });
    expect((await check(await pass({}), { revocations: earlier })).ok).toBe(true);
  });
});
