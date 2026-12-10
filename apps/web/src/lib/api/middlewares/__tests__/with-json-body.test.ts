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
  it('passes requests without a body', async () => {
    expect((await run({})).status).toBe(200);
  });
  it.each(['text/plain', 'application/x-www-form-urlencoded'])(
    'rejects %s bodies',
    async (type) => {
      expect((await run({ body: 'a=b', headers: { 'content-type': type } })).status).toBe(415);
    },
  );
});
