import { expect, test } from '@playwright/test';

test.describe('isolated synthetic training mode', () => {
  test('seeds scenario facts, controls exercise time, releases injects and measures orientation', async ({ page }) => {
    await page.goto('/#/training');
    await expect(page.getByText('TRAINING — SYNTHETIC DATA')).toBeVisible();
    await page.getByLabel('Fixture').selectOption({ label: 'Synthetic ransomware exercise' });
    await page.getByRole('button', { name: 'Create training case' }).click();
    await expect(page).toHaveURL(/#\/case\//);
    await expect(page.getByRole('heading', { name: 'Synthetic ransomware exercise' })).toBeVisible();

    await page.getByTestId('context-details').locator('summary').first().click();
    const panel = page.locator('.training-exercise');
    await expect(panel.getByRole('heading', { name: 'Timed exercise injects' })).toBeVisible();
    await expect(panel.getByText('T+10m — Possible backup administrator compromise')).toBeVisible();
    await panel.getByRole('button', { name: 'Advance 30 minutes' }).click();
    await expect(panel.getByText(/Exercise elapsed/)).toBeVisible();
    await panel.getByRole('button', { name: 'Release inject' }).first().click();
    await expect(panel.getByText(/Inject RAN-001 released/)).toBeVisible();

    await page.getByRole('button', { name: 'Status Report', exact: true }).click();
    await page.getByRole('button', { name: 'Generate status report' }).click();
    await expect(page.getByTestId('markdown-report')).toContainText('TRAINING — SYNTHETIC DATA');
    await expect(page.getByTestId('markdown-report')).toContainText('control-plane compromise suspected');
  });
});
