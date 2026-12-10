import { createHash } from 'node:crypto';

interface CsrfException {
  method: 'POST' | 'PATCH';
  authority: string;
  sha256: string;
}

// Exact, reviewed routes only. A source change invalidates the exception and
// requires rechecking authority and its behavior tests, not refreshing hashes blindly.
// Cookie-independent is not synonymous with secure against every form of abuse.
export const CSRF_EXCEPTIONS: Record<string, CsrfException> = {
  '/api/devices/pair': {
    method: 'POST',
    authority: 'One-time robot pairing code passed to redeemPairingCode; no browser identity.',
    sha256: 'f176381e09ae4d410e7fb1a362e462ccb65211abfdc7c373caff4302eb7e8ee9',
  },
  '/api/coppa/verify': {
    method: 'POST',
    authority:
      'Email verification code authorizes approve/deny; authenticated GET is a separate method.',
    sha256: 'f37b80c3e33cdb778422e47995db0561e5dc95b203b67f27849723900567d86d',
  },
  '/api/email/preferences': {
    method: 'POST',
    authority: 'Unsubscribe token resolves the preference owner; cookies never select the user.',
    sha256: 'ce833acd14e576a6f4d82fe1ad0d5c86ccd6e883e96c4bc9a62816379dee4377',
  },
  '/api/contact': {
    method: 'POST',
    authority: 'Body supplies a new contact submission, not an existing cookie-owned resource.',
    sha256: '15bd3139b0dcd7143d7ce23e3492128d628f5f2d7e1e97156405e2cd01764de0',
  },
  '/api/trial/verify': {
    method: 'POST',
    authority:
      'Body sessionId plus email code selects verification; no ambient visitor/user lookup.',
    sha256: '19fa5f65108722b30ac675989b39e7dfccc1729218770e379b81a5ac497173b4',
  },
  '/api/invites/request': {
    method: 'POST',
    authority:
      'Body selects the new invite; visitor cookie is funnel attribution only, never resource authorization.',
    sha256: '6a2d8e0d71f67b8ba8fe09a7659281f088a8e39e3ee675ea077b1b89fb43c3b7',
  },
  '/api/debug/log': {
    method: 'POST',
    authority:
      'Development-only body log ingestion; production rejects before parsing and no cookie identity is used.',
    sha256: '6ac6f3ff5ce5d378f9c12f90e38749f3dc979fb3d1b2df257ab3df9d8c193770',
  },
  '/api/waitlist/signup': {
    method: 'POST',
    authority: 'Body email and explicit consent create a new entry; no ambient account ownership.',
    sha256: '13f67bfc8d7d2f257e770cda9c92c3526c16fba654c041f44d43e202c2ffa7f1',
  },
  '/api/auth/forgot-password': {
    method: 'POST',
    authority:
      'Body email initiates reset delivery; no account access is authorized by ambient cookies.',
    sha256: '7bc7f093fd3d12ba689219fe57bf23383d2e0b3839312d8470afcbf03c5c0db4',
  },
  '/api/auth/reset-password': {
    method: 'POST',
    authority:
      'Single-use password reset token authorizes the change, not an existing session cookie.',
    sha256: 'e10c9eb52b2e87282b7c3ff2183756dcd51739b3fc752220bc57cf1c48ca0663',
  },
  '/api/webhooks/resend': {
    method: 'POST',
    authority:
      'Verified Svix signature over raw body authorizes webhook events before any DB writes.',
    sha256: '6618dfdbd13c179ec18fb9b35a30d444c0eb952c4ad55940955803bf94ec3856',
  },
  '/api/webhooks/stripe': {
    method: 'POST',
    authority:
      'Stripe constructWebhookEvent verifies the raw body signature before dispatching mutations.',
    sha256: '97947646667a3a4cb59eab3e501adbf811f1cdc4d7b9322131ac96c987f42235',
  },
};

export function isReviewedCsrfException(
  route: string | null | undefined,
  method: string | null | undefined,
  source: string | null | undefined,
): boolean {
  if (!route || !method || !source) return false;
  const exception = CSRF_EXCEPTIONS[route];
  return (
    !!exception &&
    exception.method === method &&
    exception.sha256 === createHash('sha256').update(source).digest('hex')
  );
}
