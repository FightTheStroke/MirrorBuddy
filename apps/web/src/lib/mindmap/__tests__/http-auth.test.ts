/**
 * A mindmap request with no session is the expected 401: it carries AUTH_ABSENT so the API
 * pipeline logs it at info level (#1165) instead of as a warning that reaches Sentry.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { NextRequest } from 'next/server';

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ cookies: vi.fn(async () => ({ get: () => undefined })) }));
vi.mock('@/lib/auth/server', async () => {
  const { ApiError } = await import('@/lib/api/pipe');
  // Same shape as the real AuthenticationError for the absent-session code.
  class AuthenticationError extends ApiError {
    constructor(code: string) {
      super('Authentication required', 401, { code });
    }
  }
  return {
    validateAuth: vi.fn(async () => ({ authenticated: false })),
    revalidateSession: vi.fn(),
    AuthenticationError,
  };
});
vi.mock('@/lib/auth', () => ({
  VISITOR_COOKIE_NAME: 'visitor',
  TRIAL_CONSENT_COOKIE: 'consent',
  validateVisitorId: vi.fn(() => null),
}));
vi.mock('@/lib/trial/trial-request', () => ({ hasTrialConsent: vi.fn(() => false) }));
vi.mock('@/lib/compliance/server', () => ({ canAccessFullFeatures: vi.fn() }));
vi.mock('@/lib/db', () => ({ prisma: {} }));
vi.mock('@/lib/rate-limit', () => ({
  checkRateLimitAsync: vi.fn(),
  getRateLimitIdentifier: vi.fn(),
  RATE_LIMITS: { GENERAL: {} },
}));

describe('authorizeMindmap without a session', () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ['trial not allowed', false],
    ['no visitor cookie', true],
  ])('rejects with 401 AUTH_ABSENT (%s)', async (_name, allowTrial) => {
    const { authorizeMindmap } = await import('../http');

    const error = await authorizeMindmap({} as NextRequest, allowTrial).catch((e: unknown) => e);

    expect(error).toMatchObject({
      message: 'Authentication required',
      statusCode: 401,
      details: { code: 'AUTH_ABSENT' },
    });
  });
});
