import { describe, it, expect, vi, beforeEach } from 'vitest';

const fetchSpeechToken = vi.hoisted(() => vi.fn());
const controllers = vi.hoisted(() => ({
  last: null as null | {
    opts: Record<string, unknown>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  },
}));

vi.mock('../token-client', () => ({
  fetchSpeechToken,
  SpeechDisabledError: class SpeechDisabledError extends Error {},
}));
vi.mock('../speech-controller', () => ({
  createSpeechController: (opts: Record<string, unknown>) => {
    controllers.last = {
      opts,
      start: vi.fn(async () => undefined),
      stop: vi.fn(async () => undefined),
    };
    return controllers.last;
  },
}));

import {
  decideEuSpeech,
  startEuSpeech,
  stopEuSpeech,
  feedAssistantEvent,
  getEuSpeechMode,
  isEuSpeechTranscriptionActive,
} from '../eu-speech-session';

const tok = { token: 't', region: 'swedencentral', expiresInSeconds: 540 };

describe('eu-speech-session', () => {
  beforeEach(() => {
    fetchSpeechToken.mockReset();
    stopEuSpeech();
  });

  it('is off (realtime transcription stays) when the token route says disabled, fails or times out', async () => {
    fetchSpeechToken.mockRejectedValue(new Error('404'));
    expect(
      await decideEuSpeech(Promise.reject(new Error('x')), { languageTeacher: false }),
    ).toBeNull();
    expect(getEuSpeechMode()).toBe('off');
    expect(isEuSpeechTranscriptionActive()).toBe(false);
    const never = new Promise<never>(() => undefined);
    expect(await decideEuSpeech(never, { languageTeacher: false, timeoutMs: 5 })).toBeNull();
    expect(getEuSpeechMode()).toBe('off');
  });

  it('stays off for language-teacher sessions (bilingual speech needs language detection)', async () => {
    expect(await decideEuSpeech(Promise.resolve(tok), { languageTeacher: true })).toBeNull();
    expect(getEuSpeechMode()).toBe('off');
  });

  it('goes pending on a valid token, active after start, and dispatches mapped events', async () => {
    const dispatch = vi.fn();
    const token = await decideEuSpeech(Promise.resolve(tok), { languageTeacher: false });
    expect(getEuSpeechMode()).toBe('pending');
    expect(isEuSpeechTranscriptionActive()).toBe(true);
    await startEuSpeech({
      token: token!,
      stream: {} as MediaStream,
      locale: 'it',
      dispatch,
      isAssistantSpeaking: () => false,
      onFallback: vi.fn(),
    });
    expect(getEuSpeechMode()).toBe('active');
    const onFinal = controllers.last!.opts.onFinal as (r: unknown) => void;
    onFinal({ reason: 'RecognizedSpeech', text: 'Ciao maestro' });
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'conversation.item.input_audio_transcription.completed',
        transcript: 'Ciao maestro',
      }),
    );
  });

  it('drops tutor echo using assistant transcript events', async () => {
    const dispatch = vi.fn();
    const token = await decideEuSpeech(Promise.resolve(tok), { languageTeacher: false });
    await startEuSpeech({
      token: token!,
      stream: {} as MediaStream,
      locale: 'it',
      dispatch,
      isAssistantSpeaking: () => true,
      onFallback: vi.fn(),
    });
    feedAssistantEvent({
      type: 'response.output_audio_transcript.delta',
      delta: 'La fotosintesi clorofilliana trasforma la luce ',
    });
    (controllers.last!.opts.onFinal as (r: unknown) => void)({
      reason: 'RecognizedSpeech',
      text: 'fotosintesi clorofilliana trasforma la luce',
    });
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('on failure switches to failed and asks the session to re-enable realtime transcription', async () => {
    const onFallback = vi.fn();
    const token = await decideEuSpeech(Promise.resolve(tok), { languageTeacher: false });
    await startEuSpeech({
      token: token!,
      stream: {} as MediaStream,
      locale: 'it',
      dispatch: vi.fn(),
      isAssistantSpeaking: () => false,
      onFallback,
    });
    (controllers.last!.opts.onFailure as (r: string) => void)('cancel');
    expect(getEuSpeechMode()).toBe('failed');
    expect(isEuSpeechTranscriptionActive()).toBe(false);
    expect(onFallback).toHaveBeenCalledTimes(1);
    expect(controllers.last!.stop).toHaveBeenCalled();
  });

  it('stop resets the mode', async () => {
    await decideEuSpeech(Promise.resolve(tok), { languageTeacher: false });
    stopEuSpeech();
    expect(getEuSpeechMode()).toBe('off');
  });
});
