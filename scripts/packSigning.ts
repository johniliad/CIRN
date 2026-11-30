import { createHash, createPublicKey, sign as signPayload, verify as verifySignature } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface PackManifestLike {
  readonly id: string;
  readonly version: string;
  readonly schemaVersion: number;
  readonly effectiveAt: string;
  readonly digest: string;
  readonly sourceIds: readonly string[];
}

export interface TrustedPublisherKey {
  readonly publisherId: string;
  readonly keyId: string;
  readonly algorithm: 'Ed25519';
  readonly publicKeyPem: string;
  readonly status: 'active' | 'retired' | 'revoked';
  readonly validFrom: string;
  readonly validUntil: string | null;
}

export interface TrustedPublisherStore {
  readonly schemaVersion: 1;
  readonly keys: readonly TrustedPublisherKey[];
}

export interface PackManifestSignature {
  readonly schemaVersion: 1;
  readonly format: 'cirn-methodology-pack-signature-v1';
  readonly publisherId: string;
  readonly keyId: string;
  readonly algorithm: 'Ed25519';
  readonly signedAt: string;
  readonly manifestId: string;
  readonly manifestVersion: string;
  readonly manifestDigest: string;
  readonly signature: string;
}

function sortCanonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortCanonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([left], [right]) => left.localeCompare(right)).map(([key, child]) => [key, sortCanonical(child)]));
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortCanonical(value));
}

function jsonFiles(directory: string): string[] {
  return readdirSync(directory).filter((name) => name.endsWith('.json')).sort().map((name) => join(directory, name));
}

export function bundledPackPayloadDigest(root = 'src/packs'): string {
  const files = [...jsonFiles(join(root, 'actions')), ...jsonFiles(join(root, 'scenarios')), ...jsonFiles(join(root, 'legal')), join(root, 'sources.json')];
  return createHash('sha256').update(Buffer.concat(files.map((file) => readFileSync(file)))).digest('hex');
}

export function signaturePayload(manifest: PackManifestLike, metadata: Omit<PackManifestSignature, 'signature'>): string {
  return canonicalJson({
    format: metadata.format,
    schemaVersion: metadata.schemaVersion,
    publisherId: metadata.publisherId,
    keyId: metadata.keyId,
    algorithm: metadata.algorithm,
    signedAt: metadata.signedAt,
    manifest: {
      id: manifest.id,
      version: manifest.version,
      schemaVersion: manifest.schemaVersion,
      effectiveAt: manifest.effectiveAt,
      digest: manifest.digest,
      sourceIds: manifest.sourceIds
    }
  });
}

