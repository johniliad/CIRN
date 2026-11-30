import { expect, test } from '@playwright/test';

test.describe('offline session-only incident operation', () => {
  test('installs offline bundle, uses navigator/report and reloads with backend blocked', async ({ page, context }) => {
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
    await expect(page.getByTestId('offline-status')).toHaveText(/Offline setup needs attention|Offline download incomplete/, { timeout: 30_000 });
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
    await expect(page.getByRole('heading', { name: 'Do this now' })).toBeVisible();
    await expect(page.locator('[data-testid="task-queue-row"]').first()).toBeVisible();

    await page.getByRole('button', { name: 'Status Report', exact: true }).click();
    await page.getByRole('button', { name: 'Generate status report' }).click();
    await expect(page.getByTestId('markdown-report')).toContainText('Offline ransomware exercise');

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Offline ransomware exercise' })).toBeVisible({ timeout: 20_000 });
    expect(apiRequests).toEqual([]);
  });
});
