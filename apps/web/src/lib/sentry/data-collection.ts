/**
 * Sentry 11 replaced `sendDefaultPii` with `dataCollection`, and leaving it unset now
 * collects user info and IP, cookies, request and response bodies, database query data,
 * queue payloads and AI inputs and outputs. MirrorBuddy serves minors (GDPR, COPPA), so
 * every Sentry.init keeps the restrictive v10 baseline from the Sentry v11 migration guide.
 */
const SENSITIVE_KEYS = ['forwarded', '-ip', 'remote-', 'via', '-user'];

export const SENTRY_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: {
    request: { deny: [...SENSITIVE_KEYS] },
    response: { deny: [...SENSITIVE_KEYS] },
  },
  httpBodies: [],
  urlQueryParams: { deny: [...SENSITIVE_KEYS] },
  genAI: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  graphQL: { document: false, variables: false },
};
