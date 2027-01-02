/**
 * Browser Azure AI Speech continuous recognition on the voice session's own
 * microphone stream. Auth uses short-lived tokens from /api/speech/token.
 */

import type { SpeechResultLike } from './result-mapper';
import type { SpeechToken } from './token-client';
import { speechLocaleFor, phraseHintsFor } from './locale';

export type SpeechSdk = typeof import('microsoft-cognitiveservices-speech-sdk');

export interface SpeechControllerOptions {
  loadSdk: () => Promise<SpeechSdk>;
  getToken: () => Promise<SpeechToken>;
  locale: string | null | undefined;
  stream: MediaStream;
  onFinal: (result: SpeechResultLike) => void;
  onFailure: (reason: string) => void;
}

const REFRESH_LEAD_MS = 60_000;
const REFRESH_RETRY_MS = 15_000;
const MAX_CONSECUTIVE_ERRORS = 3;

type Recognizer = InstanceType<SpeechSdk['SpeechRecognizer']>;

export function createSpeechController(options: SpeechControllerOptions) {
  let recognizer: Recognizer | null = null;
  let refreshTimer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;
  let failed = false;
  let errors = 0;

  const fail = (reason: string) => {
    if (failed || stopped) return;
    failed = true;
    options.onFailure(reason);
  };

  const scheduleRefresh = (delayMs: number) => {
    if (stopped) return;
    refreshTimer = setTimeout(async () => {
      try {
        const next = await options.getToken();
        if (stopped || !recognizer) return;
        recognizer.authorizationToken = next.token;
        scheduleRefresh(Math.max(next.expiresInSeconds * 1000 - REFRESH_LEAD_MS, REFRESH_RETRY_MS));
      } catch {
        // Retry while the current token is still valid; a dead token ends in canceled errors.
        scheduleRefresh(REFRESH_RETRY_MS);
      }
    }, delayMs);
  };

  return {
    async start(): Promise<void> {
      try {
        const [sdk, token] = await Promise.all([options.loadSdk(), options.getToken()]);
        if (stopped) return;
        const config = sdk.SpeechConfig.fromAuthorizationToken(token.token, token.region);
        config.speechRecognitionLanguage = speechLocaleFor(options.locale);
        const audio = sdk.AudioConfig.fromStreamInput(options.stream);
        const rec = new sdk.SpeechRecognizer(config, audio);
        recognizer = rec;
        sdk.PhraseListGrammar.fromRecognizer(rec).addPhrases(phraseHintsFor(options.locale));
        rec.recognized = (_sender, e) => {
          errors = 0;
          const recognized = e.result.reason === sdk.ResultReason.RecognizedSpeech;
          options.onFinal({
            reason: recognized ? 'RecognizedSpeech' : 'NoMatch',
            text: e.result.text,
            offsetTicks: e.result.offset,
          });
        };
        rec.canceled = (_sender, e) => {
          if (e.reason !== sdk.CancellationReason.Error) return;
          errors += 1;
          if (errors >= MAX_CONSECUTIVE_ERRORS) fail('recognition canceled');
        };
        await new Promise<void>((resolve, reject) =>
          rec.startContinuousRecognitionAsync(resolve, (m) => reject(new Error(m))),
        );
        scheduleRefresh(
          Math.max(token.expiresInSeconds * 1000 - REFRESH_LEAD_MS, REFRESH_RETRY_MS),
        );
      } catch (error) {
        fail(error instanceof Error ? error.message : 'start failed');
      }
    },
    async stop(): Promise<void> {
      if (stopped) return;
      stopped = true;
      if (refreshTimer) clearTimeout(refreshTimer);
      const rec = recognizer;
      recognizer = null;
      if (!rec) return;
      await new Promise<void>((resolve) =>
        rec.stopContinuousRecognitionAsync(resolve, () => resolve()),
      ).catch(() => undefined);
      rec.close();
    },
  };
}
