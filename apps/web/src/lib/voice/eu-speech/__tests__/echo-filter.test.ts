import { describe, it, expect } from 'vitest';
import { createEchoFilter } from '../echo-filter';

const TUTOR = 'La fotosintesi clorofilliana trasforma la luce del sole in energia chimica';

function setup(speaking: boolean, nowMs = 1000) {
  const state = { speaking, now: nowMs };
  const filter = createEchoFilter({
    isAssistantSpeaking: () => state.speaking,
    now: () => state.now,
  });
  filter.noteAssistantText(TUTOR);
  return { state, filter };
}

describe('createEchoFilter', () => {
  it('never drops anything when the tutor is silent long enough', () => {
    const { state, filter } = setup(false, 10_000);
    state.now = 20_000;
    expect(filter.isEcho('trasforma la luce del sole in energia')).toBe(false);
  });

  it('drops a recognition that repeats the tutor speech while the tutor speaks', () => {
    const { filter } = setup(true);
    expect(filter.isEcho('La fotosintesi clorofilliana trasforma la luce')).toBe(true);
  });

  it('keeps a barge-in that is different from the tutor text (safety text must survive)', () => {
    const { filter } = setup(true);
    expect(filter.isEcho('a volte penso che sarebbe meglio se io non ci fossi più')).toBe(false);
  });

  it('keeps very short replies such as "no" or "sì grazie" even if the words overlap', () => {
    const { filter } = setup(true);
    expect(filter.isEcho('la luce')).toBe(false);
  });

  it('still drops the echo tail shortly after the tutor stops, then stops dropping', () => {
    const { state, filter } = setup(true, 1000);
    state.speaking = false;
    state.now = 1300;
    expect(filter.isEcho('trasforma la luce del sole')).toBe(true);
    state.now = 3000;
    expect(filter.isEcho('trasforma la luce del sole')).toBe(false);
  });

  it('ignores accents and punctuation and is null-safe', () => {
    const { filter } = setup(true);
    expect(filter.isEcho('LA FOTOSINTESI, clorofilliana: trasforma!')).toBe(true);
    expect(filter.isEcho('')).toBe(false);
    filter.noteAssistantText(undefined as unknown as string);
  });
});
