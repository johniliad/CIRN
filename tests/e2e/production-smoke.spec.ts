import { expect, test, type Page } from '@playwright/test';

async function createSmokeIncident(page: Page, title: string): Promise<void> {
  const apiRequests: string[] = [];
  await page.context().route('**/api/**', async (route) => {
    apiRequests.push(route.request().url());
    await route.abort();
  });
  await page.goto('/#/start');
  await expect(page.getByTestId('offline-status')).toHaveText('Offline-ready', { timeout: 30_000 });
  await expect(page.getByRole('img', { name: 'CIRN cyber incident response workspace illustration' })).toBeVisible();
  await page.getByTestId('incident-title').fill(title);
  await page.getByTestId('incident-observation').fill('Synthetic production smoke data only.');
  await page.getByRole('button', { name: 'Start guided response' }).click();
  await expect(page).toHaveURL(/#\/case\//);
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Do this now' })).toBeVisible();
  expect(apiRequests).toEqual([]);
}

async function exerciseCoreWorkflow(page: Page, title: string): Promise<void> {
  const card = page.locator('.next-best-section [data-testid="action-card"]').first();
  await card.getByRole('group', { name: /Could anyone be physically harmed/ }).getByRole('button', { name: 'I don’t know yet' }).click();
  await expect(page.getByText(/Assessment recorded:/)).toBeVisible();
  await expect(card.getByRole('button', { name: 'Start working' })).toHaveCount(0);
  await card.getByLabel('Progress or result note — optional').fill('Synthetic smoke progress note.');
  await card.getByRole('button', { name: 'Complete and move on' }).click();
  await expect(page.getByRole('button', { name: 'Timeline', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Status Report', exact: true }).click();
  await page.getByRole('button', { name: 'Generate status report' }).click();
  await expect(page.getByTestId('markdown-report')).toContainText(title);
  await expect(page.getByTestId('markdown-report')).toContainText('Explicit uncertainty at completion');
  await expect(page.getByRole('button', { name: /Copy/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Print/ }).first()).toBeVisible();
}

test.describe('production-build smoke test', () => {
  test('desktop critical path survives reload and offline reload', async ({ page, context }) => {
    const title = 'Desktop production smoke incident';
    await createSmokeIncident(page, title);
    await exerciseCoreWorkflow(page, title);
    await page.reload();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: title })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('offline-status')).toHaveText('Offline-ready', { timeout: 30_000 });
  });

  test('mobile critical path remains usable without horizontal overflow', async ({ page, context }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const title = 'Mobile production smoke incident';
    await createSmokeIncident(page, title);
    await exerciseCoreWorkflow(page, title);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.reload();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: title })).toBeVisible({ timeout: 20_000 });
  });
});
