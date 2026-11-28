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
    await expect(page.getByRole('heading', { name: 'Encrypted export' })).toBeVisible();
    await expect(page.getByLabel('Export passphrase')).toBeVisible();

    const decisionForm = page.locator('form').filter({ hasText: 'Record accountable decision' });
    await decisionForm.getByLabel('Title').fill('Containment authorization');
    await decisionForm.getByLabel('Rationale and authority').fill('Incident commander authorizes isolation under the prepared contingency procedure.');
    await decisionForm.getByLabel('Expected impact').fill('Limits attacker lateral movement.');
    await decisionForm.getByRole('button', { name: 'Save decision' }).click();
    await expect(page.getByText('Decision recorded in the append-only journal.')).toBeVisible();

    await page.getByLabel('Service name').fill('Identity service');
    await page.getByRole('button', { name: 'Add service track' }).click();
    await expect(page.getByText('Service track Identity service recorded.')).toBeVisible();
    await page.getByTestId('service-select').selectOption({ index: 1 });
    await page.getByLabel('Acceptance state').selectOption('MONITORING');
    await page.getByLabel('Functional/security/reconciliation evidence note').fill('Synthetic functional and security checks passed.');
    await page.getByRole('button', { name: 'Record recovery acceptance' }).click();
    await expect(page.getByText('Service Identity service updated to MONITORING.')).toBeVisible();

    await page.getByRole('link', { name: 'Evidence' }).click();
    await expect(page.getByRole('heading', { name: 'Evidence and preservation' })).toBeVisible();
    await expect(page.getByLabel('Title')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();

    await page.goBack();
    await page.getByRole('link', { name: 'Legal' }).click();
    await expect(page.getByRole('heading', { name: 'Regulatory applicability and clocks' })).toBeVisible();
    await expect(page.getByText('not automated legal conclusions')).toBeVisible();
    const applicability = page.locator('form').filter({ hasText: 'Applicability worksheet' });
    await applicability.getByLabel('Legal entity name').fill('Example SA');
    await applicability.getByLabel('Establishment countries, comma-separated').fill('GR');
    await applicability.getByLabel('Sectors, comma-separated').fill('digital infrastructure');
    await applicability.getByRole('button', { name: 'Record assessor-owned applicability' }).click();
    await expect(page.getByText(/assessment recorded as/)).toBeVisible();
    const anchor = page.locator('form').filter({ hasText: 'Deadline anchor' });
    await anchor.getByLabel('Anchor time').fill('2026-01-01T10:00');
    await anchor.getByLabel('Verification rationale').fill('Detection time verified against the local journal.');
    await anchor.getByRole('button', { name: 'Record anchor timestamp' }).click();
    await expect(page.getByText('Deadline anchor timestamp recorded')).toBeVisible();
    const submission = page.locator('form').filter({ hasText: 'Sent version and receipt' });
    await submission.getByLabel('Obligation').selectOption({ index: 1 });
    await submission.getByRole('button', { name: 'Record submission metadata' }).click();
    await expect(page.getByText('Submission version and receipt metadata recorded.')).toBeVisible();

    await page.goBack();
    await page.getByRole('link', { name: 'Review' }).click();
    await expect(page.getByRole('heading', { name: 'Lessons and corrective actions' })).toBeVisible();
    const corrective = page.locator('form').filter({ hasText: 'Corrective action' }).first();
    await corrective.getByLabel('Cause or finding').fill('Alert triage depended on a single responder.');
    await corrective.getByLabel('Planned control change').fill('Add secondary on-call triage coverage.');
    await corrective.getByLabel('Acceptance/effectiveness measure').fill('Two consecutive exercises complete triage within target.');
    await corrective.getByRole('button', { name: 'Record corrective action' }).click();
    await expect(page.getByText('Corrective action recorded.')).toBeVisible();
    const communication = page.locator('form').filter({ hasText: 'Communication draft' });
    await communication.getByLabel('Audience').fill('Executive team');
    await communication.getByLabel('Purpose').fill('Status update');
    await communication.getByLabel('Factual approved content').fill('Containment is in progress; no confirmed regulatory conclusion yet.');
    await communication.getByLabel('Channel').fill('Out-of-band collaboration channel');
    await communication.getByRole('button', { name: 'Record communication draft' }).click();
    await expect(page.getByText('Communication draft recorded.')).toBeVisible();
  });
});
