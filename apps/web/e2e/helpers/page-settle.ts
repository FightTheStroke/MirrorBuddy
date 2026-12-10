import type { Page } from '@playwright/test';

/**
 * Waits until the main frame stops navigating.
 *
 * Outside production the first visit creates a guest session, and the identity
 * provider reloads the page once when the account changes. Checks that start
 * before that reload (axe, page.reload) race it and fail with "Execution context
 * was destroyed" or ERR_ABORTED, so wait for a quiet window first.
 */
export async function waitForSettledPage(
  page: Page,
  { quietMs = 1000, timeoutMs = 15000 }: { quietMs?: number; timeoutMs?: number } = {},
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  await page.waitForLoadState('load');
  while (Date.now() < deadline) {
    const navigated = await page
      .waitForEvent('framenavigated', {
        predicate: (frame) => frame === page.mainFrame(),
        timeout: Math.min(quietMs, Math.max(1, deadline - Date.now())),
      })
      .then(
        () => true,
        () => false,
      );
    if (!navigated) return;
    await page.waitForLoadState('load');
  }
  throw new Error(`Page kept navigating for ${timeoutMs} ms`);
}
