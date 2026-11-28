import type { PackManifest } from '@/packs/manifest';
import { sha256 } from '@/crypto/hash';
import { utf8 } from '@/crypto/bytes';

export interface OfflineManifest {
  readonly appVersion: string;
  readonly schemaVersion: number;
  readonly assets: readonly { url: string; sha256: string }[];
  readonly packs: readonly PackManifest[];
}

export async function validateOfflineManifest(manifest: OfflineManifest): Promise<boolean> {
  if (!manifest.appVersion.trim() || !Number.isInteger(manifest.schemaVersion) || manifest.schemaVersion < 1) return false;
  if (!manifest.packs.length || !manifest.assets.length) return false;
  const urls = new Set<string>();
  for (const asset of manifest.assets) {
    if (!asset.url.startsWith('/') && !asset.url.startsWith('./')) return false;
    if (!/^[0-9a-f]{64}$/u.test(asset.sha256) || urls.has(asset.url)) return false;
    urls.add(asset.url);
  }
  const packIds = new Set(manifest.packs.map((pack) => `${pack.id}@${pack.version}`));
  if (packIds.size !== manifest.packs.length) return false;
  return (await sha256(utf8(JSON.stringify(manifest.packs)))).length === 64;
}
