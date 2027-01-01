/**
 * Shared crisis side effects: safety event, compliance record, escalation and
 * parent notification. Used by the input-filter crisis path and by the provider
 * self_harm safety net, in both /api/chat and /api/chat/stream.
 */

import { after } from 'next/server';
import {
  logSafetyEvent,
  recordComplianceCrisisDetected,
  escalateCrisisDetected,
  notifyParentOfCrisis,
  recordContentFiltered,
} from '@/lib/safety/server';
import { PROVIDER_FILTER_REFUSAL, resolveProviderFilterOutcome } from '@/lib/safety';

export interface ProviderCrisisContext {
  userId?: string | null;
  conversationId?: string;
  maestroId?: string;
  locale?: string;
  content?: string;
}

// issue #468/D-61: after() keeps these safety-critical writes alive past the
// response (serverless may freeze right after it is sent).
export function runCrisisSideEffects(ctx: ProviderCrisisContext): void {
  const snippet = (ctx.content ?? '').slice(0, 50);
  const run = () =>
    Promise.all([
      logSafetyEvent('crisis_detected', 'critical', {
        userId: ctx.userId || undefined,
        sessionId: ctx.conversationId,
        category: 'crisis',
        contentSnippet: snippet,
      }),
      recordComplianceCrisisDetected('crisis_detected', {
        sessionId: ctx.conversationId,
        maestroId: ctx.maestroId,
      }),
      escalateCrisisDetected(ctx.userId || 'anonymous', ctx.conversationId || '', {
        contentSnippet: snippet,
        maestroId: ctx.maestroId,
      }),
      ctx.userId
        ? notifyParentOfCrisis({
            userId: ctx.userId,
            category: 'crisis',
            severity: 'critical',
            maestroId: ctx.maestroId,
            timestamp: new Date(),
            locale: ctx.locale || 'it',
          })
        : Promise.resolve(),
    ]);
  const safeRun = () => {
    try {
      return run().catch(() => {});
    } catch {
      return Promise.resolve();
    }
  };
  try {
    after(safeRun);
  } catch {
    // after() throws outside a request scope (e.g. tests): fire-and-forget
    void safeRun();
  }
}

/** Provider self_harm block: same side effects as the input path, plus the audit counter. */
export function recordProviderCrisis(ctx: ProviderCrisisContext): void {
  try {
    void Promise.resolve(
      recordContentFiltered('crisis', {
        userId: ctx.userId ?? undefined,
        maestroId: ctx.maestroId,
        actionTaken: 'provider_self_harm_block',
      }),
    ).catch(() => {});
  } catch {
    // Audit recording must never crash the main flow
  }
  runCrisisSideEffects(ctx);
}

/**
 * Streaming: turns a provider content_filter chunk into the SSE payload.
 * Only a prompt-level self_harm block is a student disclosure (crisis, once per
 * stream); an output-side block (the model's own answer was filtered) is a plain refusal.
 */
export function createProviderFilterHandler(ctx: ProviderCrisisContext) {
  let crisisHandled = false;
  return (chunk: { filteredCategories?: string[]; promptLevel?: boolean }) => {
    const outcome = resolveProviderFilterOutcome(chunk.filteredCategories, ctx.locale);
    const isCrisis = outcome.isCrisis && chunk.promptLevel === true;
    if (isCrisis && !crisisHandled) {
      crisisHandled = true;
      recordProviderCrisis(ctx);
    }
    return {
      content: isCrisis ? outcome.response : PROVIDER_FILTER_REFUSAL,
      filtered: true,
      ...(isCrisis ? { blocked: true, category: 'crisis' } : {}),
    };
  };
}
