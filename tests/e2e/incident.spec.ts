import { expect, test, type Page } from '@playwright/test';

const passphrase = 'correct horse battery staple';

async function createCase(page: Page, title: string): Promise<void> {
  await page.goto('/#/start');
  const createPanel = page.locator('section').filter({ hasText: 'Create encrypted vault and incident' });
  await createPanel.getByLabel('Incident title').fill(title);
  await createPanel.getByLabel('Vault passphrase').fill(passphrase);
  await createPanel.getByRole('button', { name: 'Create local case' }).click();
  await expect(page).toHaveURL(/#\/case\//);
}

test.describe('incident operation workflow', () => {
  test('shows overlapping phases, unknown-fact handling, recommendations and closure gate using keyboard access', async ({ page }) => {
    await createCase(page, 'Keyboard incident workflow');
    await expect(page.getByRole('list', { name: 'Incident phases' })).toBeVisible();
    await expect(page.getByText('PREPARATION')).toBeVisible();
    await expect(page.getByText('EVIDENCE RETENTION')).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();
    await expect(page.getByText(/No deterministic action|Seven most urgent/)).toBeVisible();

    await page.getByTestId('fact-key').selectOption('relevantEvidenceIdentified');
    await page.getByTestId('fact-value').selectOption('unknown');
    await page.getByRole('button', { name: 'Record fact' }).click();
    await expect(page.getByText('Fact relevantEvidenceIdentified recorded.')).toBeVisible();

    await page.getByTestId('fact-key').selectOption('possibleSignificantIncident');
    await page.getByTestId('fact-value').selectOption('true');
    await page.getByRole('button', { name: 'Record fact' }).click();
    await expect(page.getByRole('heading', { name: 'Seven most urgent recommended actions' })).toBeVisible();
    await expect(page.getByText('Preserve short-lived observations').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Closure gate' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Request operational closure' })).toBeDisabled();
  });
});
