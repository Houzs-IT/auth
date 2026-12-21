import { describe, expect, it } from 'vitest';
import { PassRefusal, signSessionToken, verifySessionToken } from '../src/index.js';
import { NOW, SIGNING_KEY, signRaw } from './helpers.js';

describe('signSessionToken', () => {
  it('signs a token that verifies, stamped with iat', async () => {
    const token = await signSessionToken({ exp: NOW + 1, uid: 7 }, SIGNING_KEY, NOW);
    expect(await verifySessionToken(token, SIGNING_KEY, NOW)).toEqual({ ok: true, claims: { exp: NOW + 1, uid: 7, iat: NOW } });
  });

  it('signs the same bytes as the ERP format: hst1.<payload>.<HMAC>', async () => {
    const token = await signSessionToken({ exp: NOW + 1 }, SIGNING_KEY, NOW);
    expect(token).toBe(await signRaw({ exp: NOW + 1, iat: NOW }, SIGNING_KEY));
  });

  it('refuses to sign with an empty secret, a missing exp or an exp already past', async () => {
    await expect(signSessionToken({ exp: NOW + 1 }, '', NOW)).rejects.toThrow('empty signing secret');
    await expect(signSessionToken({ exp: Number.NaN }, SIGNING_KEY, NOW)).rejects.toThrow('exp is required');
    await expect(signSessionToken({ exp: NOW }, SIGNING_KEY, NOW)).rejects.toThrow('already in the past');
  });
});

describe('verifySessionToken', () => {
  it('refuses a token signed with another key', async () => {
    const token = await signRaw({ exp: NOW + 1 }, 'some-other-key-of-enough-length');
    expect(await verifySessionToken(token, SIGNING_KEY, NOW)).toEqual({ ok: false, reason: PassRefusal.BAD_SIGNATURE });
  });

  it('refuses every token when the secret is empty', async () => {
    const token = await signRaw({ exp: NOW + 1 }, SIGNING_KEY);
    expect(await verifySessionToken(token, '', NOW)).toEqual({ ok: false, reason: PassRefusal.BAD_SIGNATURE });
  });

  it('refuses a token at its expiry time', async () => {
    expect(await verifySessionToken(await signRaw({ exp: NOW }, SIGNING_KEY), SIGNING_KEY, NOW)).toEqual({ ok: false, reason: PassRefusal.EXPIRED });
  });

  it.each([
    ['no expiry', { uid: 7 }],
    ['a payload that is not an object', [NOW + 1]],
  ])('refuses a token with %s', async (_label, payload) => {
    expect(await verifySessionToken(await signRaw(payload, SIGNING_KEY), SIGNING_KEY, NOW)).toEqual({ ok: false, reason: PassRefusal.MALFORMED });
  });

  it('refuses a token whose payload was changed after signing', async () => {
    const [prefix, , signature] = (await signRaw({ exp: NOW + 1, uid: 7 }, SIGNING_KEY)).split('.');
    const forged = btoa(JSON.stringify({ exp: NOW + 1, uid: 1 })).replace(/=+$/, '');
    expect(await verifySessionToken(`${String(prefix)}.${forged}.${String(signature)}`, SIGNING_KEY, NOW)).toEqual({ ok: false, reason: PassRefusal.BAD_SIGNATURE });
  });

  it.each([
    ['a plain login token', 'abc123', PassRefusal.NOT_SIGNED],
    ['an empty token', '', PassRefusal.NOT_SIGNED],
    ['no signature part', 'hst1.eyJ9', PassRefusal.MALFORMED],
    ['an empty signature', 'hst1.eyJ9.', PassRefusal.MALFORMED],
    ['a signature that is not base64', 'hst1.eyJ9.!!!', PassRefusal.MALFORMED],
  ])('refuses %s', async (_label, token, reason) => {
    expect(await verifySessionToken(token, SIGNING_KEY, NOW)).toEqual({ ok: false, reason });
  });
});
