/**
 * @file sentry-ai-tracing.ts
 * @brief Sentry AI Agent Monitoring integration for LLM calls
 *
 * Manual instrumentation for Azure OpenAI (and Ollama) chat completions.
 * Creates gen_ai.request spans with model, token usage and outcome metadata only.
 * Message and response text are never attached: users are minors (GDPR, COPPA),
 * and manual span attributes bypass Sentry's dataCollection.genAI setting.
 *
 * @see https://docs.sentry.io/platforms/javascript/guides/node/tracing/instrumentation/ai-agents-module/
 */

import * as Sentry from '@sentry/nextjs';
import type { ChatCompletionResult } from './types';

/**
 * Wrap an LLM completion call with Sentry AI monitoring span
 *
 * @param provider - AI provider name ('azure' or 'ollama')
 * @param model - Model identifier (e.g., 'gpt-5-mini', 'llama3.2')
 * @param messages - Chat messages being sent
 * @param systemPrompt - System prompt (if any)
 * @param options - Additional options (temperature, maxTokens, etc.)
 * @param completionFn - The actual completion function to call
 * @returns The chat completion result with Sentry tracing attached
 */
export async function withAITracing<T extends ChatCompletionResult>(
  provider: 'azure' | 'ollama',
  model: string,
  messages: Array<{ role: string; content: string }>,
  systemPrompt: string,
  options: {
    temperature?: number;
    maxTokens?: number;
    hasTools?: boolean;
  },
  completionFn: () => Promise<T>,
): Promise<T> {
  // If Sentry is not initialized or disabled, just call the function directly
  const client = Sentry.getClient();
  if (!client) {
    return completionFn();
  }

  // Only the number of messages is recorded, never their text.
  const messageCount = messages.length + (systemPrompt ? 1 : 0);

  // Create the span with AI monitoring attributes
  return Sentry.startSpan(
    {
      op: 'gen_ai.request',
      name: `request ${model}`,
      attributes: {
        // Required attribute
        'gen_ai.request.model': model,
        // Provider info
        'gen_ai.system': provider,
        'gen_ai.request.message_count': messageCount,
        // Configuration
        ...(options.temperature !== undefined && {
          'gen_ai.request.temperature': options.temperature,
        }),
        ...(options.maxTokens !== undefined && {
          'gen_ai.request.max_tokens': options.maxTokens,
        }),
        // Tools indicator
        ...(options.hasTools && {
          'gen_ai.request.tools_enabled': true,
        }),
      },
    },
    async (span) => {
      try {
        const result = await completionFn();

        // Add token usage if available
        if (result.usage) {
          if (result.usage.prompt_tokens !== undefined) {
            span.setAttribute('gen_ai.usage.input_tokens', result.usage.prompt_tokens);
          }
          if (result.usage.completion_tokens !== undefined) {
            span.setAttribute('gen_ai.usage.output_tokens', result.usage.completion_tokens);
          }
          if (result.usage.total_tokens !== undefined) {
            span.setAttribute('gen_ai.usage.total_tokens', result.usage.total_tokens);
          }
        }

        // Add finish reason
        if (result.finish_reason) {
          span.setAttribute('gen_ai.response.finish_reason', result.finish_reason);
        }

        // Mark content filter if triggered
        if (result.contentFiltered) {
          span.setAttribute('gen_ai.response.content_filtered', true);
          if (result.filteredCategories) {
            span.setAttribute(
              'gen_ai.response.filtered_categories',
              JSON.stringify(result.filteredCategories),
            );
          }
        }

        // Tool calls indicator
        if (result.tool_calls && result.tool_calls.length > 0) {
          span.setAttribute('gen_ai.response.tool_calls', result.tool_calls.length);
          span.setAttribute(
            'gen_ai.response.tool_names',
            JSON.stringify(result.tool_calls.map((tc) => tc.function.name)),
          );
        }

        return result;
      } catch (error) {
        // Capture the error in the span
        span.setStatus({
          code: 2,
          message: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
      }
    },
  );
}
