import { PassRefusal } from './refusals.js';

/** The prefix of every signed Houzs session token. */
export const SESSION_TOKEN_PREFIX = 'hst1.';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** The payload of a signed token: `exp` and `iat` in epoch milliseconds, then any fields the issuer adds. */
export interface SessionClaims {
  exp: number;
  iat?: number;
  [field: string]: unknown;
}

/** Why `verifySessionToken` refused a token. */
export type TokenRefusal = PassRefusal.NOT_SIGNED | PassRefusal.MALFORMED | PassRefusal.BAD_SIGNATURE | PassRefusal.EXPIRED;

/** The result of `verifySessionToken`. */
export type TokenVerdict = { ok: true; claims: SessionClaims } | { ok: false; reason: TokenRefusal };

function base64UrlEncode(bytes: Uint8Array): string {
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(text: string): Uint8Array<ArrayBuffer> | null {
  try {
    const padding = text.length % 4 === 0 ? '' : '='.repeat(4 - (text.length % 4));
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/') + padding);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  if (!secret) throw new Error('session-token: empty signing secret');
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Sign `claims` as `hst1.<payload>.<HMAC-SHA256>`, stamping `iat` with `nowMs`. Throws on an empty secret or an `exp` not after `nowMs`. */
export async function signSessionToken(claims: SessionClaims, secret: string, nowMs: number): Promise<string> {
  if (!isFiniteNumber(claims.exp)) throw new Error('session-token: exp is required and must be a number');
  if (claims.exp <= nowMs) throw new Error('session-token: exp is already in the past');
  const signingInput = SESSION_TOKEN_PREFIX + base64UrlEncode(encoder.encode(JSON.stringify({ ...claims, iat: nowMs })));
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(signingInput)));
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

/** Check a token's signature and expiry. A token at its `exp` is expired. */
export async function verifySessionToken(token: string, secret: string, nowMs: number): Promise<TokenVerdict> {
  if (!token.startsWith(SESSION_TOKEN_PREFIX)) return { ok: false, reason: PassRefusal.NOT_SIGNED };
  const rest = token.slice(SESSION_TOKEN_PREFIX.length);
  const dot = rest.lastIndexOf('.');
  if (dot <= 0 || dot === rest.length - 1) return { ok: false, reason: PassRefusal.MALFORMED };
  const payloadPart = rest.slice(0, dot);
  const signature = base64UrlDecode(rest.slice(dot + 1));
  const payload = base64UrlDecode(payloadPart);
  if (!signature || !payload) return { ok: false, reason: PassRefusal.MALFORMED };

  let valid: boolean;
  try {
    valid = await crypto.subtle.verify('HMAC', await hmacKey(secret), signature, encoder.encode(SESSION_TOKEN_PREFIX + payloadPart));
  } catch {
    return { ok: false, reason: PassRefusal.BAD_SIGNATURE };
  }
  if (!valid) return { ok: false, reason: PassRefusal.BAD_SIGNATURE };

  let claims: unknown;
  try {
    claims = JSON.parse(decoder.decode(payload));
  } catch {
    return { ok: false, reason: PassRefusal.MALFORMED };
  }
  if (typeof claims !== 'object' || claims === null || Array.isArray(claims)) return { ok: false, reason: PassRefusal.MALFORMED };
  const exp = (claims as { exp?: unknown }).exp;
  if (!isFiniteNumber(exp)) return { ok: false, reason: PassRefusal.MALFORMED };
  if (nowMs >= exp) return { ok: false, reason: PassRefusal.EXPIRED };
  return { ok: true, claims: claims as SessionClaims };
}
