import { csrfFetch } from '@/lib/auth/csrf-client';

export interface SpeechToken {
  token: string;
  region: string;
  expiresInSeconds: number;
}

/** The server answers 404 while voice_eu_speech_transcription is off. */
export class SpeechDisabledError extends Error {
  constructor() {
    super('EU speech transcription disabled');
    this.name = 'SpeechDisabledError';
  }
}

const DISABLED_CACHE_MS = 10 * 60 * 1000;
let disabledUntil = 0;

export function resetSpeechTokenClient(): void {
  disabledUntil = 0;
}

export async function fetchSpeechToken(): Promise<SpeechToken> {
  if (Date.now() < disabledUntil) throw new SpeechDisabledError();
  const res = await csrfFetch('/api/speech/token', { method: 'POST' });
  if (res.status === 404) {
    disabledUntil = Date.now() + DISABLED_CACHE_MS;
    throw new SpeechDisabledError();
  }
  if (!res.ok) throw new Error(`Speech token request failed (${res.status})`);
  const body: unknown = await res.json().catch(() => null);
  const { token, region, expiresInSeconds } = (body ?? {}) as Partial<SpeechToken>;
  if (!token || typeof token !== 'string' || !region || typeof region !== 'string') {
    throw new Error('Speech token response malformed');
  }
  return {
    token,
    region,
    expiresInSeconds: typeof expiresInSeconds === 'number' ? expiresInSeconds : 540,
  };
}
