import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSpeechController } from '../speech-controller';
import type { SpeechSdk } from '../speech-controller';

interface FakeRecognizer {
  recognized?: (s: unknown, e: unknown) => void;
  canceled?: (s: unknown, e: unknown) => void;
  authorizationToken?: string;
  startContinuousRecognitionAsync: (ok: () => void, err: (m: string) => void) => void;
  stopContinuousRecognitionAsync: (ok: () => void) => void;
  close: () => void;
}

function makeSdk(opts: { startError?: string } = {}) {
  const rec: FakeRecognizer = {
    startContinuousRecognitionAsync: vi.fn((ok, err) =>
      opts.startError ? err(opts.startError) : ok(),
    ),
    stopContinuousRecognitionAsync: vi.fn((ok) => ok()),
    close: vi.fn(),
  };
  const phrases = { addPhrases: vi.fn() };
  const config = { speechRecognitionLanguage: '' };
  const sdk = {
    SpeechConfig: { fromAuthorizationToken: vi.fn(() => config) },
    AudioConfig: { fromStreamInput: vi.fn(() => ({})) },
    SpeechRecognizer: vi.fn(function () {
      return rec;
    }),
    PhraseListGrammar: { fromRecognizer: vi.fn(() => phrases) },
    ResultReason: { RecognizedSpeech: 3, NoMatch: 0 },
    CancellationReason: { Error: 0, EndOfStream: 1 },
  } as unknown as SpeechSdk;
  return { sdk, rec, phrases, config };
}

const token = (t = 'tok') => ({ token: t, region: 'swedencentral', expiresInSeconds: 540 });
const stream = {} as MediaStream;

describe('createSpeechController', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('starts continuous recognition with the locale, phrases and the shared stream', async () => {
    const { sdk, rec, phrases, config } = makeSdk();
    const c = createSpeechController({
      loadSdk: async () => sdk,
      getToken: async () => token(),
      locale: 'fr',
      stream,
      onFinal: vi.fn(),
      onFailure: vi.fn(),
    });
    await c.start();
    expect(config.speechRecognitionLanguage).toBe('fr-FR');
    expect(sdk.AudioConfig.fromStreamInput).toHaveBeenCalledWith(stream);
    expect(phrases.addPhrases).toHaveBeenCalled();
    expect(rec.startContinuousRecognitionAsync).toHaveBeenCalled();
  });

  it('forwards final results in the mapper shape and ignores no-match', async () => {
    const { sdk, rec } = makeSdk();
    const onFinal = vi.fn();
    const c = createSpeechController({
      loadSdk: async () => sdk,
      getToken: async () => token(),
      locale: 'it',
      stream,
      onFinal,
      onFailure: vi.fn(),
    });
    await c.start();
    rec.recognized?.({}, { result: { reason: 3, text: 'Ciao', offset: 5 } });
    rec.recognized?.({}, { result: { reason: 0, text: '', offset: 0 } });
    expect(onFinal).toHaveBeenCalledTimes(2);
    expect(onFinal.mock.calls[0][0]).toEqual({
      reason: 'RecognizedSpeech',
      text: 'Ciao',
      offsetTicks: 5,
    });
    expect(onFinal.mock.calls[1][0].reason).toBe('NoMatch');
  });

  it('refreshes the token before it expires', async () => {
    const { sdk, rec } = makeSdk();
    const getToken = vi.fn().mockResolvedValueOnce(token('a')).mockResolvedValue(token('b'));
    const c = createSpeechController({
      loadSdk: async () => sdk,
      getToken,
      locale: 'it',
      stream,
      onFinal: vi.fn(),
      onFailure: vi.fn(),
    });
    await c.start();
    await vi.advanceTimersByTimeAsync(540_000 - 60_000 + 10);
    expect(getToken).toHaveBeenCalledTimes(2);
    expect(rec.authorizationToken).toBe('b');
  });

  it('reports failure once when the SDK, the token or the start fails', async () => {
    for (const mk of [
      () => ({
        loadSdk: async () => Promise.reject(new Error('chunk')),
        getToken: async () => token(),
      }),
      () => ({
        loadSdk: async () => makeSdk().sdk,
        getToken: async () => Promise.reject(new Error('t')),
      }),
      () => ({
        loadSdk: async () => makeSdk({ startError: 'mic' }).sdk,
        getToken: async () => token(),
      }),
    ]) {
      const onFailure = vi.fn();
      const c = createSpeechController({
        ...mk(),
        locale: 'it',
        stream,
        onFinal: vi.fn(),
        onFailure,
      });
      await c.start();
      expect(onFailure).toHaveBeenCalledTimes(1);
    }
  });

  it('reports failure after three consecutive cancel errors, not for end of stream', async () => {
    const { sdk, rec } = makeSdk();
    const onFailure = vi.fn();
    const c = createSpeechController({
      loadSdk: async () => sdk,
      getToken: async () => token(),
      locale: 'it',
      stream,
      onFinal: vi.fn(),
      onFailure,
    });
    await c.start();
    rec.canceled?.({}, { reason: 1 });
    expect(onFailure).not.toHaveBeenCalled();
    for (let i = 0; i < 3; i += 1) rec.canceled?.({}, { reason: 0, errorDetails: 'x' });
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  it('stop closes the recognizer, cancels the refresh timer and is idempotent', async () => {
    const { sdk, rec } = makeSdk();
    const getToken = vi.fn(async () => token());
    const c = createSpeechController({
      loadSdk: async () => sdk,
      getToken,
      locale: 'it',
      stream,
      onFinal: vi.fn(),
      onFailure: vi.fn(),
    });
    await c.start();
    await c.stop();
    await c.stop();
    expect(rec.close).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(getToken).toHaveBeenCalledTimes(1);
  });
});
