import { randomUUID } from 'node:crypto';
import { request } from '@playwright/test';

const PROBES: ReadonlyArray<{ method: string; path: () => string }> = [
  { method: 'GET', path: () => '/api/session' },
  { method: 'GET', path: () => `/api/e2e-readiness-${randomUUID()}` },
  { method: 'POST', path: () => `/api/e2e-readiness-${randomUUID()}/nested` },
];

const CLEAN_ROUNDS = 3;

/**
 * Waits until the served application answers every kind of first request a spec
 * makes, using the same HTTP client the specs use.
 *
 * Playwright's `webServer.url` probe only proves that the port accepts one plain
 * request. The first API calls of a worker can still hit a server whose route
 * handlers and connection pool are not warm, and the failure then surfaces as a
 * transport error (ECONNRESET) in whichever spec happens to run first.
 * Only transport errors count as "not ready": any HTTP status is a valid answer.
 */
export async function waitForServerReady(
  baseURL: string,
  { timeoutMs = 60_000, intervalMs = 500 }: { timeoutMs?: number; intervalMs?: number } = {},
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let cleanRounds = 0;
  let lastError = 'no probe ran';
  while (cleanRounds < CLEAN_ROUNDS) {
    const context = await request.newContext({ baseURL });
    try {
      for (const probe of PROBES) {
        await context.fetch(probe.path(), { method: probe.method });
      }
      cleanRounds++;
    } catch (error) {
      cleanRounds = 0;
      lastError = error instanceof Error ? error.message : String(error);
    } finally {
      await context.dispose();
    }
    if (cleanRounds === CLEAN_ROUNDS) return;
    if (Date.now() >= deadline) {
      throw new Error(`Server at ${baseURL} was not ready after ${timeoutMs} ms: ${lastError}`);
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}
