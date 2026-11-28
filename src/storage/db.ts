import { Dexie, type EntityTable } from 'dexie';
import type { EncryptedRecord } from '@/crypto/records';
import type { WrappedVaultKey } from '@/crypto/keys';

export interface StoredVault {
  readonly id: string;
  readonly wrappedKey: WrappedVaultKey;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface StoredOutboxEvent {
  readonly id: string;
  readonly caseId: string;
  readonly payloadCiphertext: string;
  readonly createdAt: string;
  readonly promoted: boolean;
}

export class CirnDB extends Dexie {
  vaults!: EntityTable<StoredVault, 'id'>;
  records!: EntityTable<EncryptedRecord, 'id'>;
  outbox!: EntityTable<StoredOutboxEvent, 'id'>;

  constructor() {
    super('cirn-local-vault');
    this.version(1).stores({
      vaults: 'id',
      records: 'id,vaultId',
      outbox: 'id,caseId,createdAt,promoted',
    });
  }
}

export async function openCirnDb(): Promise<CirnDB> {
  const db = new CirnDB();
  await db.open();
  return db;
}

export async function detectStorageCapability(): Promise<{ indexedDb: boolean; persistent: boolean; estimatedFreeBytes: number | null }> {
  const indexedDb = typeof indexedDB !== 'undefined';
  if (!indexedDb) return { indexedDb: false, persistent: false, estimatedFreeBytes: null };
  let persistent = false;
  try {
    persistent = await navigator.storage?.persisted?.() ?? false;
    const estimate = await navigator.storage?.estimate?.();
    const estimatedFreeBytes = typeof estimate?.quota === 'number' && typeof estimate.usage === 'number' ? Math.max(0, estimate.quota - estimate.usage) : null;
    return { indexedDb: true, persistent, estimatedFreeBytes };
  } catch {
    return { indexedDb: true, persistent, estimatedFreeBytes: null };
  }
}
