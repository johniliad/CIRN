import { expect, test } from '@playwright/test';

test.describe('product attribution and about page', () => {
  test('exposes About, iliadis.net and footer attribution links', async ({ page }) => {
    await page.goto('/#/start');

    const primaryNav = page.locator('.cirn-header nav');
    await expect(primaryNav.getByRole('link', { name: 'About' })).toBeVisible();
    const siteLink = primaryNav.getByRole('link', { name: /iliadis\.net/ });
    await expect(siteLink).toBeVisible();
    await expect(siteLink).toHaveAttribute('href', 'https://www.iliadis.net/');
    await expect(siteLink).toHaveAttribute('target', '_blank');
    await expect(siteLink).toHaveAttribute('rel', /noopener/);

    await expect(page).toHaveTitle('Cyber Incident Response Navigator | CIRN');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://cirn.iliadis.net/');
    await expect(page.locator('link[rel="author"]')).toHaveAttribute('href', 'https://www.iliadis.net/#john-iliadis');
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://cirn.iliadis.net/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://cirn.iliadis.net/og-image.png?v=1');
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', 'https://cirn.iliadis.net/og-image.png?v=1');
    const structuredDataText = await page.locator('script[type="application/ld+json"]').textContent();
    const structuredData = JSON.parse(structuredDataText ?? '{}') as { author?: { '@id'?: string }; creator?: { '@id'?: string }; applicationCategory?: string };
    expect(structuredData.applicationCategory).toBe('SecurityApplication');
    expect(structuredData.author?.['@id']).toBe('https://www.iliadis.net/#john-iliadis');
    expect(structuredData.creator?.['@id']).toBe('https://www.iliadis.net/#john-iliadis');
    expect((await page.request.get('/og-image.png')).status()).toBe(200);
    expect((await page.request.get('/icons/apple-touch-icon.png')).status()).toBe(200);

    const footer = page.locator('.cirn-footer');
    await expect(footer).toContainText('Built by Dr. John ILIADIS · Cyber Incident Response Navigator · About this product');
    const authorLink = footer.getByRole('link', { name: /Built by Dr\. John ILIADIS/ });
    await expect(authorLink).toHaveAttribute('href', 'https://www.iliadis.net/#john-iliadis');
    await expect(authorLink).toHaveAttribute('target', '_blank');

    await footer.getByRole('link', { name: 'About this product' }).click();
    await expect(page).toHaveURL(/#\/about/);
    await expect(page.getByRole('heading', { name: 'Built by Dr. John ILIADIS' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The author' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Why it exists' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Product principles' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Scope and disclaimer' })).toBeVisible();

    await page.goto('/#/start');
    await primaryNav.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/#\/about/);
  });
});
