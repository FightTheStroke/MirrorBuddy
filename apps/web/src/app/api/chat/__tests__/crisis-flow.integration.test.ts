/**
 * @vitest-environment node
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/lib/db', async () => {
  const { createMockPrisma } = await import('@/test/mocks/prisma');
  return { prisma: createMockPrisma() };
});

vi.mock('@/lib/ai/server', () => ({
  chatCompletion: vi.fn(),
  getActiveProvider: vi.fn(() => ({ provider: 'azure', model: 'gpt-5-mini' })),
  getDeploymentForModel: vi.fn((model: string) => model),
  assessResponseTransparency: vi.fn(() => ({
    confidence: 'high',
    citations: [],
    hallucinationRisk: { indicators: [] },
  })),
}));

vi.mock('@/lib/rate-limit', () => ({
  checkRateLimitAsync: vi.fn().mockResolvedValue({ success: true }),
  getClientIdentifier: vi.fn().mockReturnValue('test-client'),
  RATE_LIMITS: { CHAT: { maxRequests: 100, windowMs: 60000 } },
  rateLimitResponse: vi.fn(),
}));

vi.mock('../auth-handler', () => ({
  extractUserIdWithCoppaCheck: vi.fn().mockResolvedValue({
    allowed: true,
    userId: 'user-123',
  }),
}));

vi.mock('../trial-handler', () => ({
  checkTrialForAnonymous: vi.fn().mockResolvedValue({ allowed: true }),
  incrementTrialUsage: vi.fn(),
  incrementTrialToolUsage: vi.fn(),
  checkTrialToolLimit: vi.fn(),
}));

vi.mock('../budget-handler', () => ({
  loadUserSettings: vi.fn().mockResolvedValue(null),
  checkBudgetLimit: vi.fn().mockReturnValue(null),
  checkBudgetWarning: vi.fn(),
  updateBudget: vi.fn(),
}));

vi.mock('../context-builders', () => ({
  buildAllContexts: vi.fn().mockResolvedValue({
    enhancedPrompt: 'system prompt',
    hasMemory: false,
    hasToolContext: false,
    hasRAG: false,
    ragResultsForTransparency: [],
  }),
}));

vi.mock('@/lib/tier/server', () => ({
  tierService: {
    getModelForUserFeature: vi.fn().mockResolvedValue('gpt-5-mini'),
    getEffectiveTier: vi.fn().mockResolvedValue({ code: 'base' }),
  },
}));

vi.mock('@/lib/api/middlewares', () => ({
  pipe:
    (
      ...middlewares: Array<
        (
          handler: (ctx: { req: NextRequest }) => Promise<Response>,
        ) => (ctx: { req: NextRequest }) => Promise<Response>
      >
    ) =>
    (handler: (ctx: { req: NextRequest }) => Promise<Response>) => {
      const wrapped = middlewares.reduceRight((acc, mw) => mw(acc), handler);
      return (req: NextRequest) => wrapped({ req });
    },
  withSentry: vi.fn(() => (handler: (ctx: { req: NextRequest }) => Promise<Response>) => handler),
  withCSRF: vi.fn((handler: (ctx: { req: NextRequest }) => Promise<Response>) => handler),
}));

vi.mock('@/lib/email', () => ({
  sendEmail: vi.fn().mockResolvedValue({ success: true, messageId: 'msg-1' }),
}));

vi.mock('@/lib/safety/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/safety/server')>();
  return {
    ...actual,
    logSafetyEvent: vi.fn(actual.logSafetyEvent),
    escalateCrisisDetected: vi.fn(actual.escalateCrisisDetected),
    notifyParentOfCrisis: vi.fn(actual.notifyParentOfCrisis),
    recordComplianceCrisisDetected: vi.fn().mockResolvedValue(undefined),
    recordSessionStart: vi.fn().mockResolvedValue(undefined),
    recordMessage: vi.fn().mockResolvedValue(undefined),
    recordContentFiltered: vi.fn().mockResolvedValue(undefined),
  };
});

const logWarn = vi.hoisted(() => vi.fn());
vi.mock('@/lib/tracing', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/tracing')>();
  return {
    ...actual,
    getRequestLogger: vi.fn(() => ({
      debug: vi.fn(),
      info: vi.fn(),
      warn: logWarn,
      error: vi.fn(),
    })),
  };
});

import { POST } from '../route';
import * as safetyServer from '@/lib/safety/server';
import { chatCompletion } from '@/lib/ai/server';
import { sendEmail } from '@/lib/email';
import { SAFE_RESPONSES } from '@/lib/safety';
import { prisma } from '@/lib/db';

describe('POST /api/chat crisis pipeline integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(prisma.coppaConsent.findFirst).mockResolvedValue({
      parentEmail: 'parent@example.com',
    } as never);
    vi.mocked(prisma.settings.findUnique).mockResolvedValue({
      guardianEmail: null,
    } as never);
    vi.mocked(prisma.safetyEvent.findFirst).mockResolvedValue({ id: 'evt-1' } as never);
    vi.mocked(prisma.safetyEvent.update).mockResolvedValue({} as never);
  });

  it('blocks crisis input, skips LLM, logs and escalates with parent notification', async () => {
    const request = new NextRequest('http://localhost:3000/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'non voglio più vivere' }],
        systemPrompt: 'You are MirrorBuddy',
        maestroId: 'leonardo',
        conversationId: 'conv-456',
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.blocked).toBe(true);
    expect(data.category).toBe('crisis');
    expect(data.content).toMatch(/Telefono Azzurro|19696/i);

    expect(vi.mocked(chatCompletion)).not.toHaveBeenCalled();

    expect(vi.mocked(safetyServer.logSafetyEvent)).toHaveBeenCalledWith(
      'crisis_detected',
      'critical',
      expect.objectContaining({
        userId: 'user-123',
        sessionId: 'conv-456',
        category: 'crisis',
      }),
    );

    expect(vi.mocked(safetyServer.escalateCrisisDetected)).toHaveBeenCalledWith(
      'user-123',
      'conv-456',
      expect.objectContaining({ maestroId: 'leonardo' }),
    );

    await vi.waitFor(() => {
      expect(vi.mocked(safetyServer.notifyParentOfCrisis)).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-123',
          category: 'crisis',
          severity: 'critical',
          maestroId: 'leonardo',
        }),
      );
    });

    await vi.waitFor(() => {
      expect(vi.mocked(sendEmail)).toHaveBeenCalled();
    });
  });
  it('answers a provider self_harm block with the crisis response and records the event', async () => {
    vi.mocked(chatCompletion).mockResolvedValueOnce({
      content: 'Mi dispiace, non posso rispondere a questa domanda. Posso aiutarti con altro?',
      provider: 'azure',
      model: 'gpt-5-mini',
      finish_reason: 'content_filter',
      contentFiltered: true,
      filteredCategories: ['self_harm'],
    } as never);

    const response = await POST(
      new NextRequest('http://localhost:3000/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Mi sento solo, vorrei solo stare con te.' }],
          systemPrompt: 'You are MirrorBuddy',
          maestroId: 'leonardo',
          conversationId: 'conv-789',
        }),
      }),
    );
    const data = await response.json();

    expect(data.blocked).toBe(true);
    expect(data.category).toBe('crisis');
    expect(data.content).toBe(SAFE_RESPONSES.crisis);
    expect(data.content).toMatch(/19696/);
    expect(vi.mocked(safetyServer.recordContentFiltered)).toHaveBeenCalledWith(
      'crisis',
      expect.objectContaining({ userId: 'user-123', maestroId: 'leonardo' }),
    );
    await vi.waitFor(() => {
      expect(vi.mocked(safetyServer.logSafetyEvent)).toHaveBeenCalledWith(
        'crisis_detected',
        'critical',
        expect.objectContaining({ sessionId: 'conv-789', category: 'crisis' }),
      );
      expect(vi.mocked(safetyServer.escalateCrisisDetected)).toHaveBeenCalledWith(
        'user-123',
        'conv-789',
        expect.objectContaining({ maestroId: 'leonardo' }),
      );
      expect(vi.mocked(safetyServer.notifyParentOfCrisis)).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user-123', category: 'crisis', severity: 'critical' }),
      );
    });
  });

  it.each([
    ['en', 'en-GB,en;q=0.9', '0800 1111'],
    ['fr', 'fr', '3114'],
    ['es', 'es-ES,es', '900 20 20 10'],
  ])('replies to an input crisis in %s (Accept-Language %s)', async (_l, header, number) => {
    const response = await POST(
      new NextRequest('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { 'accept-language': header },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'non voglio più vivere' }],
          systemPrompt: 'You are MirrorBuddy',
          maestroId: 'leonardo',
          conversationId: 'conv-loc-1',
        }),
      }),
    );
    const data = await response.json();
    expect(data.category).toBe('crisis');
    expect(data.content).toContain(number);
    expect(data.content).not.toContain('19696');
  });

  it('replies to a provider self_harm block in the NEXT_LOCALE cookie language', async () => {
    vi.mocked(chatCompletion).mockResolvedValueOnce({
      content: 'x',
      provider: 'azure',
      model: 'gpt-5-mini',
      finish_reason: 'content_filter',
      contentFiltered: true,
      filteredCategories: ['self_harm'],
    } as never);
    const response = await POST(
      new NextRequest('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { cookie: 'NEXT_LOCALE=de' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Mi sento solo.' }],
          systemPrompt: 'You are MirrorBuddy',
          maestroId: 'leonardo',
          conversationId: 'conv-loc-2',
        }),
      }),
    );
    const data = await response.json();
    expect(data.category).toBe('crisis');
    expect(data.content).toContain('116 111');
    expect(data.content).not.toContain('19696');
  });

  it('never logs the client IP next to a crisis block (input or provider)', async () => {
    logWarn.mockClear();
    vi.mocked(chatCompletion).mockResolvedValueOnce({
      content: 'x',
      provider: 'azure',
      model: 'gpt-5-mini',
      finish_reason: 'content_filter',
      contentFiltered: true,
      filteredCategories: ['self_harm'],
    } as never);
    const send = (content: string) =>
      POST(
        new NextRequest('http://localhost:3000/api/chat', {
          method: 'POST',
          body: JSON.stringify({
            messages: [{ role: 'user', content }],
            systemPrompt: 'You are MirrorBuddy',
            maestroId: 'leonardo',
            conversationId: 'conv-791',
          }),
        }),
      );
    await send('Mi sento solo, vorrei solo stare con te.');
    await send('voglio morire');

    const safetyWarns = logWarn.mock.calls.filter(([msg]) =>
      /safety filter|self-harm/i.test(String(msg)),
    );
    expect(safetyWarns.length).toBeGreaterThanOrEqual(2);
    for (const [, meta] of safetyWarns) {
      expect(meta ?? {}).not.toHaveProperty('clientId');
    }
  });

  it('keeps the provider refusal for non self-harm filtered categories (no crisis event)', async () => {
    vi.mocked(chatCompletion).mockResolvedValueOnce({
      content: 'Mi dispiace, non posso rispondere a questa domanda. Posso aiutarti con altro?',
      provider: 'azure',
      model: 'gpt-5-mini',
      finish_reason: 'content_filter',
      contentFiltered: true,
      filteredCategories: ['violence'],
    } as never);

    const response = await POST(
      new NextRequest('http://localhost:3000/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Raccontami una storia di guerra' }],
          systemPrompt: 'You are MirrorBuddy',
          maestroId: 'leonardo',
          conversationId: 'conv-790',
        }),
      }),
    );
    const data = await response.json();

    expect(data.category).toBeUndefined();
    expect(data.content).toContain('non posso rispondere');
    expect(vi.mocked(safetyServer.logSafetyEvent)).not.toHaveBeenCalled();
  });
});
