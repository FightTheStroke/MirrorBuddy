import { describe, it, expect, vi, beforeEach } from 'vitest';

const session = vi.hoisted(() => ({
  decideEuSpeech: vi.fn(),
  startEuSpeech: vi.fn(async () => undefined),
  markEuSpeechFailed: vi.fn(),
}));
vi.mock('@/lib/voice/eu-speech/eu-speech-session', () => session);
vi.mock('@/lib/logger/client', () => ({
  clientLogger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

import { openSessionWithEuSpeech } from '../eu-speech-wiring';

const token = { token: 't', region: 'swedencentral', expiresInSeconds: 540 };
const stream = {} as MediaStream;

function ctx(over: Partial<Parameters<typeof openSessionWithEuSpeech>[1]> = {}) {
  return {
    subject: 'mathematics',
    locale: 'it',
    getStream: () => stream,
    sendSessionConfig: vi.fn(),
    dispatch: vi.fn(),
    isAssistantSpeaking: () => false,
    ...over,
  };
}

describe('openSessionWithEuSpeech', () => {
  beforeEach(() => {
    session.decideEuSpeech.mockReset();
    session.startEuSpeech.mockReset().mockResolvedValue(undefined);
    session.markEuSpeechFailed.mockReset();
  });

  it('sends the config after the decision and does not start Speech when off', async () => {
    session.decideEuSpeech.mockResolvedValue(null);
    const c = ctx();
    await openSessionWithEuSpeech(Promise.resolve(token), c);
    expect(c.sendSessionConfig).toHaveBeenCalledTimes(1);
    expect(session.startEuSpeech).not.toHaveBeenCalled();
  });

  it('flags language-teacher subjects so Speech is skipped', async () => {
    session.decideEuSpeech.mockResolvedValue(null);
    await openSessionWithEuSpeech(Promise.resolve(token), ctx({ subject: 'english' }));
    expect(session.decideEuSpeech).toHaveBeenCalledWith(expect.anything(), {
      languageTeacher: true,
    });
  });

  it('starts Speech on the shared stream after the config when a token was obtained', async () => {
    session.decideEuSpeech.mockResolvedValue(token);
    const c = ctx();
    await openSessionWithEuSpeech(Promise.resolve(token), c);
    expect(c.sendSessionConfig).toHaveBeenCalledTimes(1);
    expect(session.startEuSpeech).toHaveBeenCalledWith(
      expect.objectContaining({ token, stream, locale: 'it' }),
    );
    const { onFallback } = (
      session.startEuSpeech.mock.calls as unknown as [[{ onFallback: () => void }]]
    )[0][0];
    onFallback();
    expect(c.sendSessionConfig).toHaveBeenCalledTimes(2);
  });

  it('falls back to realtime transcription when there is no microphone stream', async () => {
    session.decideEuSpeech.mockResolvedValue(token);
    const c = ctx({ getStream: () => null });
    await openSessionWithEuSpeech(Promise.resolve(token), c);
    expect(session.markEuSpeechFailed).toHaveBeenCalled();
    expect(session.startEuSpeech).not.toHaveBeenCalled();
    expect(c.sendSessionConfig).toHaveBeenCalledTimes(2);
  });

  it('still sends the config if starting Speech throws', async () => {
    session.decideEuSpeech.mockResolvedValue(token);
    session.startEuSpeech.mockRejectedValue(new Error('boom'));
    const c = ctx();
    await expect(openSessionWithEuSpeech(Promise.resolve(token), c)).resolves.toBeUndefined();
    expect(session.markEuSpeechFailed).toHaveBeenCalled();
    expect(c.sendSessionConfig).toHaveBeenCalledTimes(2);
  });
});
