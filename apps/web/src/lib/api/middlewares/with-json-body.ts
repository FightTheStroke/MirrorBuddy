import type { Middleware } from './types';

function isJsonContentType(value: string | null): boolean {
  const type = (value ?? '').split(';')[0].trim().toLowerCase();
  return type === 'application/json' || type.endsWith('+json');
}

async function hasBody(req: Request): Promise<boolean> {
  if (req.body === null) return false;
  const length = req.headers.get('content-length');
  if (length !== null) return length.trim() !== '0';
  if (req.headers.has('transfer-encoding')) return true;
  // Length unknown: probe a clone so the handler can still read the original.
  const reader = req.clone().body?.getReader();
  if (!reader) return false;
  const first = await reader.read();
  // Not awaited: a tee'd branch only settles cancel once the original is consumed too.
  void reader.cancel().catch(() => undefined);
  return !first.done && (first.value?.byteLength ?? 0) > 0;
}

/**
 * Rejects request bodies that are not declared as JSON (415).
 *
 * Browsers can send text/plain, form and multipart bodies cross-site without a
 * CORS preflight, so a handler that parses the body leniently would accept a
 * forged form post. Bodyless requests pass through; the runtime gives those a
 * non-null empty stream, so emptiness is judged by content-length, not by body.
 */
export const withJsonBody: Middleware = async (ctx, next) => {
  if (!isJsonContentType(ctx.req.headers.get('content-type')) && (await hasBody(ctx.req))) {
    return new Response(JSON.stringify({ error: 'Content-Type must be application/json' }), {
      status: 415,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return next();
};
