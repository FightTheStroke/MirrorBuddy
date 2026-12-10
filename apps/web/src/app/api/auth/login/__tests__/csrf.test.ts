import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { generateCSRFToken, CSRF_TOKEN_COOKIE, CSRF_TOKEN_HEADER } from '@/lib/security';

vi.mock('@/lib/db', async () => {
  const { createMockPrisma } = await import('@/test/mocks/prisma');
  return { prisma: createMockPrisma() };
});
vi.mock('@/lib/rate-limit', () => ({
  checkRateLimitAsync: vi.fn().mockResolvedValue({ success: true }),
  getClientIdentifier: vi.fn().mockReturnValue('test-ip'),
  getRateLimitIdentifier: vi.fn().mockReturnValue('test-ip'),
  rateLimitResponse: vi.fn(),
  RATE_LIMITS: { AUTH_LOGIN: { limit: 5, window: 900 } },
}));
vi.mock('@/lib/logger', () => {
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn(), child: vi.fn() };
  log.child.mockReturnValue(log);
  return { logger: log };
});
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));

import { prisma } from '@/lib/db';
import { POST } from '../route';

const body = JSON.stringify({ email: 'a@example.test', password: 'pw' });
const ctx = { params: Promise.resolve({}) };
function login(headers: Record<string, string>) {
  return POST(
    new NextRequest('http://localhost/api/auth/login', { method: 'POST', headers, body }),
    ctx,
  );
}

describe('POST /api/auth/login CSRF and content type', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.user.findFirst).mockResolvedValue(null);
  });

  it('rejects a login without a CSRF token before touching credentials', async () => {
    const res = await login({ 'content-type': 'application/json' });
    expect(res.status).toBe(403);
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
  });

  it('rejects a token that does not match the cookie', async () => {
    const res = await login({
      'content-type': 'application/json',
      cookie: `${CSRF_TOKEN_COOKIE}=${generateCSRFToken()}`,
      [CSRF_TOKEN_HEADER]: generateCSRFToken(),
    });
    expect(res.status).toBe(403);
  });

  it('accepts a login carrying the double-submit token', async () => {
    const token = generateCSRFToken();
    const res = await login({
      'content-type': 'application/json',
      cookie: `${CSRF_TOKEN_COOKIE}=${token}`,
      [CSRF_TOKEN_HEADER]: token,
    });
    expect(res.status).toBe(401);
    expect(prisma.user.findFirst).toHaveBeenCalled();
  });

  it.each(['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data'])(
    'rejects %s bodies with 415 even with a valid token',
    async (type) => {
      const token = generateCSRFToken();
      const res = await login({
        'content-type': type,
        cookie: `${CSRF_TOKEN_COOKIE}=${token}`,
        [CSRF_TOKEN_HEADER]: token,
      });
      expect(res.status).toBe(415);
      expect(prisma.user.findFirst).not.toHaveBeenCalled();
    },
  );
});
