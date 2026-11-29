import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate';
import { EXPORT_FORMAT_VERSION, IMPORT_FILE_EXTENSION, MAX_IMPORT_BYTES, MAX_IMPORT_ENTRIES, SCHEMA_VERSION } from '@/app/constants';
import { CirnError } from '@/app/errors';
import { fromHex, hex, utf8, utf8Decode } from '@/crypto/bytes';
import { canonicalJson, sha256 } from '@/crypto/hash';
import { generatePackageKey, unwrapPackageKey, wrapPackageKey, type WrappedPackageKey } from '@/crypto/keys';
import type { CaseSnapshot } from '@/domain/types';
import { redactCase } from '@/export/redaction';

export interface ExportOptions {
  readonly profile: 'FULL' | 'EXECUTIVE' | 'REDACTED';
  readonly passphrase: string;
}

export interface ImportPreview {
  readonly formatVersion: number;
  readonly schemaVersion: number;
  readonly profile: string;
  readonly entryCount: number;
  readonly sizeBytes: number;
  readonly payloadSha256: string;
  readonly extension: string;
  readonly encrypted: true;
}

type ContainerMetadata = Omit<ImportPreview, 'entryCount' | 'sizeBytes' | 'extension' | 'encrypted'> & {
  readonly format: 'CIRN_PACKAGE';
  readonly wrappedKey: WrappedPackageKey;
  readonly iv: string;
  readonly mode: string;
  readonly caseId: string;
  readonly organizationId: string | null;
  readonly packId: string;
  readonly packVersion: string;
  readonly exportedAt: string;
};

function assertImportBounds(bytes: Uint8Array): void {
  if (bytes.length > MAX_IMPORT_BYTES) throw new CirnError('IMPORT_TOO_LARGE');
}

function readContainer(bytes: Uint8Array): { files: Record<string, Uint8Array>; metadata: ContainerMetadata; payload: Uint8Array } {
  assertImportBounds(bytes);
  let files: Record<string, Uint8Array>;
  let entryCount = 0;
  let uncompressedBytes = 0;
  try {
    files = unzipSync(bytes, {
      filter(file) {
        entryCount += 1;
        uncompressedBytes += file.originalSize;
        if (entryCount > MAX_IMPORT_ENTRIES || uncompressedBytes > MAX_IMPORT_BYTES) throw new CirnError('IMPORT_TOO_LARGE');
        if (![0, 8].includes(file.compression)) throw new CirnError('IMPORT_INVALID');
        if (file.name.includes('..') || file.name.startsWith('/') || /^[A-Za-z]:/u.test(file.name)) throw new CirnError('IMPORT_INVALID');
        return true;
      }
    });
  } catch (error) {
    if (error instanceof CirnError) throw error;
    throw new CirnError('IMPORT_INVALID', undefined, { cause: error });
  }
  if (!files['metadata.json'] || !files['payload.bin']) throw new CirnError('IMPORT_INVALID');
  let metadata: ContainerMetadata;
  try {
    metadata = JSON.parse(strFromU8(files['metadata.json'])) as ContainerMetadata;
  } catch (error) {
    throw new CirnError('IMPORT_INVALID', undefined, { cause: error });
  }
  if (metadata.format !== 'CIRN_PACKAGE' || metadata.formatVersion !== EXPORT_FORMAT_VERSION || metadata.schemaVersion !== SCHEMA_VERSION) throw new CirnError('IMPORT_INVALID');
  return { files, metadata, payload: files['payload.bin'] };
}

export async function exportCase(snapshot: CaseSnapshot, options: ExportOptions): Promise<Blob> {
  try {
    const exportKey = await generatePackageKey();
    const wrappedKey = await wrapPackageKey(exportKey, options.passphrase, 260_000);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = utf8(canonicalJson(redactCase(snapshot, options.profile)));
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv.buffer as ArrayBuffer }, exportKey, plaintext.buffer as ArrayBuffer));
    plaintext.fill(0);
    const metadata: ContainerMetadata = {
      format: 'CIRN_PACKAGE',
      formatVersion: EXPORT_FORMAT_VERSION,
      schemaVersion: SCHEMA_VERSION,
      profile: options.profile,
      payloadSha256: await sha256(ciphertext),
      wrappedKey,
      iv: hex(iv),
      mode: snapshot.incident.caseMode,
      caseId: snapshot.incident.id,
      organizationId: snapshot.incident.organizationId,
      packId: snapshot.incident.packId,
      packVersion: snapshot.incident.packVersion,
      exportedAt: new Date().toISOString()
    };
    const files = { 'metadata.json': strToU8(JSON.stringify(metadata, null, 2)), 'payload.bin': ciphertext };
    const zipped = zipSync(files, { level: 0 });
    return new Blob([zipped.buffer as ArrayBuffer], { type: 'application/vnd.cirn.package+zip' });
  } catch (error) {
    if (error instanceof CirnError) throw error;
    throw new CirnError('EXPORT_FAILED', undefined, { cause: error });
  }
}

export async function inspectImport(bytes: Uint8Array): Promise<ImportPreview> {
  const { files, metadata, payload } = readContainer(bytes);
  if (await sha256(payload) !== metadata.payloadSha256) throw new CirnError('IMPORT_INVALID');
  return {
    formatVersion: metadata.formatVersion,
    schemaVersion: metadata.schemaVersion,
    profile: metadata.profile,
    entryCount: Object.keys(files).length,
    sizeBytes: bytes.length,
    payloadSha256: metadata.payloadSha256,
    extension: IMPORT_FILE_EXTENSION,
    encrypted: true
  };
}

function validateSnapshot(value: unknown): CaseSnapshot {
  const snapshot = value as CaseSnapshot;
  if (!snapshot || typeof snapshot !== 'object' || !snapshot.incident?.id || !Array.isArray(snapshot.actors) || !Array.isArray(snapshot.timestampFacts)) throw new CirnError('IMPORT_INVALID');
  return snapshot;
}

export async function importCase(bytes: Uint8Array, passphrase: string, mode: 'NEW_COPY' | 'MERGE_REVIEW'): Promise<CaseSnapshot> {
  void mode;
  const { metadata, payload } = readContainer(bytes);
  if (await sha256(payload) !== metadata.payloadSha256) throw new CirnError('IMPORT_INVALID');
  try {
    const key = await unwrapPackageKey(metadata.wrappedKey, passphrase);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromHex(metadata.iv).buffer as ArrayBuffer }, key, payload.buffer as ArrayBuffer);
    return validateSnapshot(JSON.parse(utf8Decode(new Uint8Array(plaintext))));
  } catch (error) {
    if (error instanceof CirnError) throw error;
    throw new CirnError('PASSPHRASE_INVALID', undefined, { cause: error });
  }
}
