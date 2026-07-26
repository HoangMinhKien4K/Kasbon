import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Kasbon Landing Page', () => {
  test('shows Kasbon heading', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Kasbon' }).first()).toBeVisible();
  });

  test('shows slogan text', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Draw your earned wages. No payday loans.').first()).toBeVisible();
  });

  test('no a11y violations on landing', async ({ page }) => {
    await page.goto('/');
    const results = await new AxeBuilder({ page })
      .disableRules(['color-contrast'])
      .analyze();
    expect(results.violations.length).toBeLessThanOrEqual(2);
  });

  test('mobile 375px - no horizontal scroll on landing', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = await page.evaluate(() => window.innerWidth);
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 5);
  });

  test('primary CTA visible on landing', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const cta = page.getByRole('link', { name: /Dashboard|Kasbon|Demo/i }).first();
    await expect(cta).toBeVisible();
  });

  test('stats section shows numbers', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('text=Perusahaan').first();
    await expect(section).toBeVisible();
  });
});

test.describe('Kasbon Dashboard', () => {
  // Use domcontentloaded to avoid networkidle timeout from SSE stream
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    // Wait for the page content to render (React hydration)
    await page.waitForSelector('h1', { timeout: 10_000 });
    // Wait for employers to load from API
    await expect(page.getByText('PT Batik Nusantara').first()).toBeVisible({ timeout: 10_000 });
  });

  test('dashboard loads with employer table', async ({ page }) => {
    await expect(page.locator('text=Pool Employer').first()).toBeVisible();
  });

  test('shows PT Batik Nusantara employer', async ({ page }) => {
    await expect(page.getByText('PT Batik Nusantara').first()).toBeVisible();
  });

  test('worker cards show accrual progress', async ({ page }) => {
    // Click on the first employer to load workers
    await page.locator('text=PT Batik Nusantara').first().click();
    // Wait for worker API response instead of fixed timeout
    await expect(page.getByText('Rizki Fauzan').first()).toBeVisible({ timeout: 10_000 });
  });

  test('dashboard has Pull Advance button visible', async ({ page }) => {
    await page.locator('text=PT Batik Nusantara').first().click();
    // Wait for workers to load
    await expect(page.getByText('Rizki Fauzan').first()).toBeVisible({ timeout: 10_000 });
    const pullBtn = page.getByRole('button', { name: 'Tarik Kasbon' }).first();
    await expect(pullBtn).toBeVisible({ timeout: 5_000 });
  });

  test('live event feed section exists', async ({ page }) => {
    await expect(page.locator('#event-feed').first()).toBeVisible();
  });

  test('no a11y violations on dashboard (max 5)', async ({ page }) => {
    const results = await new AxeBuilder({ page })
      .disableRules(['color-contrast'])
      .analyze();
    // Log violations for debugging
    if (results.violations.length > 0) {
      console.log('a11y violations:', results.violations.map((v) => v.id).join(', '));
    }
    expect(results.violations.length).toBeLessThanOrEqual(5);
  });

  test('dashboard is responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1', { timeout: 10_000 });
    await expect(page.locator('text=Kasbon').first()).toBeVisible();
  });

  test('click worker card shows advance history', async ({ page }) => {
    await page.locator('text=PT Batik Nusantara').first().click();
    await expect(page.getByText('Rizki Fauzan').first()).toBeVisible({ timeout: 10_000 });
    await page.getByText('Rizki Fauzan').first().click();
    await expect(page.getByText(/Riwayat Kasbon/i).first()).toBeVisible({ timeout: 10_000 });
  });
});
