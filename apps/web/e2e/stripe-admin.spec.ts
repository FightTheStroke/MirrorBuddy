/**
 * E2E Tests - Admin Billing Management
 * Task: T1-16 (F-26 through F-30)
 *
 * Every page under test reads the database only; Stripe is called solely when a sync
 * button is pressed, which these tests never do. The admin session comes from the owned
 * `adminPage` fixture (a marked test account), so no Stripe key or real login is needed.
 */

import type { Page } from '@playwright/test';
import { test, expect } from './fixtures/auth-fixtures';

test.describe('Admin Tier Management', () => {
  test('should display tier list page', async ({ adminPage: page }) => {
    await page.goto('/admin/tiers');

    // The page title lives in the admin layout; the page itself is the tier table
    // Verify tier table exists
    await expect(page.locator('table')).toBeVisible();

    // Verify existing tiers are shown
    await expect(page.getByText(/trial|prova/i).first()).toBeVisible();
    await expect(page.getByText(/base/i).first()).toBeVisible();
    await expect(page.getByText(/pro/i).first()).toBeVisible();
  });

  test('should have create tier button', async ({ adminPage: page }) => {
    await page.goto('/admin/tiers');

    // Look for create button
    await expect(page.locator("a[href$='/admin/tiers/new']").first()).toBeVisible();
  });

  test('should have edit links for each tier', async ({ adminPage: page }) => {
    await page.goto('/admin/tiers');

    // Look for edit links
    const editLinks = page.locator("a:has-text('Edit'), a:has-text('Modifica')");
    await expect(editLinks.first()).toBeVisible();
  });

  test('should show the status column for each tier', async ({ adminPage: page }) => {
    await page.goto('/admin/tiers');

    // Features and pricing are edited in the tier form, not through separate links
    await expect(page.getByRole('columnheader', { name: /status|stato/i })).toBeVisible();
    await expect(page.getByText(/^(active|attivo)$/i).first()).toBeVisible();
  });

  test('should show the monthly price column', async ({ adminPage: page }) => {
    await page.goto('/admin/tiers');

    await expect(page.getByRole('columnheader', { name: /monthly price|prezzo mensile/i })).toBeVisible();
  });

  test('create tier page should load', async ({ adminPage: page }) => {
    await page.goto('/admin/tiers/new');

    // Verify form elements
    await expect(page.locator("input[name='code']")).toBeVisible();
    await expect(page.locator("input[name='name']")).toBeVisible();
    await expect(page.locator("button[type='submit']")).toBeVisible();
  });
});

test.describe('Admin Revenue Dashboard', () => {
  test('should display revenue dashboard', async ({ adminPage: page }) => {
    await page.goto('/admin/revenue');

    await expect(page).toHaveURL(/\/admin\/revenue/);
    await expect(page.getByText('MRR', { exact: true })).toBeVisible();
  });

  test('should show MRR metric', async ({ adminPage: page }) => {
    await page.goto('/admin/revenue');

    // Look for MRR
    await expect(page.getByText('MRR', { exact: true })).toBeVisible();
    await expect(page.getByText(/€/).first()).toBeVisible();
  });

  test('should show ARR metric', async ({ adminPage: page }) => {
    await page.goto('/admin/revenue');

    await expect(page.getByText('ARR', { exact: true })).toBeVisible();
  });

  test('should show churn rate', async ({ adminPage: page }) => {
    await page.goto('/admin/revenue');

    await expect(page.getByText(/churn/i).first()).toBeVisible();
    await expect(page.getByText(/%/).first()).toBeVisible();
  });

  test('should show LTV metric', async ({ adminPage: page }) => {
    await page.goto('/admin/revenue');

    await expect(page.getByText(/LTV/i).first()).toBeVisible();
  });

  test('should show subscription counts', async ({ adminPage: page }) => {
    await page.goto('/admin/revenue');

    await expect(page.getByText(/subscription|abbonament/i).first()).toBeVisible();
  });
});

test.describe('Admin Tax Configuration', () => {
  test('should display tax configuration page', async ({ adminPage: page }) => {
    await page.goto('/admin/tax');

    await expect(page).toHaveURL(/\/admin\/tax/);
    await expect(page.locator("input[type='number']").first()).toBeVisible();
  });

  test('should show EU countries', async ({ adminPage: page }) => {
    await page.goto('/admin/tax');

    // Verify EU countries are listed
    await expect(page.getByText(/italy|italia/i).first()).toBeVisible();
    await expect(page.getByText(/france|francia/i).first()).toBeVisible();
    await expect(page.getByText(/germany|germania/i).first()).toBeVisible();
  });

  test('should have VAT rate inputs', async ({ adminPage: page }) => {
    await page.goto('/admin/tax');

    // Look for number inputs for VAT rates
    const vatInputs = page.locator("input[type='number']");
    await expect(vatInputs.first()).toBeVisible();
  });

  test('should have reverse charge toggles', async ({ adminPage: page }) => {
    await page.goto('/admin/tax');

    // Look for checkboxes
    const checkboxes = page.locator("input[type='checkbox']");
    await expect(checkboxes.first()).toBeVisible();
  });

  test('should have Stripe sync buttons', async ({ adminPage: page }) => {
    await page.goto('/admin/tax');

    // Look for sync buttons
    const syncBtns = page.locator("button:has-text('Sync'), button:has-text('Sincronizza')");
    await expect(syncBtns.first()).toBeVisible();
  });
});

test.describe('Admin Feature Flags', () => {
  // Feature flags and model choices are configured in the tier edit form
  async function openFirstTierEditForm(page: Page) {
    await page.goto('/admin/tiers');
    await page.locator("a[href$='/edit']").first().click();
    await expect(page.getByRole('heading', { level: 1, name: /edit|modific/i })).toBeVisible();
  }

  test('should display the edit form for a tier', async ({ adminPage: page }) => {
    await openFirstTierEditForm(page);
  });

  test('should have feature toggles', async ({ adminPage: page }) => {
    await openFirstTierEditForm(page);

    // Look for checkboxes (feature toggles)
    await expect(page.locator("input[type='checkbox']").first()).toBeVisible();
  });

  test('should have model selection dropdowns', async ({ adminPage: page }) => {
    await openFirstTierEditForm(page);

    // Look for select elements (model dropdowns)
    await expect(page.locator('select').first()).toBeVisible();
  });
});
