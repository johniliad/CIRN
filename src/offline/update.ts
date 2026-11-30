import { sha256 } from '@/crypto/hash';
import { utf8 } from '@/crypto/bytes';
import type { OfflineManifest } from '@/offline/manifest';
import { validateOfflineManifest } from '@/offline/manifest';
import { checkOfflineReadiness, installOfflineBundle, OFFLINE_CACHE_NAME } from '@/offline/readiness';

export const OFFLINE_STAGING_CACHE_NAME = 'cirn-offline-staging-v1';
export const OFFLINE_BACKUP_CACHE_NAME = 'cirn-offline-backup-v1';
export const OFFLINE_MANIFEST_KEY = './offline-manifest.json';

export interface OfflineBundleInspection {
  readonly present: boolean;
  readonly complete: boolean;
  readonly manifest: OfflineManifest | null;
  readonly missing: readonly string[];
  readonly errors: readonly string[];
}

export interface OfflineCacheInspection {
  readonly current: OfflineBundleInspection;
  readonly staging: OfflineBundleInspection;
  readonly backup: OfflineBundleInspection;
}

export interface OfflineUpdateResult {
  readonly ok: boolean;
  readonly activated: boolean;
  readonly rolledBack: boolean;
  readonly errors: readonly string[];
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function cacheExists(name: string): Promise<boolean> {
  return typeof caches !== 'undefined' && await caches.has(name);
}

export async function readCachedOfflineManifest(cacheName: string): Promise<OfflineManifest | null> {
  if (typeof caches === 'undefined' || !await cacheExists(cacheName)) return null;
  const cache = await caches.open(cacheName);
  const response = await cache.match(OFFLINE_MANIFEST_KEY);
  if (!response) return null;
  try {
    const manifest = await response.json() as OfflineManifest;
    return await validateOfflineManifest(manifest) ? manifest : null;
  } catch {
    return null;
  }
}

export async function offlineManifestFingerprint(manifest: OfflineManifest): Promise<string> {
  return sha256(utf8(JSON.stringify({ appVersion: manifest.appVersion, schemaVersion: manifest.schemaVersion, assets: manifest.assets, packs: manifest.packs })));
}

export async function fetchNetworkOfflineManifest(): Promise<OfflineManifest | null> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}offline-manifest.json`, { cache: 'no-store', credentials: 'same-origin' });
    if (!response.ok) return null;
    const manifest = await response.json() as OfflineManifest;
    return await validateOfflineManifest(manifest) ? manifest : null;
  } catch {
    return null;
  }
}

async function inspectBundle(cacheName: string): Promise<OfflineBundleInspection> {
  if (typeof caches === 'undefined') return { present: false, complete: false, manifest: null, missing: [], errors: ['Browser Cache Storage is unavailable.'] };
  const present = await cacheExists(cacheName);
  const manifest = await readCachedOfflineManifest(cacheName);
  if (!present || !manifest) return { present, complete: false, manifest, missing: [], errors: present ? ['No valid offline manifest is cached.'] : [] };
  const readiness = await checkOfflineReadiness(manifest, cacheName);
  return { present, complete: readiness.state === 'READY', manifest, missing: readiness.missing, errors: readiness.missing.map((url) => `Missing or corrupted: ${url}`) };
}

export async function inspectOfflineCaches(): Promise<OfflineCacheInspection> {
  const [current, staging, backup] = await Promise.all([
    inspectBundle(OFFLINE_CACHE_NAME),
    inspectBundle(OFFLINE_STAGING_CACHE_NAME),
    inspectBundle(OFFLINE_BACKUP_CACHE_NAME)
  ]);
  return { current, staging, backup };
}

async function copyVerifiedBundle(manifest: OfflineManifest, sourceCacheName: string, targetCacheName: string): Promise<void> {
  const source = await caches.open(sourceCacheName);
  const target = await caches.open(targetCacheName);
  for (const asset of manifest.assets) {
    const response = await source.match(asset.url);
    if (!response) throw new Error(`Offline asset ${asset.url} is missing from ${sourceCacheName}.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (await sha256(bytes) !== asset.sha256) throw new Error(`Offline asset ${asset.url} failed integrity verification in ${sourceCacheName}.`);
    await target.put(asset.url, new Response(bytes, { headers: { 'content-type': response.headers.get('content-type') ?? 'application/octet-stream' } }));
  }
  await target.put(OFFLINE_MANIFEST_KEY, new Response(JSON.stringify(manifest), { headers: { 'content-type': 'application/json' } }));
}

async function withOfflineLock<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && 'locks' in navigator && navigator.locks) {
    return navigator.locks.request('cirn-offline-bundle-update', operation);
  }
  return operation();
}

export async function stageOfflineUpdate(manifest: OfflineManifest, onProgress: (done: number, total: number) => void = () => undefined): Promise<OfflineUpdateResult> {
  return withOfflineLock(async () => {
    try {
      if (!await validateOfflineManifest(manifest)) return { ok: false, activated: false, rolledBack: false, errors: ['Offline update manifest failed validation.'] };
      await caches.delete(OFFLINE_STAGING_CACHE_NAME);
      await installOfflineBundle(manifest, onProgress, OFFLINE_STAGING_CACHE_NAME);
      const staged = await inspectBundle(OFFLINE_STAGING_CACHE_NAME);
      if (!staged.complete) {
        await caches.delete(OFFLINE_STAGING_CACHE_NAME);
        return { ok: false, activated: false, rolledBack: false, errors: staged.errors.length ? staged.errors : ['Staged offline update failed verification.'] };
      }
      return { ok: true, activated: false, rolledBack: false, errors: [] };
    } catch (error) {
      await caches.delete(OFFLINE_STAGING_CACHE_NAME).catch(() => false);
      return { ok: false, activated: false, rolledBack: false, errors: [errorText(error)] };
    }
  });
}

