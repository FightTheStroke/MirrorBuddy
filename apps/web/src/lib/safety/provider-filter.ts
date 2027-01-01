/**
 * Provider content-filter outcome.
 * When the AI provider (Azure) blocks a message, a child must never get a cold
 * refusal if the block was about self-harm: answer with the same supportive
 * crisis response used by the app's own crisis path.
 */

import { getCrisisResponse } from './crisis-messages';

/** Short refusal for non-self-harm provider blocks (shared by both chat routes). */
export const PROVIDER_FILTER_REFUSAL =
  'Mi dispiace, non posso rispondere a questa domanda. Posso aiutarti con altro?';

export interface ProviderFilterOutcome {
  isCrisis: boolean;
  response: string;
}

/** Azure category names are snake_case ("self_harm"); tolerate other casings. */
export function resolveProviderFilterOutcome(
  filteredCategories: readonly string[] | null | undefined,
  locale?: string | null,
): ProviderFilterOutcome {
  const isCrisis = (filteredCategories ?? []).some(
    (c) => typeof c === 'string' && c.toLowerCase().replace(/[\s-]/g, '_') === 'self_harm',
  );
  return {
    isCrisis,
    response: isCrisis ? getCrisisResponse(locale) : PROVIDER_FILTER_REFUSAL,
  };
}
