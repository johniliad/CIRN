import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { signPackManifest, verifyPackManifestSignature, type PackManifestLike, type TrustedPublisherStore } from '../../scripts/packSigning';

function keyMaterial(status: 'active' | 'retired' | 'revoked' = 'active', validUntil: string | null = null) {
  const pair = generateKeyPairSync('ed25519');
  const publicKeyPem = pair.publicKey.export({ format: 'pem', type: 'spki' }).toString();
  const trustStore: TrustedPublisherStore = {
    schemaVersion: 1,
    keys: [{
      publisherId: 'test-publisher',
      keyId: 'test-key',
      algorithm: 'Ed25519',
      publicKeyPem,
      status,
      validFrom: '2026-01-01T00:00:00.000Z',
      validUntil
    }]
  };
  return { pair, trustStore };
}

const manifest: PackManifestLike = {
  id: 'test-pack',
  version: '1.0.0',
  schemaVersion: 1,
  effectiveAt: '2026-01-01T00:00:00.000Z',
  digest: 'a'.repeat(64),
  sourceIds: ['S01']
};

describe('methodology pack publisher signatures', () => {
  it('verifies a valid Ed25519 publisher signature', () => {
    const { pair, trustStore } = keyMaterial();
    const signature = signPackManifest({ manifest, privateKeyPem: pair.privateKey.export({ format: 'pem', type: 'pkcs8' }).toString(), trustStore, publisherId: 'test-publisher', keyId: 'test-key', signedAt: '2026-01-02T00:00:00.000Z' });
    expect(verifyPackManifestSignature({ manifest, signature, trustStore })).toEqual([]);
  });

  it('rejects a signature when pack content no longer matches the signed digest', () => {
    const { pair, trustStore } = keyMaterial();
    const signature = signPackManifest({ manifest, privateKeyPem: pair.privateKey.export({ format: 'pem', type: 'pkcs8' }).toString(), trustStore, publisherId: 'test-publisher', keyId: 'test-key', signedAt: '2026-01-02T00:00:00.000Z' });
    const failures = verifyPackManifestSignature({ manifest, signature, trustStore, calculatedDigest: 'b'.repeat(64) });
    expect(failures.join('\n')).toContain('manifest digest mismatch');
  });

  it('rejects cryptographic tampering and untrusted keys', () => {
    const { pair, trustStore } = keyMaterial();
    const signature = signPackManifest({ manifest, privateKeyPem: pair.privateKey.export({ format: 'pem', type: 'pkcs8' }).toString(), trustStore, publisherId: 'test-publisher', keyId: 'test-key', signedAt: '2026-01-02T00:00:00.000Z' });
    expect(verifyPackManifestSignature({ manifest, signature: { ...signature, signedAt: '2026-01-03T00:00:00.000Z' }, trustStore }).join('\n')).toContain('cryptographic signature verification failed');
    expect(verifyPackManifestSignature({ manifest, signature: { ...signature, keyId: 'other-key' }, trustStore }).join('\n')).toContain('no trusted publisher key');
  });

  it('supports rotation metadata and rejects revoked or out-of-window signatures', () => {
    const retired = keyMaterial('retired', '2026-02-01T00:00:00.000Z');
    const retiredSignature = signPackManifest({ manifest, privateKeyPem: retired.pair.privateKey.export({ format: 'pem', type: 'pkcs8' }).toString(), trustStore: { ...retired.trustStore, keys: [{ ...retired.trustStore.keys[0]!, status: 'active' }] }, publisherId: 'test-publisher', keyId: 'test-key', signedAt: '2026-01-02T00:00:00.000Z' });
    expect(verifyPackManifestSignature({ manifest, signature: retiredSignature, trustStore: retired.trustStore })).toEqual([]);
    expect(verifyPackManifestSignature({ manifest, signature: { ...retiredSignature, signedAt: '2026-03-01T00:00:00.000Z' }, trustStore: retired.trustStore }).join('\n')).toContain('not valid for signature time');

    const revoked = keyMaterial('revoked');
    expect(verifyPackManifestSignature({ manifest, signature: retiredSignature, trustStore: revoked.trustStore }).join('\n')).toContain('not valid for signature time');
  });
});
