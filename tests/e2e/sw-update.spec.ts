import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SERVICE_WORKER_PATH = 'dist/sw.js';

async function controlledPage(page: Page): Promise<void> {
  await page.goto('/#/start');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  await expect.poll(async () => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
}

async function simulateUpdatedServiceWorker(page: Page, marker: string): Promise<void> {
  const original = readFileSync(SERVICE_WORKER_PATH, 'utf8');
  writeFileSync(SERVICE_WORKER_PATH, `${original}\n// ${marker}\n`);
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration?.update();
  });
}

test.describe('service-worker update prompt', () => {
  test('announces an available update and allows it to be deferred', async ({ page }) => {
    const original = readFileSync(SERVICE_WORKER_PATH, 'utf8');
    try {
      await controlledPage(page);
      await simulateUpdatedServiceWorker(page, 'cirn update prompt regression');

      const notice = page.getByTestId('sw-update-notice');
      await expect(notice).toBeVisible({ timeout: 15_000 });
      await expect(notice.getByRole('heading', { name: 'A new CIRN version is available' })).toBeVisible();
      await expect(notice).toContainText('copy or print the current status report');
      await expect(notice.getByRole('button', { name: 'Reload now' })).toBeVisible();

      await notice.getByRole('button', { name: 'Later' }).click();
      await expect(notice).not.toBeVisible();
    } finally {
      writeFileSync(SERVICE_WORKER_PATH, original);
    }
  });

  test('applies an update through a reload while preserving same-tab incident session data', async ({ page }) => {
    const original = readFileSync(SERVICE_WORKER_PATH, 'utf8');
    try {
      await controlledPage(page);
      await page.getByTestId('incident-title').fill('Service worker update exercise');
      await page.getByTestId('incident-observation').fill('Synthetic update-path validation.');
      await page.getByRole('button', { name: 'Start guided response' }).click();
      await expect(page).toHaveURL(/#\/case\//);
      await expect(page.getByRole('heading', { name: 'Service worker update exercise' })).toBeVisible();

      await simulateUpdatedServiceWorker(page, 'cirn update reload regression');
      const notice = page.getByTestId('sw-update-notice');
      await expect(notice).toBeVisible({ timeout: 15_000 });
      await page.evaluate(() => {
        (window as typeof window & { updateReloadMarker?: string }).updateReloadMarker = 'before-update';
      });
      await notice.getByRole('button', { name: 'Reload now' }).click();
      await expect.poll(async () => page.evaluate(() => Boolean((window as typeof window & { updateReloadMarker?: string }).updateReloadMarker)).catch(() => true), { timeout: 15_000 }).toBe(false);
      await expect(page.getByRole('heading', { name: 'Service worker update exercise' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Do this now' })).toBeVisible();
    } finally {
      writeFileSync(SERVICE_WORKER_PATH, original);
    }
  });
});
