import { expect, test, type Page } from '@playwright/test';

async function createCase(page: Page, title: string): Promise<void> {
  await page.goto('/#/start');
  await page.getByTestId('incident-title').fill(title);
  await page.getByTestId('incident-observation').fill('A workstation reported suspicious encryption activity. The initial scope is uncertain.');
  await page.getByRole('button', { name: 'Start guided response' }).click();
  await expect(page).toHaveURL(/#\/case\//);
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
}

test.describe('stress-first incident navigator', () => {
  test('orients a new responder, prioritizes one next action and records its outcome rapidly', async ({ page }) => {
    await createCase(page, 'Navigator orientation incident');

    await expect(page.getByRole('heading', { name: 'Do this now' })).toBeVisible();
    await expect(page.locator('.command-context')).toContainText('Current response area');
    await expect(page.getByRole('heading', { name: 'Response journey' })).toBeVisible();
    await expect(page.getByText(/not a fixed linear sequence/)).toBeVisible();
    await expect(page.locator('.open-items-summary')).toContainText(/outstanding/);
    await expect(page.locator('.open-items-summary')).toContainText(/blocked/);
    await expect(page.locator('.next-best-section')).not.toContainText('Predicate result');
    await expect(page.locator('.navigator-main [data-testid="action-card"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="task-queue-row"]').first()).toBeVisible();
    await expect(page.locator('[data-testid="task-queue-row"]').first()).not.toContainText('Completion proof');
    await expect(page.locator('.up-next')).toContainText('Next after this:');

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();

    const card = page.locator('.next-best-section [data-testid="action-card"]').first();
    const actionTitle = await card.locator('h3').innerText();
    await card.getByRole('button', { name: 'Record result' }).click();
    await card.getByLabel('Short note — optional').fill('Initial preservation request sent; follow-up verification required.');
    await card.getByLabel('Evidence or reference — optional').fill('Ticket IR-1001');
    await card.getByLabel('Who performed it? — optional').fill('SOC analyst');
    await card.getByRole('button', { name: 'Save update' }).click();

    await page.getByRole('button', { name: 'Timeline' }).click();
    await expect(page.getByRole('heading', { name: 'Incident timeline' })).toBeVisible();
    await expect(page.locator('.timeline-list')).toContainText(actionTitle);
    await expect(page.locator('.timeline-list')).toContainText('Ticket IR-1001');
  });


  test('separates starting work from opening an explicit task workspace', async ({ page }) => {
    await createCase(page, 'Task workspace incident');

    const card = page.locator('.next-best-section [data-testid="action-card"]').first();
    await card.getByRole('button', { name: 'Start working' }).click();
    await expect(page.getByRole('heading', { name: 'Continue current task' })).toBeVisible();
    await expect(page.getByTestId('task-workspace')).toHaveCount(0);

    await page.getByRole('button', { name: 'Continue in task workspace' }).click();
    await expect(page.getByTestId('task-workspace')).toBeVisible();
    await expect(page.getByText('You are in the task workspace.')).toBeVisible();
    await expect(page.getByText(/Other incident information is temporarily hidden/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Response journey' })).toHaveCount(0);
    await expect(page.locator('.open-items-summary')).toHaveCount(0);
    await expect(page.locator('.navigator-main [data-testid="action-card"]')).toHaveCount(1);

    await page.getByRole('button', { name: 'Back to Navigator' }).click();
    await expect(page.getByRole('heading', { name: 'Continue current task' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Coming up' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Response journey' })).toBeVisible();
  });

  test('records incident work already performed elsewhere, recalculates position and exposes blockers', async ({ page }) => {
    await createCase(page, 'Ransomware already underway');

    await page.getByRole('button', { name: 'Actions' }).click();
    await expect(page.getByRole('heading', { name: 'Record what has already happened' })).toBeVisible();
    await page.getByLabel('Response area').selectOption({ label: 'Contain' });
    await page.getByLabel('Action or work performed').selectOption({ label: 'Coordinate network, host, identity and cloud containment' });
    await page.getByLabel('What happened?').selectOption('Partially done');
    await page.getByLabel('Short note — optional').fill('Two of three affected endpoints were isolated before CIRN was opened.');
    await page.getByLabel('Who performed it? — optional').fill('Network team');
    await page.getByRole('button', { name: 'Save completed work' }).click();
    await expect(page.getByText('Saved. CIRN recalculated the current position.')).toBeVisible();

    await page.getByRole('button', { name: 'Navigator' }).click();
    await expect(page.locator('.command-context')).toContainText(/Contain/i);
    await expect(page.getByRole('heading', { name: 'Active parallel work' })).toBeVisible();

    await page.getByRole('button', { name: 'Actions' }).click();
    await page.getByLabel('Response area').selectOption({ label: 'Eradicate' });
    await page.getByLabel('Action or work performed').selectOption({ label: 'Investigate root cause and treatment scope' });
    await page.getByLabel('What happened?').selectOption('Could not complete');
    await page.getByLabel('Why is it blocked?').selectOption('Missing information');
    await page.getByLabel('Short note — optional').fill('Initial access vector is not yet known.');
    await page.getByRole('button', { name: 'Save completed work' }).click();
    await expect(page.getByText('Saved. CIRN recalculated the current position.')).toBeVisible();

    await page.getByRole('button', { name: 'Navigator' }).click();
    await expect(page.locator('.open-items-summary > div').nth(1)).toContainText('1');
    await expect(page.locator('.open-items-summary > div').nth(1)).toContainText('blocked');

    await page.getByRole('button', { name: 'Status Report', exact: true }).click();
    await page.getByRole('button', { name: 'Generate status report' }).click();
    const report = page.getByTestId('markdown-report');
    await expect(report).toContainText('Ransomware already underway');
    await expect(report).toContainText('What has been completed');
    await expect(report).toContainText('What is in progress');
    await expect(report).toContainText('Coordinate network, host, identity and cloud containment');
    await expect(report).toContainText('Blockers');
    await expect(report).toContainText('Investigate root cause and treatment scope');
    await expect(page.getByText(/never emails, uploads, publishes or transmits/)).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Ransomware already underway' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Do this now|Continue current task/ })).toBeVisible();
  });


  test('supports stress-friendly operational panels, service acceptance gates and accessible form structure', async ({ page }) => {
    await createCase(page, 'Operational workflow incident');

    await page.getByRole('button', { name: /Detect/ }).click();
    await page.locator('.operational-records > summary').first().click();
    const impactPanel = page.getByTestId('incident-impact-editor');
    await impactPanel.locator('summary').click();
    await impactPanel.getByLabel('Affected services — count or estimate').fill('2');
    await impactPanel.getByLabel('Affected users/assets — count or estimate').fill('14');
    await impactPanel.getByLabel('Current operational impact').fill('Finance workstation unavailable; identity trust and recovery scope remain uncertain.');
    await impactPanel.getByRole('button', { name: 'Save incident assessment' }).click();
    await expect(impactPanel.getByText(/type, scope and impact saved/)).toBeVisible();

    const teamPanel = page.getByTestId('team-handover-panel');
    await teamPanel.locator('summary').click();
    await teamPanel.getByLabel('Local responder name').fill('Incident commander');
    await teamPanel.getByLabel('Shift handover / current objective').fill('Contain the affected workstation, preserve volatile evidence, brief operations in 30 minutes.');
    await teamPanel.getByLabel('Staffing / wellbeing note').fill('Responder has been active for six hours; deputy should be identified.');
    await teamPanel.getByRole('button', { name: 'Save team / handover' }).click();
    await expect(teamPanel.getByText(/Team and handover information saved/)).toBeVisible();

    await page.getByRole('button', { name: /Recover/ }).click();
    const servicePanel = page.getByTestId('service-recovery-panel');
    await servicePanel.getByLabel('Service name').fill('Finance workstation');
    await servicePanel.getByRole('button', { name: 'Add service' }).click();
    await expect(servicePanel.getByText(/Service Finance workstation added/)).toBeVisible();
    await servicePanel.getByTestId('service-select').selectOption({ label: 'Finance workstation' });
    await servicePanel.getByLabel('Recovery state').selectOption('ACCEPTED');
    await servicePanel.getByLabel('Validation evidence / acceptance rationale').fill('Rebuild completed; EDR, logging, restore test and business function checks passed.');
    await servicePanel.getByRole('button', { name: 'Save recovery state' }).click();
    await expect(servicePanel.getByText(/updated to accepted/)).toBeVisible();

    const unlabeledInputs = await page.locator('input:not([aria-label]):not([aria-labelledby]):not([id]), textarea:not([aria-label]):not([aria-labelledby]):not([id]), select:not([aria-label]):not([aria-labelledby]):not([id])').evaluateAll((elements) => elements.filter((element) => {
      const label = element.closest('label');
      const described = element.getAttribute('aria-describedby');
      return !label && !described;
    }).length);
    expect(unlabeledInputs).toBe(0);

    await page.getByRole('button', { name: 'Status Report', exact: true }).click();
    await page.getByRole('button', { name: 'Generate status report' }).click();
    await expect(page.getByTestId('markdown-report')).toContainText('Finance workstation');
    await expect(page.getByTestId('markdown-report')).toContainText('Responder wellbeing');
  });

  test('keeps methodology precise, traceable and separate from the operational workflow', async ({ page }) => {
    await createCase(page, 'Methodology review incident');

    await page.getByRole('button', { name: 'Methodology' }).click();
    await expect(page.getByText(/designed to support incident-response activities aligned with NIST SP 800-61 Revision 3/)).toBeVisible();
    await expect(page.getByText(/not NIST-certified/)).toBeVisible();
    await expect(page.getByText(/not a claim that NIST defines those exact lifecycle stages/)).toBeVisible();

    await page.getByText(/Action-level NIST CSF 2.0/).click();
    await expect(page.getByText('D01 — Record event of interest faithfully')).toBeVisible();
    const traceabilityCount = await page.getByTestId('nist-traceability-json').evaluate((element) => JSON.parse(element.textContent ?? '[]').length);
    expect(traceabilityCount).toBeGreaterThan(100);

    await page.getByRole('link', { name: 'Open detailed regulatory worksheet' }).click();
    await expect(page.getByRole('heading', { name: 'Regulatory applicability and clocks' })).toBeVisible();
    await expect(page.getByText('not automated legal conclusions')).toBeVisible();
  });
});
