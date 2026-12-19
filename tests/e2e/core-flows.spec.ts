import path from 'node:path';
import { expect, test } from '@playwright/test';

const HAS_LIVE_SUPABASE = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('your-project-ref'),
);

const ALLOWED_DOMAIN = process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN ?? 'college.edu';
const SAMPLE_PHOTO = path.join(__dirname, 'fixtures', 'sample-photo.png');

test.describe('Phase 11 core E2E flows', () => {
  test('(g) blocked-domain signup shows inline validation error', async ({ page }) => {
    await page.goto('/sign-up');

    await page.getByLabel(/full name/i).fill('Outside Visitor');
    await page.getByLabel(/email/i).fill('outside.visitor@gmail.com');
    await page.getByLabel(/^password$/i).fill('StrongPass!2026');
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page.getByText(new RegExp(`@${ALLOWED_DOMAIN}`, 'i')).first()).toBeVisible();
  });

  test('(h) logged-out visits to protected routes redirect to sign-in when auth is active', async ({
    page,
  }) => {
    const protectedRoutes = [
      '/list',
      '/dashboard',
      '/notifications',
      '/saved',
      '/profile',
      '/admin',
    ];

    for (const route of protectedRoutes) {
      await page.goto(route);
      if (HAS_LIVE_SUPABASE) {
        await expect(page).toHaveURL(new RegExp(`/sign-in\\?next=${encodeURIComponent(route)}`));
      } else {
        // Without Supabase env vars, protected screens render a calm setup state (never 500)
        await expect(page.locator('main')).toBeVisible();
        await expect(page.getByText(/supabase/i).first()).toBeVisible();
      }
    }
  });

  test('(a-f) full reuse lifecycle: signup -> list photo -> request -> approve -> handover -> impact updates', async ({
    browser,
    page,
  }) => {
    test.skip(
      !HAS_LIVE_SUPABASE,
      'Requires live Supabase env (NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY) and applied migrations 0001–0010.',
    );

    const runId = Date.now();
    const ownerEmail = `e2e-owner-${runId}@${ALLOWED_DOMAIN}`;
    const requesterEmail = `e2e-requester-${runId}@${ALLOWED_DOMAIN}`;
    const password = `ReUseHubE2E!${runId}`;
    const itemTitle = `E2E Lab Multimeter ${runId}`;

    // Read initial campus impact total
    await page.goto('/impact');
    const impactBeforeText = await page
      .getByTestId('campus-impact-total')
      .textContent()
      .catch(() => '0');
    const impactBefore = Number((impactBeforeText ?? '0').replace(/[^\d]/g, '')) || 0;

    // (a) Owner signs up
    await page.goto('/sign-up');
    await page.getByLabel(/full name/i).fill('E2E Owner');
    await page.getByLabel(/email/i).fill(ownerEmail);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/dashboard|\/browse/);

    // (b) Owner lists an item with a photo
    await page.goto('/list');
    await page.locator('input[type="file"]').setInputFiles(SAMPLE_PHOTO);
    await page.getByLabel(/item name|title/i).fill(itemTitle);
    await page.getByLabel(/pickup spot/i).fill('IDEA Lab Desk 2');
    await page.getByRole('button', { name: /list item/i }).click();
    await expect(page).toHaveURL(/\/items\/[0-9a-f-]{36}$/i);
    const itemUrl = page.url();

    // (c) Second user signs up in isolated context & requests the item
    const requesterContext = await browser.newContext();
    const requesterPage = await requesterContext.newPage();
    await requesterPage.goto('/sign-up');
    await requesterPage.getByLabel(/full name/i).fill('E2E Requester');
    await requesterPage.getByLabel(/email/i).fill(requesterEmail);
    await requesterPage.getByLabel(/^password$/i).fill(password);
    await requesterPage.getByRole('button', { name: /create account/i }).click();
    await expect(requesterPage).toHaveURL(/\/dashboard|\/browse/);

    await requesterPage.goto(itemUrl);
    await requesterPage.getByLabel(/message/i).fill('Need this multimeter for our IDEA Lab demo.');
    await requesterPage.getByRole('button', { name: /request this item/i }).click();
    await expect(requesterPage.getByRole('button', { name: /requested/i })).toBeVisible();

    // (d) Owner approves the request on dashboard
    await page.goto('/dashboard');
    await page
      .getByRole('button', { name: /approve/i })
      .first()
      .click();
    await page.getByRole('button', { name: /confirm approve/i }).click();
    await expect(page.getByText(/reserved|approved/i).first()).toBeVisible();

    // (e) Both parties confirm handover
    await page
      .getByRole('button', { name: /confirm handover/i })
      .first()
      .click();
    await page
      .getByRole('button', { name: /yes, confirm/i })
      .first()
      .click();

    await requesterPage.goto(itemUrl);
    await requesterPage
      .getByRole('button', { name: /confirm handover/i })
      .first()
      .click();
    await requesterPage
      .getByRole('button', { name: /yes, confirm/i })
      .first()
      .click();
    await expect(requesterPage.getByText(/handed over/i).first()).toBeVisible();

    // (f) Campus impact numbers update
    await page.goto('/impact');
    const impactAfterText = await page
      .getByTestId('campus-impact-total')
      .textContent()
      .catch(() => '0');
    const impactAfter = Number((impactAfterText ?? '0').replace(/[^\d]/g, '')) || 0;
    expect(impactAfter).toBeGreaterThanOrEqual(impactBefore + 1);

    await requesterContext.close();
  });
});
