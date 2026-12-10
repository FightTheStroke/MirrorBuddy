import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { withJsonBody } from '../with-json-body';
import type { MiddlewareContext } from '../types';

const run = (init: ConstructorParameters<typeof NextRequest>[1]) =>
  withJsonBody(
    {
      req: new NextRequest('http://localhost/x', { method: 'POST', ...init }),
    } as MiddlewareContext,
    async () => new Response('ok'),
  );

describe('withJsonBody', () => {
  it('passes JSON bodies, including charset and +json types', async () => {
    expect(
      (await run({ body: '{}', headers: { 'content-type': 'application/json; charset=utf-8' } }))
        .status,
    ).toBe(200);
    expect(
      (await run({ body: '{}', headers: { 'content-type': 'application/vnd.api+json' } })).status,
    ).toBe(200);
  });
  it('passes requests without a body, including the runtime empty stream', async () => {
    expect((await run({})).status).toBe(200);
    const empty = {
      body: new ReadableStream({ start: (c) => c.close() }),
      duplex: 'half',
      headers: { 'content-length': '0' },
    };
    expect((await run(empty as never)).status).toBe(200);
    expect((await run({ body: '', headers: { 'content-length': '0' } })).status).toBe(200);
  });
  it('rejects a text/plain body whether or not content-length is declared', async () => {
    expect(
      (await run({ body: 'a=b', headers: { 'content-type': 'text/plain', 'content-length': '3' } }))
        .status,
    ).toBe(415);
    expect((await run({ body: 'a=b', headers: { 'content-type': 'text/plain' } })).status).toBe(
      415,
    );
  });
  it.each(['text/plain', 'application/x-www-form-urlencoded'])(
    'rejects %s bodies',
    async (type) => {
      expect((await run({ body: 'a=b', headers: { 'content-type': type } })).status).toBe(415);
    },
  );
});
