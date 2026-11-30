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
    await expect(page.locator('.command-context')).toContainText('Verify & triage');
    await expect(page.locator('.command-context')).toContainText('2 of 7');
    await expect(page.getByTestId('navigator-orientation')).toBeVisible();
    await expect(page.locator('.journey-strip')).toBeVisible();
    await expect(page.locator('.orientation-counts')).toContainText('open');
    await expect(page.getByRole('heading', { name: 'Decide now' })).toBeVisible();
    await expect(page.getByText('Could anyone be physically harmed')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Up next' })).toBeVisible();
    await expect(page.locator('.next-best-section')).not.toContainText('Predicate result');
    await expect(page.locator('.navigator-main [data-testid="action-card"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="task-queue-row"]').first()).toBeVisible();
    await expect(page.locator('[data-testid="task-queue-row"]').first()).not.toContainText('Completion proof');

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();

    const card = page.locator('.next-best-section [data-testid="action-card"]').first();
    const actionTitle = await card.locator('h3').innerText();
    await expect(card).toContainText('Done means:');
    await expect(card).toContainText('Choose Start working when you begin. The progress note and completion controls will then appear.');
    await expect(card.getByLabel('Progress or result note — optional')).toHaveCount(0);
    await card.getByRole('button', { name: 'Start working' }).click();
    await expect(page.getByRole('heading', { name: 'Continue current task' })).toBeVisible();
    await expect(card).toContainText('Add progress notes while working. When the task is finished, choose Complete and move on.');
    await expect(card.getByLabel('Progress or result note — optional')).toBeFocused();
    await card.getByLabel('Progress or result note — optional').fill('Initial preservation request sent; follow-up verification required.');
    await card.getByText('Optional evidence, time and performer').click();
    await card.getByLabel('Evidence or reference — optional').fill('Ticket IR-1001');
    await card.getByLabel('Who performed it? — optional').fill('SOC analyst');
    await card.getByRole('button', { name: 'Complete and move on' }).click();
    await expect(page.locator('.next-best-section [data-testid="action-card"] h3')).not.toHaveText(actionTitle);

    await page.getByRole('button', { name: 'Timeline' }).click();
    await expect(page.getByRole('heading', { name: 'Incident timeline' })).toBeVisible();
    await expect(page.locator('.timeline-list')).toContainText(actionTitle);
    await expect(page.locator('.timeline-list')).toContainText('Ticket IR-1001');
  });


  test('uses the Navigator command panel as the only task workspace with an explicit start state', async ({ page }) => {
    await createCase(page, 'Unified task workspace incident');

    const card = page.locator('.next-best-section [data-testid="action-card"]').first();
    await expect(card.getByRole('button', { name: 'Start working' })).toBeVisible();
    await expect(card.getByRole('button', { name: 'Complete and move on' })).toHaveCount(0);
    await expect(card.getByRole('button', { name: 'Save progress note' })).toHaveCount(0);
    await expect(card.getByRole('button', { name: 'Already completed' })).toBeVisible();
    await expect(page.getByRole('button', { name: /task workspace/ })).toHaveCount(0);
    await expect(page.locator('[data-testid="task-queue-row"] button')).toHaveCount(0);

    await card.getByRole('button', { name: 'Start working' }).click();
    await expect(page.getByRole('heading', { name: 'Continue current task' })).toBeVisible();
    await expect(card.getByRole('button', { name: 'Complete and move on' })).toBeVisible();
    await expect(card.getByRole('button', { name: 'Save progress note' })).toBeVisible();
    await card.getByLabel('Progress or result note — optional').fill('Initial triage is underway; safety confirmation is still pending.');
    await card.getByRole('button', { name: 'Save progress note' }).click();
    await expect(page.getByRole('heading', { name: 'Continue current task' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Up next' })).toBeVisible();
    await expect(page.locator('.navigator-main [data-testid="action-card"]')).toHaveCount(1);
    await expect(page.getByRole('button', { name: /task workspace|Back to Navigator/ })).toHaveCount(0);
  });

  test('supports direct recording when the current task was already completed', async ({ page }) => {
    await createCase(page, 'Already completed task incident');

    const card = page.locator('.next-best-section [data-testid="action-card"]').first();
    const actionTitle = await card.locator('h3').innerText();
    await card.getByRole('button', { name: 'Already completed' }).click();
    await expect(card.getByLabel('Progress or result note — optional')).toBeVisible();
    await card.getByLabel('Progress or result note — optional').fill('Safety and essential-continuity impact were assessed before CIRN was opened.');
    await card.getByRole('button', { name: 'Record completion' }).click();
    await expect(page.locator('.next-best-section [data-testid="action-card"] h3')).not.toHaveText(actionTitle);
  });

  test('records incident work already performed elsewhere, recalculates position and exposes blockers', async ({ page }) => {
    await createCase(page, 'Ransomware already underway');

    await page.getByRole('button', { name: 'Record' }).click();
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
    await expect(page.getByTestId('context-details').getByRole('heading', { name: 'Active parallel work' })).toBeHidden();

    await page.getByRole('button', { name: 'Record' }).click();
    await page.getByLabel('Response area').selectOption({ label: 'Eradicate' });
    await page.getByLabel('Action or work performed').selectOption({ label: 'Investigate root cause and treatment scope' });
    await page.getByLabel('What happened?').selectOption('Could not complete');
    await page.getByLabel('Why is it blocked?').selectOption('Missing information');
    await page.getByLabel('Short note — optional').fill('Initial access vector is not yet known.');
    await page.getByRole('button', { name: 'Save completed work' }).click();
    await expect(page.getByText('Saved. CIRN recalculated the current position.')).toBeVisible();

    await page.getByRole('button', { name: 'Navigator' }).click();
    await page.getByTestId('journey-details').locator('summary').first().click();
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
    await expect(page.locator('.report-editor textarea')).toHaveCount(0);
    await page.getByRole('button', { name: 'Edit text' }).click();
    await expect(page.locator('.report-editor textarea')).toBeVisible();
    await expect(page.getByTestId('markdown-report')).toHaveCount(0);
    await page.getByRole('button', { name: 'Preview' }).click();
    await expect(page.getByTestId('markdown-report')).toBeVisible();

    await expect(page).toHaveURL(/view=report/);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Status report' })).toBeVisible();
    await page.getByRole('button', { name: 'Navigator' }).click();
    await expect(page.getByRole('heading', { name: 'Ransomware already underway' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Do this now|Continue current task/ })).toBeVisible();
  });


  test('distinguishes activation state from response area and offers direct declaration', async ({ page }) => {
    await createCase(page, 'Containment before declaration incident');

    const status = page.locator('.incident-status-grid');
    await expect(status).toContainText('Activation state');
    await expect(status).toContainText('Not yet declared');
    await expect(page.locator('.activation-state-caption')).toContainText('may differ from the current response area');
    await expect(page.getByTestId('activation-warning')).toHaveCount(0);

    await page.getByRole('button', { name: 'Record' }).click();
    await page.getByLabel('Response area').selectOption({ label: 'Contain' });
    await page.getByLabel('Action or work performed').selectOption({ label: 'Coordinate network, host, identity and cloud containment' });
    await page.getByLabel('What happened?').selectOption('Partially done');
    await page.getByLabel('Short note — optional').fill('Containment began before formal declaration because endpoints were actively encrypting.');
    await page.getByRole('button', { name: 'Save completed work' }).click();
    await expect(page.getByText('Saved. CIRN recalculated the current position.')).toBeVisible();

    await page.getByRole('button', { name: 'Navigator' }).click();
    await expect(page.locator('.command-context')).toContainText('Contain');
    const warning = page.getByTestId('activation-warning');
    await expect(warning).toBeVisible();
    await expect(warning).toContainText('not formally declared active');
    await expect(status).toContainText('Not yet declared');

    await warning.getByText('Record incident declaration').click();
    await warning.getByLabel('Decision title').fill('Declare coordinated incident response');
    await warning.getByLabel('Why is this authorized or appropriate?').fill('Containment is already underway and coordinated response authority is required.');
    await warning.getByLabel('Expected effect').fill('Formal activation of the incident response.');
    await warning.getByRole('button', { name: 'Record decision' }).click();

    await expect(warning).toBeHidden();
    await expect(status).toContainText('Active');
    await expect(status).not.toContainText('Not yet declared');

    await page.getByRole('button', { name: 'Status Report', exact: true }).click();
    await page.getByRole('button', { name: 'Generate status report' }).click();
    await expect(page.getByTestId('markdown-report')).toContainText('Activation state: Active');
    await expect(page.getByTestId('markdown-report')).not.toContainText('Status: triage');
  });

  test('supports stress-friendly operational panels, service acceptance gates and accessible form structure', async ({ page }) => {
    await createCase(page, 'Operational workflow incident');

    await page.getByTestId('journey-details').locator('summary').first().click();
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

  test('records complete legal applicability, anchor and submission workflow metadata', async ({ page }) => {
    await createCase(page, 'Legal workflow incident');
    await page.getByRole('button', { name: 'Reference' }).click();
    await page.getByRole('link', { name: 'Open detailed regulatory worksheet' }).click();
    await expect(page.getByRole('heading', { name: 'Regulatory applicability and clocks' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Reporting route and form verification' })).toBeVisible();
    await expect(page.getByText('No universal default route is recorded for the selected profile.')).toBeVisible();
    await page.getByLabel('Profile').selectOption('GREECE_NIS2');
    await expect(page.getByText('Greek National Cybersecurity Authority route')).toBeVisible();
    await expect(page.getByText('NCA public reporting page; current form version requires reviewer confirmation')).toBeVisible();

    await page.getByLabel('Legal entity name').fill('Synthetic Legal Entity');
    await page.getByLabel('Establishment countries, comma-separated').fill('GR');
    await page.getByLabel('Service countries, comma-separated').fill('GR, DE');
    await page.getByLabel('Sectors, comma-separated').fill('digital infrastructure');
    await page.getByLabel('Services, comma-separated').fill('managed service');
    await page.getByLabel('Size class').selectOption('MEDIUM');
    await page.getByRole('checkbox', { name: 'NIS2_ENTITY' }).check();
    await page.getByLabel('Exemptions claimed, comma-separated').fill('none verified');
    await page.getByLabel('Supervisory relationships, comma-separated').fill('competent authority under review');
    await page.getByLabel('Relevant contracts or notice duties, one per line or comma-separated').fill('Customer notice contract reference EXT-1');
    await page.getByLabel('Assessment notes and uncertainty').fill('Synthetic assessment uncertainty retained for reviewer.');
    await page.getByLabel('Profile').selectOption('NIS2');
    await page.getByLabel('Incident trigger').selectOption('POSSIBLE');
    await page.getByLabel('Review time — optional').fill('2026-02-01T09:00:00Z');
    await page.getByRole('button', { name: 'Record assessor-owned applicability' }).click();
    await expect(page.getByRole('status')).toContainText('assessment recorded');

    await page.getByLabel('Anchor time as originally evidenced').fill('2026-01-31T14:30:00+02:00[Europe/Athens]');
    await page.getByLabel('Declared timezone or zone label').fill('Europe/Athens');
    await page.getByLabel('Anchor semantic').fill('NIS2_SIGNIFICANCE_AWARENESS');
    await page.getByLabel('Precision').selectOption('MINUTE');
    await page.getByLabel('Confidence').selectOption('HIGH');
    await page.getByLabel('Verification rationale').fill('Synthetic evidence timestamp with explicit offset.');
    await page.getByRole('button', { name: 'Record anchor timestamp' }).click();
    await expect(page.getByRole('status')).toContainText('Deadline anchor timestamp recorded');

    await page.getByLabel('Obligation').selectOption('NIS2-EARLY-WARNING-24');
    await page.getByLabel('Content version').fill('1');
    await page.getByLabel('Channel').fill('Synthetic authority portal');
    await page.getByLabel('Sender').fill('Synthetic regulatory owner');
    await page.getByLabel('Recipient or authority reference').fill('AUTH-REF-1');
    await page.getByLabel('Acknowledgement meaning').selectOption('RECEIPT_ONLY');
    await page.getByLabel('Submitted at — optional').fill('2026-01-31T15:05:00+02:00[Europe/Athens]');
    await page.getByLabel('Receipt received at — optional').fill('2026-01-31T15:12:00+02:00[Europe/Athens]');
    await page.getByLabel('Receipt reference — required when a receipt time is recorded').fill('RECEIPT-1');
    await page.getByLabel('Submission notes, uncertainty and external-preservation location').fill('Synthetic receipt metadata; official content preserved outside CIRN.');
    await page.getByRole('button', { name: 'Record submission metadata' }).click();
    await expect(page.getByRole('status')).toContainText('Submission version and receipt metadata recorded');
    await expect(page.getByText('NIS2-EARLY-WARNING-24: version 1, RECEIPT_ONLY, channel Synthetic authority portal')).toBeVisible();
  });

  test('keeps methodology precise, traceable and separate from the operational workflow', async ({ page }) => {
    await createCase(page, 'Methodology review incident');

    await page.getByRole('button', { name: 'Reference' }).click();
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
    await expect(page.getByRole('link', { name: '← Back to incident workspace' })).toBeVisible();
  });

  test('makes offline status actionable and recovers unknown routes', async ({ page }) => {
    await page.goto('/#/start');
    await page.getByTestId('offline-status').click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Offline readiness' })).toBeVisible();
    await expect(page.getByText(/Offline readiness does not preserve incident case data/)).toBeVisible();

    await page.goto('/#/not-a-real-workspace');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Return to start' }).click();
    await expect(page.getByRole('heading', { name: 'Cyber Incident Response Navigator' })).toBeVisible();
  });

  test('embeds current-action assessment questions and shows plan consequences', async ({ page }) => {
    await createCase(page, 'Adaptive decision incident');

    const card = page.locator('.next-best-section [data-testid="action-card"]').first();
    const facts = page.locator('.command-side .quick-facts-panel');
    await expect(card).toContainText('Assess this first');
    await expect(card).toContainText('Could anyone be physically harmed');
    await expect(card).toContainText('Is a critical service affected?');
    await expect(facts).toBeVisible();
    await expect(facts).not.toContainText('Could anyone be physically harmed');
    await expect(facts).not.toContainText('Is a critical service affected?');
    await expect(facts).toContainText('volatile evidence expire soon');

    await card.locator('.quick-fact', { hasText: 'Is a critical service affected?' }).getByRole('button', { name: 'Yes', exact: true }).click();
    await expect(page.locator('.answer-consequence')).toContainText('severity affected');
    await expect(card).not.toContainText('Is a critical service affected?');
    await expect(facts.locator('.quick-fact', { hasText: 'Is a critical service affected?' })).not.toBeVisible();

    await facts.getByText(/Show all critical questions/).click();
    await facts.locator('.quick-fact', { hasText: 'Is personal-data exposure credible?' }).getByRole('button', { name: 'Suspected', exact: true }).click();
    await expect(page.locator('.answer-consequence')).toContainText('legal/regulatory review indicated');
    await expect(page.getByTestId('navigator-orientation')).toBeVisible();
  });

  test('permits completion with explicit uncertainty and records that uncertainty', async ({ page }) => {
    await createCase(page, 'Explicit uncertainty completion incident');

    const card = page.locator('.next-best-section [data-testid="action-card"]').first();
    await card.locator('.quick-fact', { hasText: 'Could anyone be physically harmed' }).getByRole('button', { name: 'I don’t know yet', exact: true }).click();
    await expect(page.locator('.answer-consequence')).toContainText('no immediate plan change');
    await card.getByRole('button', { name: 'Start working' }).click();
    await card.getByPlaceholder('What was done, what remains uncertain, or what the next person needs').fill('Initial containment notes: finance workstation isolated; identity reset still uncertain.');
    await card.getByRole('button', { name: 'Complete and move on' }).click();

    await page.getByRole('button', { name: 'Timeline' }).click();
    await expect(page.locator('.timeline-list')).toContainText('Explicit uncertainty at completion');
    await expect(page.locator('.timeline-list')).toContainText('safety consequence is credible');

    await page.getByRole('button', { name: 'Status Report', exact: true }).click();
    await page.getByRole('button', { name: 'Generate status report' }).click();
    await expect(page.getByTestId('markdown-report')).toContainText('Explicit uncertainty at completion');
    await expect(page.getByTestId('markdown-report')).toContainText('Initial containment notes: finance workstation isolated; identity reset still uncertain.');
  });

  test('keeps the primary workflow usable on a narrow mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await createCase(page, 'Mobile response incident');

    await expect(page.getByTestId('navigator-orientation')).toBeVisible();
    await expect(page.locator('.incident-status-grid')).toHaveCSS('display', 'flex');
    await expect(page.locator('.navigator-footer')).toHaveCSS('position', 'static');
    await page.locator('.next-best-section').scrollIntoViewIfNeeded();
    const card = page.locator('.next-best-section [data-testid="action-card"]').first();
    await expect(card.getByRole('button', { name: 'Start working' })).toBeVisible();
    await card.getByRole('button', { name: 'Start working' }).click();
    await expect(page.getByRole('heading', { name: 'Continue current task' })).toBeVisible();
  });
});
