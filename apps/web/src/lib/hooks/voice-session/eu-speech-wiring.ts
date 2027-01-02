/**
 * Glue between the WebRTC data-channel-open event and EU Speech captions.
 * The realtime session config is sent only after the decision, so it never
 * transcribes twice; any Speech failure re-sends the config with realtime
 * transcription enabled again and the voice session carries on.
 */

import { clientLogger as logger } from '@/lib/logger/client';
import {
  decideEuSpeech,
  markEuSpeechFailed,
  startEuSpeech,
} from '@/lib/voice/eu-speech/eu-speech-session';
import type { SpeechToken } from '@/lib/voice/eu-speech/token-client';

const LANGUAGE_TEACHER_SUBJECTS = new Set(['english', 'spanish', 'french', 'german']);

export interface EuSpeechOpenContext {
  subject: string | null | undefined;
  locale: string | null | undefined;
  getStream: () => MediaStream | null;
  sendSessionConfig: () => void;
  dispatch: (event: Record<string, unknown>) => void;
  isAssistantSpeaking: () => boolean;
}

export async function openSessionWithEuSpeech(
  preflight: Promise<SpeechToken>,
  ctx: EuSpeechOpenContext,
): Promise<void> {
  const token = await decideEuSpeech(preflight, {
    languageTeacher: LANGUAGE_TEACHER_SUBJECTS.has(ctx.subject ?? ''),
  });
  ctx.sendSessionConfig();
  if (!token) return;

  const fallback = () => ctx.sendSessionConfig();
  const stream = ctx.getStream();
  if (!stream) {
    markEuSpeechFailed();
    fallback();
    return;
  }
  try {
    await startEuSpeech({
      token,
      stream,
      locale: ctx.locale,
      dispatch: ctx.dispatch,
      isAssistantSpeaking: ctx.isAssistantSpeaking,
      onFallback: fallback,
    });
  } catch (error) {
    logger.warn('[EuSpeech] Start threw, using realtime transcription', {
      error: error instanceof Error ? error.name : 'unknown',
    });
    markEuSpeechFailed();
    fallback();
  }
}
