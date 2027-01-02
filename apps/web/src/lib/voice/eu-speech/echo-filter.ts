/**
 * Keeps the tutor's own voice out of the student's transcript. The realtime model
 * still hears the student (barge-in is unaffected); this only decides which
 * Speech results become captions and safety text.
 */

export interface EchoFilterOptions {
  isAssistantSpeaking: () => boolean;
  now?: () => number;
}

const TAIL_MS = 700;
const MAX_ASSISTANT_CHARS = 600;
const MIN_TOKENS = 3;
const OVERLAP = 0.7;

function tokens(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

export function createEchoFilter(options: EchoFilterOptions) {
  const now = options.now ?? Date.now;
  let assistantText = '';
  let lastSpeakingAt = Number.NEGATIVE_INFINITY;

  return {
    noteAssistantText(text: string | null | undefined): void {
      if (typeof text !== 'string' || !text) return;
      assistantText = (assistantText + ' ' + text).slice(-MAX_ASSISTANT_CHARS);
      lastSpeakingAt = now();
    },
    isEcho(text: string | null | undefined): boolean {
      const speaking = options.isAssistantSpeaking();
      if (speaking) lastSpeakingAt = now();
      if (!speaking && now() - lastSpeakingAt > TAIL_MS) return false;
      const words = typeof text === 'string' ? tokens(text) : [];
      if (words.length < MIN_TOKENS || !assistantText) return false;
      const known = new Set(tokens(assistantText));
      const hits = words.filter((w) => known.has(w)).length;
      return hits / words.length >= OVERLAP;
    },
  };
}
