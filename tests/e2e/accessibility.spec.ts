import { expect, test } from '@playwright/test';

test.describe('keyboard and assistive-technology structure', () => {
  test('provides a skip control and manages focus on route changes', async ({ page }) => {
    await page.goto('/#/start');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Skip to main content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('.cirn-main')).toBeFocused();

    await page.getByRole('link', { name: 'Methodology' }).click();
    await expect(page).toHaveURL(/#\/methodology/);
    await expect(page.locator(':focus')).toHaveAttribute('id', 'methodology-page-title');

    await page.goto('/#/start');
    await page.getByTestId('incident-title').fill('Accessibility regression incident');
    await page.getByTestId('incident-observation').fill('Synthetic accessibility regression coverage.');
    await page.getByRole('button', { name: 'Start guided response' }).click();
    await expect(page).toHaveURL(/#\/case\//);
    await expect(page.locator(':focus')).toHaveAttribute('id', 'case-title');
  });

  test('exposes answer groups, selected answer state and current workspace view accessibly', async ({ page }) => {
    await page.goto('/#/start');
    await page.getByTestId('incident-title').fill('Accessible answers incident');
    await page.getByTestId('incident-observation').fill('Synthetic accessibility regression coverage.');
    await page.getByRole('button', { name: 'Start guided response' }).click();
    await expect(page).toHaveURL(/#\/case\//);

    await expect(page.getByRole('button', { name: 'Navigator', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('button', { name: 'Timeline', exact: true })).not.toHaveAttribute('aria-current', 'page');

    const safetyGroup = page.getByRole('group', { name: /Could anyone be physically harmed/ }).first();
    const suspected = safetyGroup.getByRole('button', { name: 'Suspected' });
    await expect(suspected).toHaveAttribute('aria-pressed', 'false');
    await suspected.click();
    await expect(safetyGroup.getByRole('button', { name: 'Suspected' })).toHaveAttribute('aria-pressed', 'true');
  });
});
