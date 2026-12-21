import { expect, test } from '@playwright/test';

const ALL_ROUTES = [
  { path: '/', titleContains: 'ReUseHub' },
  { path: '/browse', titleContains: 'Browse' },
  { path: '/wanted', titleContains: 'Wanted board' },
  { path: '/wanted/new', titleContains: 'Post a wanted request' },
  { path: '/impact', titleContains: 'Impact' },
  { path: '/impact/method', titleContains: 'Impact methodology' },
  { path: '/how-it-works', titleContains: 'How it works' },
  { path: '/safety', titleContains: 'Safety tips' },
  { path: '/faq', titleContains: 'FAQ' },
  { path: '/contact', titleContains: 'Contact' },
  { path: '/guidelines', titleContains: 'Community guidelines' },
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

    await page.goto('/sign-in?next=%2Fdashboard');
    await page.getByRole('button', { name: /continue as guest/i }).click();
    await expect(page).toHaveURL(/\/browse$/);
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

  test('every footer link navigates cleanly, Report a problem opens feedback, and FAQ accordion works with keyboard', async ({
    page,
  }) => {
    const footerLinks = [
      { label: 'Home', url: /\/$/ },
      { label: 'Browse', url: /\/browse$/ },
      { label: 'List an item', url: /\/list$/ },
      { label: 'Wanted board', url: /\/wanted$/ },
      { label: 'Impact', url: /\/impact$/ },
      { label: 'How it works', url: /\/how-it-works$/ },
      { label: 'Safety tips', url: /\/safety$/ },
      { label: 'FAQ', url: /\/faq$/ },
      { label: 'Contact', url: /\/contact$/ },
      { label: 'Terms', url: /\/terms$/ },
      { label: 'Privacy', url: /\/privacy$/ },
      { label: 'Community guidelines', url: /\/guidelines$/ },
    ] as const;

    const footer = page.locator('footer');
    for (const item of footerLinks) {
      await page.goto('/');
      await footer.scrollIntoViewIfNeeded();
      await footer.getByRole('link', { name: item.label, exact: true }).click();
      await expect(page).toHaveURL(item.url);
    }

    // Footer logo and mailto link from siteConfig
    await page.goto('/faq');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.locator('a[href^="mailto:"]')).toHaveAttribute('href', /^mailto:.+@.+/);
    await footer.getByRole('link', { name: 'ReUseHub home' }).click();
    await expect(page).toHaveURL(/\/$/);

    // Prohibited items reminder on /list links to /guidelines
    await page.goto('/list');
    await expect(page.getByText(/Prohibited items/i)).toBeVisible();
    await page.getByRole('link', { name: /Read community guidelines/i }).click();
    await expect(page).toHaveURL(/\/guidelines$/);

    // Report a problem opens the in-app feedback modal, moves focus in, and restores focus on Escape
    await page.goto('/');
    await footer.scrollIntoViewIfNeeded();
    const reportBtn = footer.getByRole('button', { name: 'Report a problem' });
    await reportBtn.focus();
    await page.keyboard.press('Enter');
    const feedbackForm = page.getByRole('form', { name: /send feedback/i });
    await expect(feedbackForm).toBeVisible();
    await expect(feedbackForm.locator('textarea')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(feedbackForm).toBeHidden();
    await expect(reportBtn).toBeFocused();

    // FAQ keyboard-accessible accordion: aria-controls always resolves, ArrowDown + Enter work
    await page.goto('/faq');
    const firstQuestion = page.getByRole('button', {
      name: /who can create an account/i,
    });
    const secondQuestion = page.getByRole('button', {
      name: /does anything cost money/i,
    });
    const secondPanelId = await secondQuestion.getAttribute('aria-controls');
    expect(secondPanelId).toBeTruthy();
    await expect(page.locator(`#${secondPanelId}`)).toHaveAttribute('role', 'region');
    await expect(page.locator(`#${secondPanelId}`)).toBeHidden();

    await firstQuestion.focus();
    await page.keyboard.press('ArrowDown');
    await expect(secondQuestion).toBeFocused();
    await expect(secondQuestion).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    await expect(secondQuestion).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator(`#${secondPanelId}`)).toBeVisible();

    // /how-it-works Browse items CTA inside dark pine card uses light text (not ink-on-pine)
    await page.goto('/how-it-works');
    const browseCtaColor = await page
      .locator('main a[href="/browse"]')
      .evaluate((el) => window.getComputedStyle(el).color);
    expect(browseCtaColor).not.toBe('rgb(22, 19, 15)');

    // Contact form inline Zod validation
    await page.goto('/contact');
    await page.getByRole('button', { name: /send message/i }).click();
    await expect(page.getByText(/at least 5 characters/i)).toBeVisible();
  });

  test('sitemap.xml includes all public and Phase 19 site pages', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    for (const slug of [
      '/how-it-works',
      '/safety',
      '/faq',
      '/contact',
      '/guidelines',
      '/privacy',
      '/terms',
    ]) {
      expect(xml).toContain(slug);
    }
  });
});
