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
    const methodologyLink = primaryNav.getByRole('link', { name: 'Methodology' });
    await expect(methodologyLink).toBeVisible();
    const primaryNavLinkNames = await primaryNav.locator('a').allTextContents();
    expect(primaryNavLinkNames.findIndex((name) => name.includes('Methodology'))).toBeLessThan(primaryNavLinkNames.findIndex((name) => name === 'About'));

    await expect(page).toHaveTitle('Cyber Incident Response Navigator | CIRN');
    const heroImage = page.getByRole('img', { name: 'CIRN cyber incident response workspace illustration' });
    await expect(heroImage).toBeVisible();
    expect(await heroImage.evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight])).toEqual([1024, 576]);
    const productDescription = 'CIRN helps cyber incident responders determine what to do next, record uncertainty and decisions, and maintain an operational response record during the incident session';
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', productDescription);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', productDescription);
    await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute('content', productDescription);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://cirn.iliadis.net/');
    await expect(page.locator('link[rel="author"]')).toHaveAttribute('href', 'https://www.iliadis.net/#john-iliadis');
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://cirn.iliadis.net/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://cirn.iliadis.net/og-image.jpg?v=2');
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', 'https://cirn.iliadis.net/og-image.jpg?v=2');
    await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute('content', 'image/jpeg');
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1024');
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '576');
    const structuredDataText = await page.locator('script[type="application/ld+json"]').textContent();
    const structuredData = JSON.parse(structuredDataText ?? '{}') as { description?: string; author?: { '@id'?: string }; creator?: { '@id'?: string }; applicationCategory?: string; applicationSuite?: string };
    expect(structuredData.description).toBe(productDescription);
    expect(structuredData.applicationCategory).toBe('SecurityApplication');
    expect(structuredData.applicationSuite).toBe('ILIADIS Cyber Intelligence Suite');
    expect(structuredData.author?.['@id']).toBe('https://www.iliadis.net/#john-iliadis');
    expect(structuredData.creator?.['@id']).toBe('https://www.iliadis.net/#john-iliadis');
    expect((await page.request.get('/og-image.jpg')).status()).toBe(200);
    await expect(page.locator('link[rel="icon"][sizes="32x32"]')).toHaveAttribute('href', './icons/favicon-32.png');
    await expect(page.locator('link[rel="icon"][sizes="150x150"]')).toHaveAttribute('href', './icons/favicon-150.png');
    for (const iconPath of ['/icons/favicon-32.png', '/icons/favicon-150.png', '/icons/apple-touch-icon.png', '/icons/icon-192.png', '/icons/icon-512.png']) {
      expect((await page.request.get(iconPath)).status()).toBe(200);
    }
    const webManifest = await (await page.request.get('/manifest.webmanifest')).json() as { icons?: Array<{ src?: string; sizes?: string }> };
    expect(webManifest.icons?.some((icon) => icon.src === 'icons/icon-192.png' && icon.sizes === '192x192')).toBe(true);
    expect(webManifest.icons?.some((icon) => icon.src === 'icons/icon-512.png' && icon.sizes === '512x512')).toBe(true);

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

    await expect(page.getByRole('heading', { name: 'Scope, limitations and disclaimer' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Not professional, legal or regulatory advice' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'No automated detection, execution or forensic guarantee' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Session-only data-loss and confidentiality risk' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'No warranty' })).toBeVisible();
    await expect(page.getByText('does not become the incident commander')).toBeVisible();

    await page.goto('/#/start');
    await methodologyLink.click();
    await expect(page).toHaveURL(/#\/methodology/);
    await expect(page.getByRole('heading', { name: /How Cyber Incident Response Navigator decides what matters next/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The problems CIRN is designed to solve' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How the product works' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The seven response areas' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Deterministic recommendation engine' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Baseline rule catalogue' })).toBeVisible();
    await expect(page.getByText('R-SAFE-01').first()).toBeVisible();
    await expect(page.getByText('R-UPDATE-01').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Standards and methodological sources' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Legal and regulatory assessment model' })).toBeVisible();
    await expect(page.getByText('NIST SP 800-61 Revision 3').first()).toBeVisible();
    await expect(page.getByText('SANS Dynamic Approach to Incident Response (DAIR)').first()).toBeVisible();
    await expect(page.getByText('Cyber Resilience Act — Regulation (EU) 2024/2847').first()).toBeVisible();
    await expect(page.getByText('unknown is not no').first()).toBeVisible();

    await page.goto('/#/start');
    await primaryNav.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/#\/about/);
  });
});