async function rollbackIncompleteUpdateUnlocked(): Promise<OfflineUpdateResult> {
  const backup = await inspectBundle(OFFLINE_BACKUP_CACHE_NAME);
  if (!backup.complete || !backup.manifest) return { ok: false, activated: false, rolledBack: false, errors: backup.errors.length ? backup.errors : ['No verified offline backup is available.'] };
  try {
    await caches.delete(OFFLINE_CACHE_NAME);
    await copyVerifiedBundle(backup.manifest, OFFLINE_BACKUP_CACHE_NAME, OFFLINE_CACHE_NAME);
    const restored = await inspectBundle(OFFLINE_CACHE_NAME);
    if (!restored.complete) throw new Error('Rollback copy failed verification.');
    await caches.delete(OFFLINE_STAGING_CACHE_NAME).catch(() => false);
    return { ok: true, activated: false, rolledBack: true, errors: [] };
  } catch (error) {
    return { ok: false, activated: false, rolledBack: false, errors: [errorText(error)] };
  }
}

export async function rollbackIncompleteUpdate(): Promise<OfflineUpdateResult> {
  return withOfflineLock(rollbackIncompleteUpdateUnlocked);
}

export async function activateStagedOfflineUpdate(): Promise<OfflineUpdateResult> {
  return withOfflineLock(async () => {
    const [current, staging] = await Promise.all([inspectBundle(OFFLINE_CACHE_NAME), inspectBundle(OFFLINE_STAGING_CACHE_NAME)]);
    if (!staging.present) return { ok: true, activated: false, rolledBack: false, errors: [] };
    if (!staging.complete || !staging.manifest) {
      await caches.delete(OFFLINE_STAGING_CACHE_NAME).catch(() => false);
      return { ok: false, activated: false, rolledBack: false, errors: staging.errors.length ? staging.errors : ['Staged offline update is incomplete or corrupted.'] };
    }
    try {
      if (current.complete && current.manifest) {
        await caches.delete(OFFLINE_BACKUP_CACHE_NAME);
        await copyVerifiedBundle(current.manifest, OFFLINE_CACHE_NAME, OFFLINE_BACKUP_CACHE_NAME);
        const backup = await inspectBundle(OFFLINE_BACKUP_CACHE_NAME);
        if (!backup.complete) throw new Error('The last-known-good offline backup could not be verified.');
      }
      await caches.delete(OFFLINE_CACHE_NAME);
      await copyVerifiedBundle(staging.manifest, OFFLINE_STAGING_CACHE_NAME, OFFLINE_CACHE_NAME);
      const activated = await inspectBundle(OFFLINE_CACHE_NAME);
      if (!activated.complete) throw new Error('Activated offline update failed verification.');
      await caches.delete(OFFLINE_STAGING_CACHE_NAME);
      return { ok: true, activated: true, rolledBack: false, errors: [] };
    } catch (error) {
      const rollback = await rollbackIncompleteUpdateUnlocked();
      return { ok: false, activated: false, rolledBack: rollback.rolledBack, errors: [errorText(error), ...rollback.errors] };
    }
  });
}

export async function stageUpdate(manifest: OfflineManifest): Promise<OfflineUpdateResult> {
  return stageOfflineUpdate(manifest);
}

export async function activateStagedUpdate(acknowledgedByUser: boolean): Promise<OfflineUpdateResult> {
  if (!acknowledgedByUser) return { ok: false, activated: false, rolledBack: false, errors: ['Offline update activation requires explicit user acknowledgement.'] };
  return activateStagedOfflineUpdate();
}

export async function activateVerifiedOfflineUpdate(): Promise<OfflineUpdateResult> {
  const inspection = await inspectOfflineCaches();
  const networkManifest = await fetchNetworkOfflineManifest();

  if (!networkManifest) {
    if (inspection.staging.present) return activateStagedOfflineUpdate();
    return { ok: false, activated: false, rolledBack: false, errors: ['The updated controlled offline manifest could not be fetched. Reconnect and retry before activating the application update.'] };
  }
  if (!inspection.current.manifest) {
    return { ok: false, activated: false, rolledBack: false, errors: ['The current controlled offline bundle has no verified manifest.'] };
  }

  const [currentFingerprint, networkFingerprint] = await Promise.all([
    offlineManifestFingerprint(inspection.current.manifest),
    offlineManifestFingerprint(networkManifest)
  ]);
  if (currentFingerprint === networkFingerprint) {
    if (inspection.staging.present) await caches.delete(OFFLINE_STAGING_CACHE_NAME).catch(() => false);
    return { ok: true, activated: false, rolledBack: false, errors: [] };
  }

  const stagedFingerprint = inspection.staging.manifest ? await offlineManifestFingerprint(inspection.staging.manifest) : null;
  if (!inspection.staging.complete || stagedFingerprint !== networkFingerprint) {
    const staged = await stageOfflineUpdate(networkManifest);
    if (!staged.ok) return staged;
  }
  return activateStagedOfflineUpdate();
}
