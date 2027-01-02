import { describe, it, expect } from 'vitest';
import { containsCrisisKeywords } from '@/lib/safety/crisis-detection';
import { createResultMapper } from '../result-mapper';
import { speechLocaleFor, phraseHintsFor } from '../locale';

const recognized = (text: string) => ({
  reason: 'RecognizedSpeech' as const,
  text,
  offsetTicks: 0,
});

describe('createResultMapper', () => {
  it('maps a final result to the realtime user-transcript event', () => {
    const map = createResultMapper({ isAssistantSpeaking: () => false });
    expect(map.final(recognized('Ciao maestro'))).toEqual({
      type: 'conversation.item.input_audio_transcription.completed',
      item_id: 'eu-speech-1',
      content_index: 0,
      transcript: 'Ciao maestro',
    });
    expect(map.final(recognized('Seconda frase'))?.item_id).toBe('eu-speech-2');
  });

  it('keeps the crisis text intact so existing detection fires', () => {
    const map = createResultMapper({ isAssistantSpeaking: () => false });
    const ev = map.final(recognized('A volte penso che sarebbe meglio se io non ci fossi più.'));
    expect(containsCrisisKeywords(String(ev?.transcript))).toBe(true);
  });

  it('ignores no-match, cancelled and empty results', () => {
    const map = createResultMapper({ isAssistantSpeaking: () => false });
    expect(map.final({ reason: 'NoMatch', text: '', offsetTicks: 0 })).toBeNull();
    expect(map.final({ reason: 'Canceled', text: 'x', offsetTicks: 0 })).toBeNull();
    expect(map.final(recognized('   '))).toBeNull();
    expect(map.final(recognized(undefined as unknown as string))).toBeNull();
  });

  it('drops results heard while the tutor is speaking (echo)', () => {
    let speaking = true;
    const map = createResultMapper({ isAssistantSpeaking: () => speaking });
    expect(map.final(recognized('Eco del tutor'))).toBeNull();
    speaking = false;
    expect(map.final(recognized('Risposta vera'))).not.toBeNull();
  });

  it('maps interim results to a delta event without advancing the item id', () => {
    const map = createResultMapper({ isAssistantSpeaking: () => false });
    expect(map.interim('Ciao ma')).toMatchObject({
      type: 'conversation.item.input_audio_transcription.delta',
      delta: 'Ciao ma',
    });
    expect(map.interim('')).toBeNull();
  });
});

describe('locale', () => {
  it('maps the five student locales to Speech locales', () => {
    expect(speechLocaleFor('it')).toBe('it-IT');
    expect(speechLocaleFor('en')).toBe('en-GB');
    expect(speechLocaleFor('fr')).toBe('fr-FR');
    expect(speechLocaleFor('de')).toBe('de-DE');
    expect(speechLocaleFor('es')).toBe('es-ES');
  });
  it('falls back to Italian for unknown or missing locales', () => {
    expect(speechLocaleFor('xx')).toBe('it-IT');
    expect(speechLocaleFor(undefined)).toBe('it-IT');
  });
  it('provides non-empty phrase hints per locale', () => {
    for (const l of ['it', 'en', 'fr', 'de', 'es']) {
      expect(phraseHintsFor(l).length).toBeGreaterThan(0);
    }
  });
});
