import { expect, test, type Page } from '@playwright/test';

async function createCase(page: Page, title: string): Promise<void> {
  await page.goto('/#/start');
  await page.getByTestId('incident-title').fill(title);
  await page.getByTestId('incident-observation').fill('A workstation reported suspicious encryption activity. The initial scope is uncertain.');
  await page.getByRole('button', { name: 'Start guided response' }).click();
  await expect(page).toHaveURL(/#\/case\//);
}

test.describe('guided incident response workflow', () => {
  test('guides detection, coordination, containment, recovery and closure with session-only data', async ({ page }) => {
    await createCase(page, 'Keyboard incident workflow');
    await expect(page.getByRole('heading', { name: 'Keyboard incident workflow' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Incident response steps' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '1. Detect and declare' })).toBeVisible();
    await expect(page.getByText('Session-only workspace')).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();

    await page.getByTestId('fact-key').selectOption('possibleSignificantIncident');
    await page.getByTestId('fact-value').selectOption('true');
    await page.getByRole('button', { name: 'Record answer' }).click();
    await expect(page.getByText('Assessment answer recorded.')).toBeVisible();

    const declaration = page.locator('form').filter({ hasText: 'Declare or dismiss the incident' });
    await declaration.getByLabel('Decision title').fill('Declare security incident');
    await declaration.getByLabel('Why is this authorized or appropriate?').fill('Confirmed malicious encryption behavior requires coordinated response.');
    await declaration.getByLabel('Expected effect').fill('Activates incident coordination and evidence preservation.');
    await declaration.getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByText('Decision recorded.')).toBeVisible();
    await expect(page.getByText('Preserve short-lived observations').first()).toBeVisible();
    await page.locator('.recommendation-simple').first().getByRole('button', { name: 'Mark completed' }).click();
    await expect(page.getByText(/marked complete/)).toBeVisible();

    await page.getByRole('button', { name: 'Analyze' }).click();
    await expect(page.getByRole('heading', { name: '2. Analyze scope and preserve evidence' })).toBeVisible();
    await page.getByTestId('fact-key').selectOption('relevantEvidenceIdentified');
    await page.getByTestId('fact-value').selectOption('unknown');
    await page.getByRole('button', { name: 'Record answer' }).click();
    await expect(page.getByText('Assessment answer recorded.')).toBeVisible();
    await page.getByLabel('Evidence title').fill('Workstation triage package');
    await page.getByLabel('Preservation location or reference').fill('Evidence repository item E-001');
    await page.getByRole('button', { name: 'Register evidence' }).click();
    await expect(page.getByText('Evidence reference registered.')).toBeVisible();
    await expect(page.getByText('Workstation triage package')).toBeVisible();

    await page.getByRole('button', { name: 'Coordinate' }).click();
    await expect(page.getByRole('heading', { name: '3. Coordinate and report' })).toBeVisible();
    const communication = page.locator('form').filter({ hasText: 'Draft stakeholder update' });
    await communication.getByLabel('Audience').fill('Executive team');
    await communication.getByLabel('Purpose').fill('Status update');
    await communication.getByLabel('Factual content').fill('Containment planning is in progress; regulatory conclusions remain uncertain.');
    await communication.getByLabel('Channel').fill('Out-of-band collaboration channel');
    await communication.getByRole('button', { name: 'Record communication' }).click();
    await expect(page.getByText('Communication draft recorded.')).toBeVisible();
    await expect(page.getByText('Executive team')).toBeVisible();

    await page.getByRole('button', { name: 'Contain' }).click();
    await expect(page.getByRole('heading', { name: '4. Contain the incident' })).toBeVisible();
    const containment = page.locator('form').filter({ hasText: 'Authorize containment' });
    await containment.getByLabel('Decision title').fill('Isolate affected workstation');
    await containment.getByLabel('Why is this authorized or appropriate?').fill('Incident commander authorizes isolation under the contingency procedure.');
    await containment.getByLabel('Expected effect').fill('Limits attacker lateral movement.');
    await containment.getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByText('Decision recorded.')).toBeVisible();

    await page.getByRole('button', { name: 'Recover' }).click();
    await expect(page.getByRole('heading', { name: '6. Recover and validate services' })).toBeVisible();
    await page.getByLabel('Service name').fill('Identity service');
    await page.getByRole('button', { name: 'Add service' }).click();
    await expect(page.getByText('Service Identity service added to recovery tracking.')).toBeVisible();
    await page.getByTestId('service-select').selectOption({ index: 1 });
    await page.getByLabel('Recovery state').selectOption('MONITORING');
    await page.getByLabel('Functional, security and reconciliation evidence').fill('Synthetic functional and security checks passed.');
    await page.getByRole('button', { name: 'Save recovery state' }).click();
    await expect(page.getByText('Service Identity service updated to MONITORING.')).toBeVisible();

    await page.getByRole('button', { name: 'Learn' }).click();
    await expect(page.getByRole('heading', { name: '7. Learn, remediate and close' })).toBeVisible();
    const improvement = page.locator('form').filter({ hasText: 'Create improvement action' });
    await improvement.getByLabel('Cause or lesson').fill('Alert triage depended on a single responder.');
    await improvement.getByLabel('Control or process change').fill('Add secondary on-call triage coverage.');
    await improvement.getByLabel('How effectiveness will be checked').fill('Two exercises complete triage within target.');
    await improvement.getByRole('button', { name: 'Record improvement action' }).click();
    await expect(page.getByText('Corrective action recorded.')).toBeVisible();
    await expect(page.getByText('An accountable closure decision is not recorded.')).toBeVisible();

    await page.getByRole('button', { name: 'Render markdown report' }).click();
    await expect(page.getByTestId('markdown-report')).toContainText('Keyboard incident workflow');
    await expect(page.getByText('CIRN does not create an export, backup or restore-capable file.')).toBeVisible();
    await expect(page.getByLabel('Export passphrase')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Download encrypted package' })).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Keyboard incident workflow' })).toBeVisible();
    await expect(page.getByText(/revision/)).toBeVisible();
  });

  test('keeps the detailed legal worksheet reachable without exposing it as the primary workflow', async ({ page }) => {
    await createCase(page, 'Legal worksheet access');
    await page.getByRole('button', { name: 'Coordinate' }).click();
    await page.getByRole('link', { name: 'Open detailed regulatory worksheet' }).click();
    await expect(page.getByRole('heading', { name: 'Regulatory applicability and clocks' })).toBeVisible();
    await expect(page.getByText('not automated legal conclusions')).toBeVisible();
  });
});
