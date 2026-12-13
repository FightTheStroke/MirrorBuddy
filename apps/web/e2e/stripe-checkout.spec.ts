/**
 * E2E Tests - Stripe Checkout Flow
 * Task: T1-10 (F-01 through F-05)
 *
 * Runs as part of the E2E job; no skip.
 */

import { test, expect } from './fixtures/base-fixtures';

test.describe('Stripe Checkout Flow', () => {
  test('should display pricing page with all tiers', async ({ page }) => {
    await page.goto('/pricing');

    // Verify page loads
    await expect(page.locator('h1')).toContainText(/pricing|piani|prezzi/i);

    // Verify all three tiers are displayed
    await expect(page.getByText(/trial|prova/i).first()).toBeVisible();
    await expect(page.getByText(/base/i).first()).toBeVisible();
    await expect(page.getByText(/pro/i).first()).toBeVisible();
  });

  test('should have CTA buttons for paid tiers', async ({ page }) => {
    await page.goto('/pricing');

    // Look for upgrade/subscribe buttons
    const ctaButtons = page.locator(
      "button:has-text('Upgrade'), button:has-text('Subscribe'), button:has-text('Abbonati'), a:has-text('Upgrade')",
    );

    // At least one CTA should exist for Pro tier
    await expect(ctaButtons.first()).toBeVisible();
  });

  test('should be responsive on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/pricing');

    // Page should still be functional
    await expect(page.locator('h1')).toBeVisible();

    // Tiers should be visible (may be stacked)
    await expect(page.getByText(/pro/i).first()).toBeVisible();
  });
});

test.describe('Webhook Integration', () => {
  test('webhook endpoint should exist', async ({ request }) => {
    // Verify webhook endpoint responds (will return 400 without valid signature)
    const response = await request.post('/api/webhooks/stripe', {
      headers: { 'Content-Type': 'application/json' },
      data: { type: 'test' },
    });

    // Should return 400 (bad signature) not 404
    expect([400, 401, 403]).toContain(response.status());
  });
});

test.describe('Billing Portal', () => {
  test('billing portal endpoint should exist', async ({ request }) => {
    // Verify endpoint exists (will return 401 without auth)
    const response = await request.post('/api/billing/portal');

    // Should return 401 (unauthorized) not 404
    expect([401, 403]).toContain(response.status());
  });
});
