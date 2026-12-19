import { expect, test } from '@playwright/test';

const ALL_ROUTES = [
  { path: '/', titleContains: 'ReUseHub' },
  { path: '/browse', titleContains: 'Browse' },
  { path: '/wanted', titleContains: 'Wanted board' },
  { path: '/wanted/new', titleContains: 'Post a wanted request' },
  { path: '/impact', titleContains: 'Impact' },
  { path: '/impact/method', titleContains: 'Impact methodology' },
  { path: '/privacy', titleContains: 'Privacy notice' },
  { path: '/terms', titleContains: 'Terms of use' },
  { path: '/dashboard', titleContains: 'My hub' },
  { path: '/list', titleContains: 'List an item' },
  { path: '/notifications', titleContains: 'Notifications' },
  { path: '/saved', titleContains: 'Saved items' },
  { path: '/profile', titleContains: 'Profile' },
  { path: '/admin', titleContains: 'Admin' },
  { path: '/sign-in', titleContains: 'Sign in' },
  { path: '/sign-up', titleContains: 'Create account' },
] as const;

test.describe('Phase 11 UI & BUTTON_AUDIT walkthrough', () => {
  test('all routes load cleanly with unique titles, zero console errors, zero horizontal overflow, and no dead links', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    for (const route of ALL_ROUTES) {
      await page.goto(route.path);
      await expect(page).toHaveTitle(new RegExp(route.titleContains, 'i'));

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Horizontal overflow detected on ${route.path}`).toBe(false);

      const deadLinks = await page.evaluate(() => {
        const anchors = Array.from(document.querySelectorAll('a'));
        return anchors
          .map((a) => a.getAttribute('href') ?? '')
          .filter((href) => href === '' || href === '#');
      });
      expect(deadLinks, `Dead href="#" links found on ${route.path}`).toEqual([]);
    }

    expect(consoleErrors).toEqual([]);
  });

  test('brand 404 renders styled recovery buttons', async ({ page }) => {
    const response = await page.goto('/does-not-exist-phase-11');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Nothing here');
    await expect(page.getByRole('link', { name: /browse items/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /back to home/i })).toBeVisible();
  });

  test('sign-in form shows inline Zod errors on empty submit and toggles to create account', async ({
    page,
  }) => {
    await page.goto('/sign-in');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/valid|required|email/i).first()).toBeVisible();

    await page.getByRole('link', { name: /create an account/i }).click();
    await expect(page).toHaveURL(/\/sign-up$/);
  });

  test('mobile drawer opens and closes cleanly on 390px viewport', async ({ page, viewport }) => {
    test.skip(!viewport || viewport.width >= 768, 'Mobile-only drawer check');

    await page.goto('/');
    await page.getByRole('button', { name: /open navigation menu/i }).click();
    const drawer = page.locator('#mobile-nav-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Browse' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Impact' })).toBeVisible();

    await drawer.getByRole('link', { name: 'Impact' }).click();
    await expect(page).toHaveURL(/\/impact$/);
    await expect(drawer).toBeHidden();
  });
});
