/**
 * A11y Testing Fixtures for E2E Tests
 *
 * Chains from base-fixtures.ts to inherit all wall bypasses
 * (TOS mock, consent cookies, visitor ID, accessibility API mocks).
 * Adds a11y-specific setup: NEXT_LOCALE cookie, mirrorbuddy-a11y cookie.
 *
 * Usage:
 * ```typescript
 * import { test, expect, toLocalePath } from './fixtures/a11y-fixtures';
 * ```
 */

/* eslint-disable react-hooks/rules-of-hooks */
// Note: 'use' is a Playwright fixture callback, not React's use hook
import { test as base, expect } from './base-fixtures';
import type { Locale } from '@/i18n/config';

const DEFAULT_LOCALE: Locale = 'it';

export const toLocalePath = (path: string, locale: Locale = DEFAULT_LOCALE) => {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (cleanPath === '/') {
    return `/${locale}`;
  }
  return `/${locale}${cleanPath}`;
};

/**
 * A11y test fixture extending base-fixtures.
 *
 * Base-fixtures already provides: TOS mock, consent localStorage,
 * trial consent cookie, visitor cookie, trial session mock,
 * accessibility settings API mocks.
 *
 * This adds a11y-specific cookies: NEXT_LOCALE and mirrorbuddy-a11y.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.context().addCookies([
      {
        name: 'NEXT_LOCALE',
        value: DEFAULT_LOCALE,
        domain: 'localhost',
        path: '/',
        sameSite: 'Lax',
      },
      {
        name: 'mirrorbuddy-a11y',
        value: encodeURIComponent(
          JSON.stringify({
            version: '1',
            activeProfile: null,
            overrides: {},
            browserDetectedApplied: true,
          }),
        ),
        domain: 'localhost',
        path: '/',
        sameSite: 'Lax',
      },
    ]);

    await use(page);
  },
});

/**
 * Open the a11y quick panel reliably in CI.
 *
 * SSR renders the floating button before React hydrates the onClick handler.
 * A single click may fire before hydration completes, leaving the panel closed.
 * This helper retries the click once if the panel doesn't appear promptly.
 */
export async function openA11yPanel(page: import('@playwright/test').Page) {
  const button = page.locator('[data-testid="a11y-floating-button"]');
  await expect(button).toBeVisible({ timeout: 20000 });

  const panel = page.locator('[data-testid="a11y-quick-panel"]');

  const clickAndWait = async (timeoutMs: number) => {
    await button.click();
    return panel
      .waitFor({ state: 'visible', timeout: timeoutMs })
      .then(() => true)
      .catch(() => false);
  };

  // First attempt: wait 3s for panel. If not visible, click again (hydration lag).
  let appeared = await clickAndWait(5000);
  if (!appeared) {
    await page.waitForTimeout(1000);
    appeared = await clickAndWait(20000);
  }

  if (!appeared) {
    await page.waitForLoadState('domcontentloaded');
    appeared = await clickAndWait(60000);
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const expanded = await button.getAttribute('aria-expanded');
    if (expanded === 'true') {
      break;
    }
    await button.click();
    await page.waitForTimeout(1000);
  }

  await expect(button).toHaveAttribute('aria-expanded', 'true', {
    timeout: 60000,
  });
  await expect(panel).toBeVisible({ timeout: 60000 });

  return { button, panel };
}

/**
 * Wait for all running CSS/Web Animations to finish before an axe-core scan.
 *
 * MirrorBuddy's home cards and dialogs fade/slide in via Framer Motion
 * (opacity 0->1 over ~300ms). axe-core's color-contrast check measures
 * computed style at the instant it runs — mid-animation, an interpolated
 * partial opacity blends foreground text toward the background and can
 * trip a contrast violation that doesn't exist in the settled UI (the real
 * WCAG requirement is about the resting state, not an in-flight transition).
 * Without this wait, a scan can race the animation and false-positive.
 */
export async function waitForAnimationsToFinish(page: import('@playwright/test').Page) {
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished)).catch(() => {}),
  );
  // Framer Motion animates opacity from JavaScript (not Web Animations), so also
  // wait until no element is mid-fade, sampled over a quiet window that outlasts
  // the delayed entrance animations.
  await page.evaluate(async () => {
    const midFade = () =>
      Array.from(document.querySelectorAll<HTMLElement>('[style*="opacity"]')).some((el) => {
        const opacity = Number(getComputedStyle(el).opacity);
        return opacity > 0 && opacity < 1;
      });
    let calm = 0;
    const deadline = Date.now() + 5000;
    while (calm < 4 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      calm = midFade() ? 0 : calm + 1;
    }
  });
}

/** Waits until the OpenDyslexic face is actually loaded and applied to the body. */
export async function waitForDyslexiaFont(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(() => document.fonts.load('16px OpenDyslexic'));
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).fontFamily))
    .toContain('OpenDyslexic');
  expect(await page.evaluate(() => document.fonts.check('16px OpenDyslexic'))).toBe(true);
}

export { expect };
