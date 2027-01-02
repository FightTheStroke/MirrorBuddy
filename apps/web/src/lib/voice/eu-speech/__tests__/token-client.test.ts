import { describe, it, expect, vi, beforeEach } from 'vitest';

const csrfFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth/csrf-client', () => ({ csrfFetch }));

import { fetchSpeechToken, SpeechDisabledError, resetSpeechTokenClient } from '../token-client';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

describe('fetchSpeechToken', () => {
  beforeEach(() => {
    csrfFetch.mockReset();
    resetSpeechTokenClient();
  });

  it('returns a validated token', async () => {
    csrfFetch.mockResolvedValue(ok({ token: 't', region: 'swedencentral', expiresInSeconds: 540 }));
    await expect(fetchSpeechToken()).resolves.toEqual({
      token: 't',
      region: 'swedencentral',
      expiresInSeconds: 540,
    });
    expect(csrfFetch).toHaveBeenCalledWith('/api/speech/token', { method: 'POST' });
  });

  it('throws SpeechDisabledError on 404 and does not call again for a while', async () => {
    csrfFetch.mockResolvedValue(new Response('{}', { status: 404 }));
    await expect(fetchSpeechToken()).rejects.toBeInstanceOf(SpeechDisabledError);
    await expect(fetchSpeechToken()).rejects.toBeInstanceOf(SpeechDisabledError);
    expect(csrfFetch).toHaveBeenCalledTimes(1);
  });

  it('throws on other errors and malformed bodies', async () => {
    csrfFetch.mockResolvedValueOnce(new Response('{}', { status: 503 }));
    await expect(fetchSpeechToken()).rejects.toThrow();
    csrfFetch.mockResolvedValueOnce(ok({ token: '', region: 'swedencentral' }));
    await expect(fetchSpeechToken()).rejects.toThrow();
  });
});
