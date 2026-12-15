import { describe, expect, it, vi } from 'vitest';

const recorded = vi.hoisted(() => ({}) as Record<string, unknown>);

vi.mock('@sentry/nextjs', () => ({
  getClient: () => ({}),
  startSpan: (
    options: { attributes?: Record<string, unknown> },
    callback: (span: {
      setAttribute: (key: string, value: unknown) => void;
      setStatus: () => void;
    }) => unknown,
  ) => {
    Object.assign(recorded, options.attributes);
    return callback({
      setAttribute: (key, value) => {
        recorded[key] = value;
      },
      setStatus: () => undefined,
    });
  },
}));

import { withAITracing } from '../sentry-ai-tracing';
import type { ChatCompletionResult } from '../types';

describe('withAITracing', () => {
  it('records call metadata without any message or response text', async () => {
    await withAITracing(
      'azure',
      'gpt-test',
      [{ role: 'user', content: 'My name is Giulia and I live in Milano' }],
      'You are the tutor of Giulia',
      { temperature: 0.2 },
      async (): Promise<ChatCompletionResult> => ({
        content: 'Ciao Giulia, Milano is lovely',
        provider: 'azure',
        model: 'gpt-test',
        usage: { prompt_tokens: 12, completion_tokens: 5, total_tokens: 17 },
      }),
    );

    expect(recorded).toMatchObject({
      'gen_ai.request.model': 'gpt-test',
      'gen_ai.request.message_count': 2,
      'gen_ai.usage.total_tokens': 17,
    });
    const sent = JSON.stringify(recorded);
    expect(sent).not.toContain('Giulia');
    expect(sent).not.toContain('Milano');
  });
});