export function loadJsonFile<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function validInstant(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

function validateSignatureShape(signature: PackManifestSignature): string[] {
  const failures: string[] = [];
  if (signature.schemaVersion !== 1) failures.push('signature schemaVersion must be 1');
  if (signature.format !== 'cirn-methodology-pack-signature-v1') failures.push('signature format is unsupported');
  if (signature.algorithm !== 'Ed25519') failures.push('signature algorithm must be Ed25519');
  if (!validInstant(signature.signedAt)) failures.push('signedAt is not a valid timestamp');
  if (!/^[A-Za-z0-9+/]+={0,2}$/u.test(signature.signature)) failures.push('signature is not base64');
  return failures;
}

function keyAcceptsSignatureAt(key: TrustedPublisherKey, signedAt: string): boolean {
  const signedMs = Date.parse(signedAt);
  const validFromMs = Date.parse(key.validFrom);
  const validUntilMs = key.validUntil ? Date.parse(key.validUntil) : null;
  if (signedMs < validFromMs) return false;
  if (validUntilMs !== null && signedMs > validUntilMs) return false;
  return key.status !== 'revoked';
}

function validateTrustStore(trustStore: TrustedPublisherStore): readonly string[] {
  const failures: string[] = [];
  if (trustStore.schemaVersion !== 1) failures.push('trusted publisher store schemaVersion must be 1');
  if (!Array.isArray(trustStore.keys) || trustStore.keys.length === 0) failures.push('trusted publisher store must contain at least one key');
  const keyIds = new Set<string>();
  for (const key of trustStore.keys ?? []) {
    if (!key.publisherId?.trim() || !key.keyId?.trim()) failures.push('trusted publisher key lacks publisherId or keyId');
    const composite = `${key.publisherId}/${key.keyId}`;
    if (keyIds.has(composite)) failures.push(`duplicate trusted publisher key ${composite}`);
    keyIds.add(composite);
    if (key.algorithm !== 'Ed25519') failures.push(`trusted key ${composite} has unsupported algorithm`);
    if (!['active', 'retired', 'revoked'].includes(key.status)) failures.push(`trusted key ${composite} has invalid status`);
    if (!validInstant(key.validFrom)) failures.push(`trusted key ${composite} has invalid validFrom`);
    if (key.validUntil !== null && !validInstant(key.validUntil)) failures.push(`trusted key ${composite} has invalid validUntil`);
    if (!key.publicKeyPem?.includes('BEGIN PUBLIC KEY')) failures.push(`trusted key ${composite} lacks a PEM public key`);
  }
  return failures;
}

export function verifyPackManifestSignature(input: {
  readonly manifest: PackManifestLike;
  readonly signature: PackManifestSignature;
  readonly trustStore: TrustedPublisherStore;
  readonly calculatedDigest?: string;
}): readonly string[] {
  const failures = [...validateSignatureShape(input.signature), ...validateTrustStore(input.trustStore)];
  const calculatedDigest = input.calculatedDigest ?? input.manifest.digest;
  if (calculatedDigest !== input.manifest.digest) failures.push(`manifest digest mismatch: manifest declares ${input.manifest.digest}, calculated ${calculatedDigest}`);
  if (input.signature.manifestId !== input.manifest.id) failures.push('signature manifest id mismatch');
  if (input.signature.manifestVersion !== input.manifest.version) failures.push('signature manifest version mismatch');
  if (input.signature.manifestDigest !== input.manifest.digest) failures.push('signature digest mismatch');
  const key = input.trustStore.keys.find((candidate) => candidate.publisherId === input.signature.publisherId && candidate.keyId === input.signature.keyId);
  if (!key) {
    failures.push(`no trusted publisher key ${input.signature.publisherId}/${input.signature.keyId}`);
    return failures;
  }
  if (key.algorithm !== input.signature.algorithm) failures.push('signature algorithm does not match trusted key algorithm');
  if (!keyAcceptsSignatureAt(key, input.signature.signedAt)) failures.push(`trusted key ${key.keyId} is not valid for signature time ${input.signature.signedAt}`);
  if (failures.length) return failures;

  const metadata: Omit<PackManifestSignature, 'signature'> = {
    schemaVersion: input.signature.schemaVersion,
    format: input.signature.format,
    publisherId: input.signature.publisherId,
    keyId: input.signature.keyId,
    algorithm: input.signature.algorithm,
    signedAt: input.signature.signedAt,
    manifestId: input.signature.manifestId,
    manifestVersion: input.signature.manifestVersion,
    manifestDigest: input.signature.manifestDigest
  };
  const valid = verifySignature(
    input.signature.algorithm === 'Ed25519' ? null : input.signature.algorithm,
    Buffer.from(signaturePayload(input.manifest, metadata), 'utf8'),
    createPublicKey(key.publicKeyPem),
    Buffer.from(input.signature.signature, 'base64')
  );
  if (!valid) failures.push('cryptographic signature verification failed');
  return failures;
}

export function signPackManifest(input: {
  readonly manifest: PackManifestLike;
  readonly privateKeyPem: string;
  readonly trustStore: TrustedPublisherStore;
  readonly publisherId: string;
  readonly keyId: string;
  readonly signedAt?: string;
}): PackManifestSignature {
  const key = input.trustStore.keys.find((candidate) => candidate.publisherId === input.publisherId && candidate.keyId === input.keyId);
  if (!key) throw new Error(`Trusted key ${input.publisherId}/${input.keyId} is not present in the trust store.`);
  if (key.status !== 'active') throw new Error(`Trusted key ${input.keyId} is ${key.status}; only an active key may sign.`);
  const derivedPublicKey = createPublicKey(input.privateKeyPem).export({ format: 'pem', type: 'spki' }).toString();
  if (derivedPublicKey.replace(/\s+/gu, '') !== key.publicKeyPem.replace(/\s+/gu, '')) throw new Error('The private key does not correspond to the trusted public key.');
  const signedAt = input.signedAt ?? new Date().toISOString();
  const metadata: Omit<PackManifestSignature, 'signature'> = {
    schemaVersion: 1,
    format: 'cirn-methodology-pack-signature-v1',
    publisherId: input.publisherId,
    keyId: input.keyId,
    algorithm: 'Ed25519',
    signedAt,
    manifestId: input.manifest.id,
    manifestVersion: input.manifest.version,
    manifestDigest: input.manifest.digest
  };
  const signature = signPayload(null, Buffer.from(signaturePayload(input.manifest, metadata), 'utf8'), input.privateKeyPem).toString('base64');
  return { ...metadata, signature };
}
