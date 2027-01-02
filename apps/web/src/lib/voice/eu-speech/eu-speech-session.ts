/**
 * Coordinates EU live captions for one voice session (flag voice_eu_speech_transcription,
 * resolved server-side by /api/speech/token). Modes:
 *  off     realtime transcription (gpt-4o-transcribe) is used as today
 *  pending token obtained, session config omits realtime transcription
 *  active  Speech recognition is running
 *  failed  Speech failed: the session config re-enables realtime transcription
 */

import { clientLogger as logger } from '@/lib/logger/client';
import { createEchoFilter } from './echo-filter';
import { createResultMapper } from './result-mapper';
import { createSpeechController } from './speech-controller';
import { fetchSpeechToken, SpeechDisabledError, type SpeechToken } from './token-client';

export type EuSpeechMode = 'off' | 'pending' | 'active' | 'failed';

export interface StartDeps {
  token: SpeechToken;
  stream: MediaStream;
  locale: string | null | undefined;
  dispatch: (event: Record<string, unknown>) => void;
  isAssistantSpeaking: () => boolean;
  /** Called after Speech failed so the session can re-send its config. */
  onFallback: () => void;
}

const DECISION_TIMEOUT_MS = 1500;

let mode: EuSpeechMode = 'off';
let controller: ReturnType<typeof createSpeechController> | null = null;
let echo: ReturnType<typeof createEchoFilter> | null = null;

export const getEuSpeechMode = (): EuSpeechMode => mode;
export const isEuSpeechTranscriptionActive = (): boolean => mode === 'pending' || mode === 'active';

/** Begin fetching the first token; never rejects the caller's connection flow. */
export function preflightEuSpeech(): Promise<SpeechToken> {
  return fetchSpeechToken();
}

export async function decideEuSpeech(
  preflight: Promise<SpeechToken>,
  opts: { languageTeacher: boolean; timeoutMs?: number },
): Promise<SpeechToken | null> {
  mode = 'off';
  if (opts.languageTeacher) return null;
  const timeout = new Promise<null>((resolve) =>
    setTimeout(() => resolve(null), opts.timeoutMs ?? DECISION_TIMEOUT_MS),
  );
  try {
    const token = await Promise.race([preflight, timeout]);
    if (token) mode = 'pending';
    return token;
  } catch (error) {
    if (!(error instanceof SpeechDisabledError)) {
      logger.warn('[EuSpeech] Token unavailable, keeping realtime transcription');
    }
    return null;
  }
}

export async function startEuSpeech(deps: StartDeps): Promise<void> {
  const filter = createEchoFilter({ isAssistantSpeaking: deps.isAssistantSpeaking });
  const mapper = createResultMapper({ isEcho: (text) => filter.isEcho(text) });
  echo = filter;
  let firstToken: SpeechToken | null = deps.token;
  const ctrl = createSpeechController({
    loadSdk: () => import('microsoft-cognitiveservices-speech-sdk'),
    getToken: async () => {
      if (firstToken) {
        const token = firstToken;
        firstToken = null;
        return token;
      }
      return fetchSpeechToken();
    },
    locale: deps.locale,
    stream: deps.stream,
    onFinal: (result) => {
      const event = mapper.final(result);
      if (event) deps.dispatch(event);
    },
    onFailure: (reason) => {
      logger.warn('[EuSpeech] Failed, falling back to realtime transcription', { reason });
      mode = 'failed';
      void ctrl.stop();
      deps.onFallback();
    },
  });
  controller = ctrl;
  await ctrl.start();
  if (mode === 'pending') mode = 'active';
}

export function markEuSpeechFailed(): void {
  mode = 'failed';
}

export function feedAssistantEvent(event: Record<string, unknown>): void {
  if (!echo) return;
  const type = event.type;
  if (
    type === 'response.output_audio_transcript.delta' ||
    type === 'response.audio_transcript.delta'
  ) {
    if (typeof event.delta === 'string') echo.noteAssistantText(event.delta);
  }
}

export function stopEuSpeech(): void {
  const ctrl = controller;
  controller = null;
  echo = null;
  mode = 'off';
  if (ctrl) void ctrl.stop();
}
