import type { OfflineManifest } from '@/offline/manifest';
import { validateOfflineManifest } from '@/offline/manifest';
import { sha256 } from '@/crypto/hash';

export type OfflineReadiness = 'NOT_INSTALLED' | 'DOWNLOADING' | 'VERIFYING' | 'READY' | 'UPDATE_AVAILABLE' | 'UPDATE_STAGED' | 'UPDATE_FAILED' | 'ROLLBACK_REQUIRED' | 'FAILED';
export const OFFLINE_CACHE_NAME = 'cirn-offline-v1';

export async function checkOfflineReadiness(manifest: OfflineManifest, cacheName = OFFLINE_CACHE_NAME): Promise<{ state: OfflineReadiness; missing: string[]; storageAvailable: boolean }> {
  if (typeof caches === 'undefined') return { state: 'NOT_INSTALLED', missing: manifest.assets.map((asset) => asset.url), storageAvailable: false };
  if (!await validateOfflineManifest(manifest)) return { state: 'FAILED', missing: [], storageAvailable: true };
  const cache = await caches.open(cacheName);
  const missing: string[] = [];
  for (const asset of manifest.assets) {
    const response = await cache.match(asset.url);
    if (!response) { missing.push(asset.url); continue; }
    const digest = await sha256(new Uint8Array(await response.arrayBuffer()));
    if (digest !== asset.sha256) missing.push(asset.url);
  }
  return { state: missing.length ? 'NOT_INSTALLED' : 'READY', missing, storageAvailable: true };
}

export async function installOfflineBundle(manifest: OfflineManifest, onProgress: (done: number, total: number) => void, cacheName = OFFLINE_CACHE_NAME): Promise<void> {
  if (!await validateOfflineManifest(manifest)) throw new Error('Offline manifest failed validation.');
  const cache = await caches.open(cacheName);
  let done = 0;
  for (const asset of manifest.assets) {
    const integrityBust = `${asset.url}${asset.url.includes('?') ? '&' : '?'}cirn-offline-download=${asset.sha256}`;
    const response = await fetch(integrityBust, { cache: 'no-store', credentials: 'same-origin' });
    if (!response.ok) throw new Error(`Offline asset ${asset.url} could not be downloaded.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (await sha256(bytes) !== asset.sha256) throw new Error(`Offline asset ${asset.url} failed integrity verification.`);
    await cache.put(asset.url, new Response(bytes, { headers: { 'content-type': response.headers.get('content-type') ?? 'application/octet-stream' } }));
    done += 1;
    onProgress(done, manifest.assets.length);
  }
  await cache.put('./offline-manifest.json', new Response(JSON.stringify(manifest), { headers: { 'content-type': 'application/json' } }));
}
