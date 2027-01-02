import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const flag = vi.hoisted(() => ({ enabled: true }));
const limit = vi.hoisted(() => ({ success: true }));

vi.mock('@/lib/feature-flags/feature-flags-service', () => ({
  isFeatureEnabled: () => ({ enabled: flag.enabled }),
}));
vi.mock('@/lib/api/middlewares', () => ({
  pipe: () => (handler: (ctx: { req: Request }) => Promise<Response>) => (req: Request) =>
    handler({ req }),
  withSentry: () => undefined,
  withCSRF: undefined,
}));
vi.mock('@/lib/rate-limit', () => ({
  checkRateLimitAsync: async () => ({ success: limit.success, resetTime: Date.now() + 1000 }),
  getClientIdentifier: () => '1.2.3.4',
  RATE_LIMITS: { REALTIME_TOKEN: { maxRequests: 30, windowMs: 60000 } },
  rateLimitResponse: () => new Response('{}', { status: 429 }),
}));
vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
  },
}));
vi.mock('@/lib/tracing', () => ({
  getRequestId: () => 'req-1',
  getRequestLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}));

const KEY = 'super-secret-speech-key';
const req = () => new Request('http://localhost/api/speech/token', { method: 'POST' });

async function call() {
  const { POST } = await import('./route');
  return (POST as unknown as (r: Request) => Promise<Response>)(req());
}

describe('POST /api/speech/token', () => {
  beforeEach(() => {
    flag.enabled = true;
    limit.success = true;
    process.env.AZURE_SPEECH_KEY = ` ${KEY} `;
    process.env.AZURE_SPEECH_REGION = 'swedencentral';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('jwt-token-value', { status: 200 })),
    );
  });
  afterEach(() => {
    delete process.env.AZURE_SPEECH_KEY;
    delete process.env.AZURE_SPEECH_REGION;
    vi.unstubAllGlobals();
  });

  it('returns a short-lived token and region, never the key', async () => {
    const res = await call();
    const text = await res.text();
    expect(res.status).toBe(200);
    expect(text).not.toContain(KEY);
    const body = JSON.parse(text);
    expect(body.token).toBe('jwt-token-value');
    expect(body.region).toBe('swedencentral');
    expect(body.expiresInSeconds).toBeGreaterThan(0);
    expect(body.expiresInSeconds).toBeLessThanOrEqual(600);
    const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe('https://swedencentral.api.cognitive.microsoft.com/sts/v1.0/issueToken');
    expect((init as RequestInit).headers).toMatchObject({ 'Ocp-Apim-Subscription-Key': KEY });
  });

  it('is 404 when the feature flag is off and never calls Azure', async () => {
    flag.enabled = false;
    const res = await call();
    expect(res.status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('is 503 without leaking details when the key is missing', async () => {
    delete process.env.AZURE_SPEECH_KEY;
    const res = await call();
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain('AZURE_SPEECH_KEY');
  });

  it('rejects a non-EU or malformed region', async () => {
    process.env.AZURE_SPEECH_REGION = 'eastus';
    expect((await call()).status).toBe(503);
    process.env.AZURE_SPEECH_REGION = 'x.evil.com/';
    expect((await call()).status).toBe(503);
  });

  it('is 429 when rate limited', async () => {
    limit.success = false;
    expect((await call()).status).toBe(429);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('is 502 when Azure refuses, without echoing the upstream body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(`denied ${KEY}`, { status: 401 })),
    );
    const res = await call();
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain(KEY);
  });

  it('is 502 when the network call throws', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('boom'))),
    );
    expect((await call()).status).toBe(502);
  });
});
