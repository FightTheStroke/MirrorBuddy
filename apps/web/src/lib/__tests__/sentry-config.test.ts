/**
 * Tests for Sentry configuration files
 * Verifies that Sentry.init is called with correct parameters in different environments
 *
 * F-07: Unit test for enabled=true when NODE_ENV=production + DSN present
 * F-08: Unit test for beforeSend NOT dropping events in production
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock @sentry/nextjs before importing configs
// Must mock ALL integrations used in the configs to avoid "not a function" errors
vi.mock('@sentry/nextjs', () => ({
  init: vi.fn(),
  // Client integrations
  replayIntegration: vi.fn(() => ({ name: 'Replay' })),
  captureConsoleIntegration: vi.fn(() => ({ name: 'CaptureConsole' })),
  browserTracingIntegration: vi.fn(() => ({ name: 'BrowserTracing' })),
  feedbackIntegration: vi.fn(() => ({ name: 'Feedback' })),
  httpClientIntegration: vi.fn(() => ({ name: 'HttpClient' })),
  globalHandlersIntegration: vi.fn(() => ({ name: 'GlobalHandlers' })),
  linkedErrorsIntegration: vi.fn(() => ({ name: 'LinkedErrors' })),
  dedupeIntegration: vi.fn(() => ({ name: 'Dedupe' })),
  // Server integrations
  onUnhandledRejectionIntegration: vi.fn(() => ({ name: 'OnUnhandledRejection' })),
  onUncaughtExceptionIntegration: vi.fn(() => ({ name: 'OnUncaughtException' })),
  httpIntegration: vi.fn(() => ({ name: 'Http' })),
  prismaIntegration: vi.fn(() => ({ name: 'Prisma' })),
}));

// Sentry 11 collects personal data unless dataCollection says otherwise (GDPR, COPPA).
function expectNoPersonalData(initCall: { dataCollection?: unknown }) {
  expect(initCall.dataCollection).toMatchObject({
    userInfo: false,
    cookies: false,
    httpBodies: [],
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
  });
}

type HeaderRule = { allow?: string[]; deny?: string[] };

// Mirrors how Sentry applies `dataCollection.httpHeaders`: case-insensitive substring match.
function headerIsSent(name: string, rule: HeaderRule): boolean {
  const key = name.toLowerCase();
  if (rule.allow) return rule.allow.some((term) => key.includes(term.toLowerCase()));
  return !(rule.deny ?? []).some((term) => key.includes(term.toLowerCase()));
}

describe('SENTRY_DATA_COLLECTION http headers', () => {
  it.each(['request', 'response'] as const)('%s headers are an allowlist', async (direction) => {
    const { SENTRY_DATA_COLLECTION } = await import('@/lib/sentry/data-collection');
    const rule = SENTRY_DATA_COLLECTION.httpHeaders[direction] as HeaderRule;
    expect(rule.allow).toBeDefined();
    expect(rule.deny).toBeUndefined();

    for (const name of ['X-Vercel-Proxied-For', 'X-Some-New-Proxy-For', 'Referer', 'X-Real-Ip']) {
      expect(headerIsSent(name, rule), name).toBe(false);
    }
    for (const name of ['Content-Type', 'User-Agent', 'X-Vercel-Id']) {
      expect(headerIsSent(name, rule), name).toBe(true);
    }
  });
});

describe('sentry.client.config', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    // Mock navigator and window for client config
    Object.defineProperty(global, 'navigator', {
      writable: true,
      value: {
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
        onLine: true,
      },
    });
    Object.defineProperty(global, 'window', {
      writable: true,
      value: { innerWidth: 1920, innerHeight: 1080 },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('calls init with enabled=true when on Vercel and DSN present (F-07)', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.client.config');

    expect(Sentry.init).toHaveBeenCalledTimes(1);
    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    expect(initCall.enabled).toBe(true);
    expect(initCall.dsn).toBe('https://test@sentry.io/123');
    expectNoPersonalData(initCall);
  });

  // Used to assert the opposite. Browser reporting keyed off a build-time
  // variable that the promoted bundle never carried, so the live site reported
  // nothing for months while this test called that the correct behaviour.
  it('never records sessions: the privacy notice allows replay only with explicit consent', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.client.config');

    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    const replayRates = initCall as {
      replaysSessionSampleRate?: number;
      replaysOnErrorSampleRate?: number;
    };
    expect(replayRates.replaysSessionSampleRate ?? 0).toBe(0);
    expect(replayRates.replaysOnErrorSampleRate ?? 0).toBe(0);
    expect(Sentry.replayIntegration).not.toHaveBeenCalled();
    const names = (initCall.integrations as Array<{ name: string }>).map((i) => i.name);
    expect(names).not.toContain('Replay');
  });

  it('calls init with enabled=true for a production bundle carrying a DSN', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.client.config');

    expect(Sentry.init).toHaveBeenCalledTimes(1);
    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    expect(initCall.enabled).toBe(true);
  });

  it('beforeSend returns event (never null) in production (F-08)', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.client.config');

    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    const beforeSend = initCall.beforeSend!;

    const mockEvent = { message: 'Test error', tags: {} } as any;
    const mockHint = { originalException: new Error('Test') };

    const result = beforeSend(mockEvent, mockHint);
    expect(result).not.toBeNull();
    expect(result).toBe(mockEvent);
  });

  it('beforeSend tags hydration errors', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.client.config');

    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    const beforeSend = initCall.beforeSend!;

    const mockEvent = { message: 'Hydration failed', tags: {} } as any;
    const mockHint = { originalException: new Error('Hydration failed') };

    const result = beforeSend(mockEvent, mockHint);
    expect((result as any)?.tags).toHaveProperty('errorType', 'hydration');
  });

  it('beforeSend tags digest errors', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.client.config');

    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    const beforeSend = initCall.beforeSend!;

    const mockEvent = { message: 'Render error', tags: {} } as any;
    const errorWithDigest = Object.assign(new Error('Render error'), {
      digest: 'abc123',
    });
    const mockHint = { originalException: errorWithDigest };

    const result = beforeSend(mockEvent, mockHint);
    expect((result as any)?.tags).toHaveProperty('digest', 'abc123');
    expect((result as any)?.tags).toHaveProperty('errorType', 'next-digest');
  });

  it('SENTRY_FORCE_ENABLE escape hatch enables in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_FORCE_ENABLE', 'true');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.client.config');

    expect(Sentry.init).toHaveBeenCalledTimes(1);
    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    expect(initCall.enabled).toBe(true);
  });

  it('does not call init when DSN is missing', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    // No DSN set

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.client.config');

    expect(Sentry.init).not.toHaveBeenCalled();
  });
});

describe('sentry.server.config', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    // Mock process.version for server config
    Object.defineProperty(process, 'version', {
      writable: true,
      value: 'v20.0.0',
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('calls init with enabled=true when on Vercel and DSN present (F-07)', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.server.config');

    expect(Sentry.init).toHaveBeenCalledTimes(1);
    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    expect(initCall.enabled).toBe(true);
    expect(initCall.dsn).toBe('https://test@sentry.io/123');
    expectNoPersonalData(initCall);
  });

  it('does not trace Vercel platform pings', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.server.config');

    const options = vi.mocked(Sentry.httpIntegration).mock.calls[0]?.[0];
    const ignore = options?.ignoreIncomingRequests;
    expect(ignore?.('/_vercel/ping', {} as never)).toBe(true);
    expect(ignore?.('/api/user', {} as never)).toBe(false);
  });

  it('calls init with enabled=false when not on Vercel', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.server.config');

    expect(Sentry.init).toHaveBeenCalledTimes(1);
    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    expect(initCall.enabled).toBe(false);
  });

  it('beforeSend returns event (never null) (F-08)', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.server.config');

    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    const beforeSend = initCall.beforeSend!;

    const mockEvent = { message: 'Server error', tags: {} } as any;
    const mockHint = { originalException: new Error('Server error') };

    const result = beforeSend(mockEvent, mockHint);
    expect(result).not.toBeNull();
    expect(result).toBe(mockEvent);
  });

  it('beforeSend tags SSR digest errors', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.server.config');

    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    const beforeSend = initCall.beforeSend!;

    const mockEvent = { message: 'SSR error', tags: {} } as any;
    const errorWithDigest = { digest: 'ssr123' };
    const mockHint = { originalException: errorWithDigest };

    const result = beforeSend(mockEvent, mockHint);
    expect((result as any)?.tags).toHaveProperty('digest', 'ssr123');
    expect((result as any)?.tags).toHaveProperty('errorType', 'ssr-render');
  });

  it('SENTRY_FORCE_ENABLE does not bypass local server isolation', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');
    vi.stubEnv('SENTRY_FORCE_ENABLE', 'true');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.server.config');

    expect(Sentry.init).toHaveBeenCalledTimes(1);
    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    expect(initCall.enabled).toBe(false);
  });

  it('does not call init when DSN is missing', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    // No DSN set

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.server.config');

    expect(Sentry.init).not.toHaveBeenCalled();
  });
});

describe('sentry.edge.config', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('calls init with enabled=true when on Vercel and DSN present (F-07)', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.edge.config');

    expect(Sentry.init).toHaveBeenCalledTimes(1);
    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    expect(initCall.enabled).toBe(true);
    expect(initCall.dsn).toBe('https://test@sentry.io/123');
    expectNoPersonalData(initCall);
  });

  it('calls init with enabled=false when not on Vercel', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.edge.config');

    expect(Sentry.init).toHaveBeenCalledTimes(1);
    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    expect(initCall.enabled).toBe(false);
  });

  it('beforeSend returns event (never null) (F-08)', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.edge.config');

    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    const beforeSend = initCall.beforeSend!;

    const mockEvent = { message: 'Edge error', tags: {} } as any;
    const mockHint = { originalException: new Error('Edge error') };

    const result = beforeSend(mockEvent, mockHint);
    expect(result).not.toBeNull();
    expect(result).toBe(mockEvent);
  });

  it('beforeSend tags edge errors with runtime', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.edge.config');

    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    const beforeSend = initCall.beforeSend!;

    const mockEvent = { message: 'Edge error', tags: {} } as any;
    const mockHint = { originalException: new Error('Edge error') };

    const result = beforeSend(mockEvent, mockHint);
    expect((result as any)?.tags).toHaveProperty('runtime', 'edge');
  });

  it('SENTRY_FORCE_ENABLE does not bypass local edge isolation', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://test@sentry.io/123');
    vi.stubEnv('SENTRY_FORCE_ENABLE', 'true');

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.edge.config');

    expect(Sentry.init).toHaveBeenCalledTimes(1);
    const initCall = vi.mocked(Sentry.init).mock.calls[0][0];
    expect(initCall.enabled).toBe(false);
  });

  it('does not call init when DSN is missing', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    // No DSN set

    const Sentry = await import('@sentry/nextjs');
    await import('../../../sentry.edge.config');

    expect(Sentry.init).not.toHaveBeenCalled();
  });
});
