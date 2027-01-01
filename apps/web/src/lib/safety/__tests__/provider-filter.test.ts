import { describe, it, expect } from 'vitest';
import { resolveProviderFilterOutcome, PROVIDER_FILTER_REFUSAL } from '../provider-filter';
import { SAFE_RESPONSES } from '../content-filter-patterns';

describe('resolveProviderFilterOutcome', () => {
  it('answers self_harm blocks with the app crisis response', () => {
    const outcome = resolveProviderFilterOutcome(['self_harm']);
    expect(outcome.isCrisis).toBe(true);
    expect(outcome.response).toBe(SAFE_RESPONSES.crisis);
    expect(outcome.response).toContain('19696');
  });

  it('detects self_harm among other categories and casings', () => {
    expect(resolveProviderFilterOutcome(['violence', 'Self-Harm']).isCrisis).toBe(true);
  });

  it('keeps a short refusal for other categories', () => {
    const outcome = resolveProviderFilterOutcome(['violence', 'hate']);
    expect(outcome.isCrisis).toBe(false);
    expect(outcome.response).toBe(PROVIDER_FILTER_REFUSAL);
  });

  it.each([[[]], [undefined], [null]])('treats empty categories (%j) as a plain refusal', (c) => {
    const outcome = resolveProviderFilterOutcome(c as string[] | undefined | null);
    expect(outcome.isCrisis).toBe(false);
    expect(outcome.response).toBe(PROVIDER_FILTER_REFUSAL);
  });

  it('answers self_harm blocks in the student locale', () => {
    expect(resolveProviderFilterOutcome(['self_harm'], 'en').response).toContain('0800 1111');
    expect(resolveProviderFilterOutcome(['self_harm'], 'es').response).toContain('024');
    expect(resolveProviderFilterOutcome(['self_harm']).response).toBe(SAFE_RESPONSES.crisis);
  });
});
