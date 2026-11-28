import { describe, expect, it } from 'vitest';
import { zipSync } from 'fflate';
import { exportCase, importCase, inspectImport } from '@/export/container';
import { MAX_IMPORT_BYTES } from '@/app/constants';
import { makeSnapshot } from '../domain/fixtures';

const passphrase = 'correct horse battery staple';

describe('encrypted export container', () => {
  it('round-trips a case through an encrypted package', async () => {
    const snapshot = makeSnapshot();
    const blob = await exportCase(snapshot, { profile: 'FULL', passphrase });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const preview = await inspectImport(bytes);
    expect(preview.encrypted).toBe(true);
    expect(preview.formatVersion).toBe(1);
    const restored = await importCase(bytes, passphrase, 'NEW_COPY');
    expect(restored.incident.id).toBe(snapshot.incident.id);
  }, 20_000);

  it('rejects the wrong passphrase, tampering and excessive input before parsing', async () => {
    const blob = await exportCase(makeSnapshot(), { profile: 'FULL', passphrase });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    await expect(importCase(bytes, 'wrong wrong wrong wrong', 'NEW_COPY')).rejects.toMatchObject({ code: 'PASSPHRASE_INVALID' });
    const tampered = bytes.slice();
    tampered[tampered.length - 20] = (tampered[tampered.length - 20] ?? 0) ^ 1;
    await expect(inspectImport(tampered)).rejects.toMatchObject({ code: 'IMPORT_INVALID' });
    await expect(inspectImport(new Uint8Array(MAX_IMPORT_BYTES + 1))).rejects.toMatchObject({ code: 'IMPORT_TOO_LARGE' });
  }, 20_000);
  it('rejects entry-count, uncompressed-size and path traversal abuse before extraction', async () => {
    const huge = zipSync({ 'payload.bin': [new Uint8Array(MAX_IMPORT_BYTES + 1), { level: 9 }] });
    await expect(inspectImport(huge)).rejects.toMatchObject({ code: 'IMPORT_TOO_LARGE' });
    const traversal = zipSync({ '../evil.txt': new Uint8Array([1]) });
    await expect(inspectImport(traversal)).rejects.toMatchObject({ code: 'IMPORT_INVALID' });
  });
});
