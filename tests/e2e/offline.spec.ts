import { expect, test } from '@playwright/test';

const passphrase = 'correct horse battery staple';

test.describe('offline session-only incident operation', () => {
  test('installs offline bundle, creates/edits/reports/exports and reloads with backend blocked', async ({ page, context }) => {
    const apiRequests: string[] = [];
    await context.route('**/api/**', async (route) => {
      apiRequests.push(route.request().url());
      await route.abort();
    });

    await page.goto('/#/start');
    await expect(page.getByRole('heading', { name: 'Cyber Incident Response Navigator' })).toBeVisible();
    await expect(page.getByTestId('offline-status')).toHaveText('Offline-ready', { timeout: 30_000 });

    await page.evaluate(async () => {
      const cache = await caches.open('cirn-offline-v1');
      const asset = (await cache.keys()).find((request) => request.url.includes('/assets/') && request.url.endsWith('.css'));
      if (asset) await cache.delete(asset);
    });
    let blockOfflineAsset = true;
    await context.route('**/assets/*.css', async (route) => {
      if (blockOfflineAsset) await route.abort();
      else await route.continue();
    });
    await page.reload();
    await expect(page.getByTestId('offline-status')).toHaveText(/Offline setup failed|Offline download incomplete/, { timeout: 30_000 });
    await expect(page.getByTestId('offline-status')).not.toHaveText('Offline-ready');
    blockOfflineAsset = false;
    await context.unroute('**/assets/*.css');
    await page.reload();
    await expect(page.getByTestId('offline-status')).toHaveText('Offline-ready', { timeout: 30_000 });

    await page.getByTestId('incident-title').fill('Offline ransomware exercise');
    await page.getByTestId('incident-observation').fill('A synthetic ransomware signal was observed while offline.');
    await page.getByRole('button', { name: 'Start guided response' }).click();
    await expect(page).toHaveURL(/#\/case\//);
    await expect(page.getByRole('heading', { name: 'Offline ransomware exercise' })).toBeVisible();

    await page.getByTestId('fact-key').selectOption('leadAssigned');
    await page.getByTestId('fact-value').selectOption('true');
    await page.getByRole('button', { name: 'Record answer' }).click();
    await expect(page.getByText('Assessment answer recorded.')).toBeVisible();
    await expect(page.getByText(/revision/)).toBeVisible();

    await page.getByRole('button', { name: 'Learn' }).click();
    await page.getByRole('button', { name: 'Render markdown report' }).click();
    await expect(page.getByTestId('markdown-report')).toContainText('Offline ransomware exercise');

    await page.getByLabel('Export passphrase').fill(passphrase);
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download encrypted package' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.cirn$/u);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Offline ransomware exercise' })).toBeVisible({ timeout: 20_000 });
    expect(apiRequests).toEqual([]);
  });
});
