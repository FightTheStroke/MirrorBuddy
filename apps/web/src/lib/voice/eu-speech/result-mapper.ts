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

export interface ResultMapperOptions {
  /** True when the recognized text is the tutor's own voice picked up by the microphone. */
  isEcho: (text: string) => boolean;
}

export function createResultMapper(options: ResultMapperOptions) {
  let counter = 0;
  return {
    final(result: SpeechResultLike): UserTranscriptEvent | null {
      if (result.reason !== 'RecognizedSpeech') return null;
      const transcript = typeof result.text === 'string' ? result.text.trim() : '';
      if (!transcript || options.isEcho(transcript)) return null;
      counter += 1;
      return {
        type: 'conversation.item.input_audio_transcription.completed',
        item_id: `eu-speech-${counter}`,
        content_index: 0,
        transcript,
      };
    },
  };
}
