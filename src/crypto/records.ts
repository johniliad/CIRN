import { hex, randomBytes } from '@/crypto/bytes';
import { utf8 } from '@/crypto/bytes';

export interface EncryptedRecord {
  readonly id: string;
  readonly vaultId: string;
  readonly schemaVersion: number;
  readonly iv: string;
  readonly ciphertext: string;
}

function associatedData(record: Pick<EncryptedRecord, 'id' | 'vaultId' | 'schemaVersion'>): ArrayBuffer {
  return utf8(`${record.vaultId}:${record.id}:${record.schemaVersion}`).buffer as ArrayBuffer;
}

export async function encryptRecord(key: CryptoKey, vaultId: string, id: string, schemaVersion: number, plaintext: Uint8Array): Promise<EncryptedRecord> {
  if (!id.trim() || !vaultId.trim()) throw new Error('Encrypted record requires vault and record identifiers.');
  const iv = randomBytes(12);
  const ciphertext = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv.buffer as ArrayBuffer, additionalData: associatedData({ id, vaultId, schemaVersion }) }, key, plaintext.buffer as ArrayBuffer);
  return { id, vaultId, schemaVersion, iv: hex(iv), ciphertext: hex(new Uint8Array(ciphertext)) };
}

export async function decryptRecord(key: CryptoKey, record: EncryptedRecord): Promise<Uint8Array> {
  const iv = new Uint8Array(record.iv.match(/../g)?.map((byte) => Number.parseInt(byte, 16)) ?? []);
  const ciphertext = new Uint8Array(record.ciphertext.match(/../g)?.map((byte) => Number.parseInt(byte, 16)) ?? []);
  const plaintext = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv.buffer as ArrayBuffer, additionalData: associatedData(record) }, key, ciphertext.buffer as ArrayBuffer);
  return new Uint8Array(plaintext);
}
