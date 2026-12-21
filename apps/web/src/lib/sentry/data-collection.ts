/**
 * Sentry 11 replaced `sendDefaultPii` with `dataCollection`, and leaving it unset now
 * collects user info and IP, cookies, request and response bodies, database query data,
 * queue payloads and AI inputs and outputs. MirrorBuddy serves minors (GDPR, COPPA), so
 * every Sentry.init keeps the restrictive v10 baseline from the Sentry v11 migration guide.
 */
const SENSITIVE_KEYS = ['forwarded', '-ip', 'remote-', 'via', '-user'];

/**
 * Headers are an allowlist, not a deny list: a deny list only blocks names someone already
 * knew were bad, and missed Vercel's `X-Vercel-Proxied-For`, which carries the visitor's IP.
 * Sentry matches each entry as a case-insensitive substring of the header name and always
 * filters authorization, cookie, token and similar names on top of this.
 * - content-type, content-length: shape of the request or response, no identity.
 * - accept (also accept-language, accept-encoding): content negotiation.
 * - user-agent: browser and OS family; triage reads it (classifyClient).
 * - host: the site being called, never the caller.
 * - x-request-id, x-vercel-id: opaque ids that tie an error to a platform log line.
 * Referer is left out because it can carry a query string.
 */
export const ALLOWED_HTTP_HEADERS = [
  'content-type',
  'content-length',
  'accept',
  'user-agent',
  'host',
  'x-request-id',
  'x-vercel-id',
];

export const SENTRY_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: {
    request: { allow: [...ALLOWED_HTTP_HEADERS] },
    response: { allow: [...ALLOWED_HTTP_HEADERS] },
  },
  httpBodies: [],
  urlQueryParams: { deny: [...SENSITIVE_KEYS] },
  genAI: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  graphQL: { document: false, variables: false },
};
