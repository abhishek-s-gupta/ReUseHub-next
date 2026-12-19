import { expect, test } from '@playwright/test';

test.describe('Phase 1 landing page & navigation', () => {
  test('renders key landing sections without console errors or horizontal overflow', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Reuse');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('everything.');
    await expect(page.getByText('Built like a marketplace. Works like a campus.')).toBeVisible();
    await expect(page.getByText('Things are moving.')).toBeVisible();
    await expect(page.getByText('Fresh on campus')).toBeVisible();
    await expect(page.getByText('Got something in a cupboard?')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });

  test('navigates across all primary links and buttons', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: /Browse items/i }).click();
    await expect(page).toHaveURL(/\/browse$/);

    await page.getByRole('link', { name: 'ReUseHub home' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('link', { name: 'List an item' }).first().click();
    await expect(page).toHaveURL(/\/list$/);

    await page.getByRole('link', { name: 'ReUseHub home' }).click();
    await page.getByRole('link', { name: 'View all' }).click();
    await expect(page).toHaveURL(/\/browse$/);

    await page.getByRole('link', { name: 'ReUseHub home' }).click();
    await page.getByRole('link', { name: /List your first item/i }).click();
    await expect(page).toHaveURL(/\/list$/);
  });

  test('respects prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const marqueeAnimation = await page.locator('.animate-marquee').evaluate((el) => {
      return window.getComputedStyle(el).animationName;
    });
    const badgeAnimation = await page.locator('.animate-badge-spin').evaluate((el) => {
      return window.getComputedStyle(el).animationName;
    });

    expect(marqueeAnimation).toBe('none');
    expect(badgeAnimation).toBe('none');
  });
});
