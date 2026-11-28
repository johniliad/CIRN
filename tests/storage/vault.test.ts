import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { utf8 } from '@/crypto/bytes';
import { decryptRecord, encryptRecord } from '@/crypto/records';
import { createVault, lockVault, unlockVault } from '@/storage/vault';

const passphrase = 'correct horse battery staple';

describe('encrypted vault records', () => {
  it('unlocks with the correct passphrase and rejects a wrong passphrase', async () => {
    const { vaultId } = await createVault(passphrase);
    lockVault(vaultId);
    await expect(unlockVault(vaultId, 'wrong wrong wrong wrong')).rejects.toThrow();
    const key = await unlockVault(vaultId, passphrase);
    expect(key.type).toBe('secret');
    expect(key.extractable).toBe(false);
  }, 20_000);

  it('detects ciphertext tampering through authenticated encryption', async () => {
    const { key, vaultId } = await createVault(passphrase);
    const record = await encryptRecord(key, vaultId, 'record-1', 1, utf8('sensitive incident material'));
    const tampered = { ...record, ciphertext: `${record.ciphertext.slice(0, -2)}${record.ciphertext.endsWith('00') ? '01' : '00'}` };
    await expect(decryptRecord(key, tampered)).rejects.toThrow();
    expect(new TextDecoder().decode(await decryptRecord(key, record))).toBe('sensitive incident material');
  }, 20_000);
});
