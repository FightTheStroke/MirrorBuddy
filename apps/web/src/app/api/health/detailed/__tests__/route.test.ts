/**
 * An unauthorized probe of /api/health/detailed is an expected rejection: it is logged at
 * info level and the caller's IP address never reaches the logger (and so never Sentry).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const log = vi.hoisted(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }));

vi.mock('@/lib/db', () => ({ prisma: { $queryRaw: vi.fn() } }));
vi.mock('@/lib/version', () => ({ getAppVersion: () => '0.0.0-test' }));
vi.mock('@/lib/observability', () => ({ prometheusPushService: {} }));
vi.mock('@/lib/metrics/pool-metrics', () => ({
  getPoolMetrics: vi.fn(),
  getPoolUtilization: vi.fn(),
}));
vi.mock('@/lib/tracing', () => ({
  getRequestLogger: () => log,
  getRequestId: () => 'req-test',
}));
vi.mock('@/lib/api/middlewares', () => ({
  pipe:
    (..._m: Array<unknown>) =>
    (handler: (...args: unknown[]) => unknown) =>
    (...args: unknown[]) =>
      handler(...args),
  withSentry: () => async (_ctx: unknown, next: () => Promise<Response>) => next(),
}));

const ORIGINAL_ENV = process.env;

describe('/api/health/detailed - unauthorized access', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    process.env = { ...ORIGINAL_ENV };
    delete process.env.HEALTH_SECRET;
    delete process.env.HEALTH_ALLOWED_IPS;
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
  });

  afterEach(() => {
    process.env = ORIGINAL_ENV;
  });

  it('answers 401 and logs at info level without the caller IP', async () => {
    const { GET } = await import('../route');
    const request = new NextRequest('https://example.test/api/health/detailed', {
      headers: { 'x-forwarded-for': '203.0.113.7', 'x-real-ip': '203.0.113.7' },
    });

    const response = (await GET({ req: request } as never, undefined as never)) as Response;

    expect(response.status).toBe(401);
    expect(log.warn).not.toHaveBeenCalled();
    expect(log.info).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(log.info.mock.calls)).not.toContain('203.0.113.7');
    expect(log.info.mock.calls[0][1]).toBeUndefined();
  });
});
