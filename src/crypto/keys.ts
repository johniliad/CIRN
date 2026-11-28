import { fromHex, hex, randomBytes, utf8 } from '@/crypto/bytes';

export interface WrappedVaultKey {
  readonly algorithm: 'AES-GCM';
  readonly kdf: 'PBKDF2-SHA-256';
  readonly salt: string;
  readonly iterations: number;
  readonly iv: string;
  readonly ciphertext: string;
  readonly version: number;
}

const MIN_ITERATIONS = 210_000;

function assertPassphrase(passphrase: string): void {
  if (passphrase.length < 12) throw new Error('Vault passphrase must contain at least 12 characters.');
}

async function deriveKek(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const material = await globalThis.crypto.subtle.importKey('raw', utf8(passphrase).buffer as ArrayBuffer, 'PBKDF2', false, ['deriveKey']);
  return globalThis.crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt.buffer as ArrayBuffer, iterations }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export function generateVaultKey(): Promise<CryptoKey> {
  return globalThis.crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function wrapVaultKey(key: CryptoKey, passphrase: string, iterations: number): Promise<WrappedVaultKey> {
  assertPassphrase(passphrase);
  if (!Number.isInteger(iterations) || iterations < MIN_ITERATIONS) throw new Error(`PBKDF2 iterations must be at least ${MIN_ITERATIONS}.`);
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const kek = await deriveKek(passphrase, salt, iterations);
  const raw = new Uint8Array(await globalThis.crypto.subtle.exportKey('raw', key));
  const ciphertext = new Uint8Array(await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv.buffer as ArrayBuffer }, kek, raw.buffer as ArrayBuffer));
  raw.fill(0);
  return { algorithm: 'AES-GCM', kdf: 'PBKDF2-SHA-256', salt: hex(salt), iterations, iv: hex(iv), ciphertext: hex(ciphertext), version: 1 };
}

async function unwrapVaultKeyMaterial(wrapped: WrappedVaultKey, passphrase: string): Promise<Uint8Array> {
  if (wrapped.algorithm !== 'AES-GCM' || wrapped.kdf !== 'PBKDF2-SHA-256' || wrapped.version !== 1) throw new Error('Unsupported wrapped vault key format.');
  const kek = await deriveKek(passphrase, fromHex(wrapped.salt), wrapped.iterations);
  const plaintext = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromHex(wrapped.iv).buffer as ArrayBuffer }, kek, fromHex(wrapped.ciphertext).buffer as ArrayBuffer);
  return new Uint8Array(plaintext);
}

export async function unwrapVaultKey(wrapped: WrappedVaultKey, passphrase: string): Promise<CryptoKey> {
  const raw = await unwrapVaultKeyMaterial(wrapped, passphrase);
  try {
    return await globalThis.crypto.subtle.importKey('raw', raw.buffer as ArrayBuffer, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  } finally {
    raw.fill(0);
  }
}

export async function rewrapVaultKey(wrapped: WrappedVaultKey, currentPassphrase: string, newPassphrase: string, iterations: number): Promise<WrappedVaultKey> {
  const raw = await unwrapVaultKeyMaterial(wrapped, currentPassphrase);
  try {
    const key = await globalThis.crypto.subtle.importKey('raw', raw.buffer as ArrayBuffer, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    return await wrapVaultKey(key, newPassphrase, iterations);
  } finally {
    raw.fill(0);
  }
}
