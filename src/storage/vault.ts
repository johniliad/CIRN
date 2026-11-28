import { newId } from '@/app/ids';
import { generateVaultKey, rewrapVaultKey, unwrapVaultKey, wrapVaultKey, type WrappedVaultKey } from '@/crypto/keys';
import type { EncryptedRecord } from '@/crypto/records';
import { openCirnDb, type StoredVault } from '@/storage/db';

const activeKeys = new Map<string, CryptoKey>();
const DEFAULT_ITERATIONS = 260_000;

async function nonextractableCopy(key: CryptoKey): Promise<CryptoKey> {
  const raw = new Uint8Array(await globalThis.crypto.subtle.exportKey('raw', key));
  try {
    return await globalThis.crypto.subtle.importKey('raw', raw.buffer as ArrayBuffer, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  } finally {
    raw.fill(0);
  }
}

export async function createVault(passphrase: string, namespace: 'LIVE' | 'TRAINING' = 'LIVE'): Promise<{ vaultId: string; key: CryptoKey }> {
  const vaultId = newId();
  const generated = await generateVaultKey();
  const wrapped = await wrapVaultKey(generated, passphrase, DEFAULT_ITERATIONS);
  const now = new Date().toISOString();
  const db = await openCirnDb();
  await db.vaults.add({ id: vaultId, namespace, wrappedKey: wrapped, createdAt: now, updatedAt: now });
  const key = await nonextractableCopy(generated);
  activeKeys.set(vaultId, key);
  return { vaultId, key };
}

export async function createTrainingVault(passphrase: string): Promise<{ vaultId: string; key: CryptoKey }> {
  return createVault(passphrase, 'TRAINING');
}

export async function unlockVault(vaultId: string, passphrase: string): Promise<CryptoKey> {
  const db = await openCirnDb();
  const vault = await db.vaults.get(vaultId);
  if (!vault) throw new Error('Vault not found.');
  const key = await unwrapVaultKey(vault.wrappedKey, passphrase);
  activeKeys.set(vaultId, key);
  return key;
}

export function lockVault(vaultId: string): void {
  activeKeys.delete(vaultId);
}

export function unlockedKey(vaultId: string): CryptoKey | undefined {
  return activeKeys.get(vaultId);
}

export function vaultIdForKey(key: CryptoKey): string | undefined {
  for (const [vaultId, activeKey] of activeKeys) if (activeKey === key) return vaultId;
  return undefined;
}

export async function changeVaultPassphrase(vaultId: string, key: CryptoKey, newPassphrase: string): Promise<void> {
  const db = await openCirnDb();
  const vault = await db.vaults.get(vaultId);
  if (!vault) throw new Error('Vault not found.');
  const wrappedKey = await wrapVaultKey(key, newPassphrase, DEFAULT_ITERATIONS);
  await db.vaults.update(vaultId, { wrappedKey, updatedAt: new Date().toISOString() });
}

export async function changeVaultPassphraseWithCurrent(vaultId: string, currentPassphrase: string, newPassphrase: string): Promise<void> {
  const db = await openCirnDb();
  const vault = await db.vaults.get(vaultId);
  if (!vault) throw new Error('Vault not found.');
  const wrappedKey: WrappedVaultKey = await rewrapVaultKey(vault.wrappedKey, currentPassphrase, newPassphrase, DEFAULT_ITERATIONS);
  await db.vaults.update(vaultId, { wrappedKey, updatedAt: new Date().toISOString() });
}

export async function saveEncryptedRecord(record: EncryptedRecord): Promise<void> {
  const db = await openCirnDb();
  await db.records.put(record);
}

export async function listVaults(): Promise<readonly StoredVault[]> {
  const db = await openCirnDb();
  return db.vaults.toArray();
}
