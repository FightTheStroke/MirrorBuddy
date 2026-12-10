import type { Middleware } from './types';

function isJsonContentType(value: string | null): boolean {
  const type = (value ?? '').split(';')[0].trim().toLowerCase();
  return type === 'application/json' || type.endsWith('+json');
}

/**
 * Rejects request bodies that are not declared as JSON (415).
 *
 * Browsers can send text/plain, form and multipart bodies cross-site without a
 * CORS preflight, so a handler that parses the body leniently would accept a
 * forged form post. Bodyless requests pass through.
 */
export const withJsonBody: Middleware = async (ctx, next) => {
  if (ctx.req.body !== null && !isJsonContentType(ctx.req.headers.get('content-type'))) {
    return new Response(JSON.stringify({ error: 'Content-Type must be application/json' }), {
      status: 415,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return next();
};
