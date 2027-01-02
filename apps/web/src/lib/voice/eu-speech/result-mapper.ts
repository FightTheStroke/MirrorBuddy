/**
 * Maps Azure AI Speech recognition results to the realtime transcript events the
 * voice session already consumes, so captions, safety checks and memory stay
 * unchanged (event-transcripts.ts / transcript-sequencer.ts).
 */

export interface SpeechResultLike {
  reason: 'RecognizedSpeech' | 'NoMatch' | 'Canceled' | 'RecognizingSpeech';
  text?: string | null;
  offsetTicks?: number;
}

export interface UserTranscriptEvent extends Record<string, unknown> {
  type: 'conversation.item.input_audio_transcription.completed';
  item_id: string;
  content_index: 0;
  transcript: string;
}

export interface UserTranscriptDeltaEvent extends Record<string, unknown> {
  type: 'conversation.item.input_audio_transcription.delta';
  delta: string;
}

export interface ResultMapperOptions {
  /** True while the tutor's audio is playing: anything heard then is treated as echo. */
  isAssistantSpeaking: () => boolean;
}

export function createResultMapper(options: ResultMapperOptions) {
  let counter = 0;
  return {
    final(result: SpeechResultLike): UserTranscriptEvent | null {
      if (result.reason !== 'RecognizedSpeech') return null;
      const transcript = typeof result.text === 'string' ? result.text.trim() : '';
      if (!transcript || options.isAssistantSpeaking()) return null;
      counter += 1;
      return {
        type: 'conversation.item.input_audio_transcription.completed',
        item_id: `eu-speech-${counter}`,
        content_index: 0,
        transcript,
      };
    },
    interim(text: string | null | undefined): UserTranscriptDeltaEvent | null {
      const delta = typeof text === 'string' ? text.trim() : '';
      if (!delta || options.isAssistantSpeaking()) return null;
      return { type: 'conversation.item.input_audio_transcription.delta', delta };
    },
  };
}
