import type { RevocationStore } from '../src/index.js';

export const SIGNING_KEY = 'auth-test-only-signing-key-not-a-secret';
export const NOW = 1_800_000_000_000;
export const LOGIN_TOKEN = 'login-token-for-tests';

const encoder = new TextEncoder();

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function signRaw(payload: unknown, key: string): Promise<string> {
  const payloadPart = base64Url(encoder.encode(JSON.stringify(payload)));
  const cryptoKey = await crypto.subtle.importKey('raw', encoder.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(`hst1.${payloadPart}`)));
  return `hst1.${payloadPart}.${base64Url(signature)}`;
}

export class MemoryStore implements RevocationStore {
  readonly entries = new Map<string, { value: string; expirationTtl: number }>();

  get(key: string): Promise<string | null> {
    return Promise.resolve(this.entries.get(key)?.value ?? null);
  }

  put(key: string, value: string, options: { expirationTtl: number }): Promise<void> {
    this.entries.set(key, { value, expirationTtl: options.expirationTtl });
    return Promise.resolve();
  }
}

export const failingStore: RevocationStore = {
  get: () => Promise.reject(new Error('kv down')),
  put: () => Promise.reject(new Error('kv down')),
};
