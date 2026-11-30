import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SERVICE_WORKER_PATH = 'dist/sw.js';
const OFFLINE_MANIFEST_PATH = 'dist/offline-manifest.json';
const OG_IMAGE_PATH = 'dist/og-image.jpg';
const CURRENT_CACHE = 'cirn-offline-v1';
const STAGING_CACHE = 'cirn-offline-staging-v1';
const BACKUP_CACHE = 'cirn-offline-backup-v1';

async function controlledOfflineReadyPage(page: Page): Promise<void> {
  await page.goto('/#/start');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  await expect.poll(async () => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect(page.getByText('Offline-ready').first()).toBeVisible({ timeout: 20_000 });
}

async function waitForControlledBundle(page: Page): Promise<void> {
  await expect(page.getByText('Offline-ready').first()).toBeVisible({ timeout: 20_000 });
}

async function copyCurrentBundleToBackup(page: Page): Promise<void> {
  await page.evaluate(async ({ currentName, backupName }) => {
    const current = await caches.open(currentName);
    const backup = await caches.open(backupName);
    for (const request of await current.keys()) {
      const response = await current.match(request);
      if (response) await backup.put(request, response.clone());
    }
  }, { currentName: CURRENT_CACHE, backupName: BACKUP_CACHE });
}

async function cacheKeyCount(page: Page, cacheName: string): Promise<number> {
  return page.evaluate(async (name) => {
    if (!await caches.has(name)) return -1;
    return (await (await caches.open(name)).keys()).length;
  }, cacheName);
}

async function simulateUpdatedServiceWorker(page: Page, marker: string): Promise<void> {
  const original = readFileSync(SERVICE_WORKER_PATH, 'utf8');
  writeFileSync(SERVICE_WORKER_PATH, `${original}\n// ${marker}\n`);
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration?.update();
  });
}

test.describe('controlled offline update integrity and rollback', () => {

  test('exposes current, staged and backup controlled-cache states in Settings', async ({ page }) => {
    await controlledOfflineReadyPage(page);
    await page.goto('/#/settings');
    await expect(page.getByRole('heading', { name: 'Offline readiness' })).toBeVisible();
    await expect(page.getByText('Current controlled bundle')).toBeVisible();
    await expect(page.getByText('Staged update')).toBeVisible();
    await expect(page.getByText('Last-known-good backup')).toBeVisible();
    await expect(page.getByText('Verified complete').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('isolated staging storage')).toBeVisible();
  });

  test('restores a damaged current controlled bundle from the last-known-good backup', async ({ page }) => {
    await controlledOfflineReadyPage(page);
    await copyCurrentBundleToBackup(page);

    await page.evaluate(async (cacheName) => {
      await caches.delete(cacheName);
    }, CURRENT_CACHE);

    await page.reload();
    await waitForControlledBundle(page);
    await expect.poll(async () => cacheKeyCount(page, CURRENT_CACHE), { timeout: 10_000 }).toBeGreaterThan(1);
    await expect.poll(async () => cacheKeyCount(page, STAGING_CACHE)).toBe(-1);
  });

  test('stages a verified update, activates it offline with the service-worker update and retains rollback backup', async ({ page }) => {
    const originalManifest = readFileSync(OFFLINE_MANIFEST_PATH);
    const originalImage = readFileSync(OG_IMAGE_PATH);
    const originalServiceWorker = readFileSync(SERVICE_WORKER_PATH, 'utf8');
    try {
      await controlledOfflineReadyPage(page);

      const updatedImage = Buffer.concat([originalImage, Buffer.from('cirn-controlled-offline-update')]);
      writeFileSync(OG_IMAGE_PATH, updatedImage);
      const manifest = JSON.parse(originalManifest.toString('utf8')) as { assets: Array<{ url: string; sha256: string }> };
      const imageAsset = manifest.assets.find((asset) => asset.url === './og-image.jpg');
      if (!imageAsset) throw new Error('Offline manifest does not contain the hero image.');
      imageAsset.sha256 = createHash('sha256').update(updatedImage).digest('hex');
      writeFileSync(OFFLINE_MANIFEST_PATH, JSON.stringify(manifest));

      await page.reload();
      await expect(page.getByText('Offline update ready').first()).toBeVisible({ timeout: 30_000 });
      await expect.poll(async () => cacheKeyCount(page, STAGING_CACHE)).toBeGreaterThan(1);
      await expect.poll(async () => cacheKeyCount(page, BACKUP_CACHE)).toBe(-1);

      await simulateUpdatedServiceWorker(page, 'cirn controlled offline update activation regression');
      const notice = page.getByTestId('sw-update-notice');
      await expect(notice).toBeVisible({ timeout: 15_000 });
      await page.evaluate(() => {
        (window as typeof window & { updateReloadMarker?: string }).updateReloadMarker = 'before-controlled-offline-update';
      });
      await page.context().setOffline(true);
      await notice.getByRole('button', { name: 'Reload now' }).click();
      await expect.poll(async () => page.evaluate(() => Boolean((window as typeof window & { updateReloadMarker?: string }).updateReloadMarker)).catch(() => true), { timeout: 30_000 }).toBe(false);
      await page.context().setOffline(false);

      await expect(page.getByText('Offline-ready').first()).toBeVisible({ timeout: 30_000 });
      await expect.poll(async () => cacheKeyCount(page, STAGING_CACHE)).toBe(-1);
      await expect.poll(async () => cacheKeyCount(page, BACKUP_CACHE)).toBeGreaterThan(1);
    } finally {
      writeFileSync(OFFLINE_MANIFEST_PATH, originalManifest);
      writeFileSync(OG_IMAGE_PATH, originalImage);
      writeFileSync(SERVICE_WORKER_PATH, originalServiceWorker);
    }
  });

  test('rejects a digest-corrupted update and does not activate the waiting service worker', async ({ page }) => {
    const originalManifest = readFileSync(OFFLINE_MANIFEST_PATH);
    const originalServiceWorker = readFileSync(SERVICE_WORKER_PATH, 'utf8');
    try {
      await controlledOfflineReadyPage(page);

      const manifest = JSON.parse(originalManifest.toString('utf8')) as { assets: Array<{ url: string; sha256: string }> };
      const imageAsset = manifest.assets.find((asset) => asset.url === './og-image.jpg');
      if (!imageAsset) throw new Error('Offline manifest does not contain the hero image.');
      imageAsset.sha256 = '0'.repeat(64);
      writeFileSync(OFFLINE_MANIFEST_PATH, JSON.stringify(manifest));

      await page.reload();
      await expect(page.getByText('Offline update needs attention').first()).toBeVisible({ timeout: 30_000 });
      await expect.poll(async () => cacheKeyCount(page, STAGING_CACHE)).toBe(-1);

      await simulateUpdatedServiceWorker(page, 'cirn corrupted offline update rejection regression');
      const notice = page.getByTestId('sw-update-notice');
      await expect(notice).toBeVisible({ timeout: 15_000 });
      await page.evaluate(() => {
        (window as typeof window & { updateReloadMarker?: string }).updateReloadMarker = 'still-old-version';
      });
      await notice.getByRole('button', { name: 'Reload now' }).click();
      await expect(notice.getByRole('alert')).toContainText('controlled offline update could not be activated safely', { timeout: 30_000 });
      await expect.poll(async () => page.evaluate(() => (window as typeof window & { updateReloadMarker?: string }).updateReloadMarker ?? '')).toBe('still-old-version');
    } finally {
      writeFileSync(OFFLINE_MANIFEST_PATH, originalManifest);
      writeFileSync(SERVICE_WORKER_PATH, originalServiceWorker);
    }
  });
});
