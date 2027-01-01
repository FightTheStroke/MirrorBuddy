import { describe, it, expect } from 'vitest';
import { getCrisisResponse } from '../crisis-messages';

const IT_CRISIS =
  'Mi preoccupo per te. Per favore, parla con un adulto di fiducia o chiama Telefono Azzurro (19696).';

describe('getCrisisResponse', () => {
  it('keeps the Italian message byte-identical', () => {
    expect(getCrisisResponse('it')).toBe(IT_CRISIS);
  });

  it.each([
    ['en', ['0800 1111', '1800 66 66 66', '112']],
    ['fr', ['119', '3114', '147', '112']],
    ['de', ['116 111', '0800 111 0 111', '147', '112']],
    ['es', ['900 20 20 10', '024', '112']],
  ])('%s message carries its helplines', (locale, numbers) => {
    const text = getCrisisResponse(locale);
    for (const n of numbers) expect(text).toContain(n);
    expect(text).not.toContain('19696');
  });

  it.each([undefined, null, '', 'ja', 'xx-YY'])('falls back to Italian for %j', (locale) => {
    expect(getCrisisResponse(locale as string | undefined | null)).toBe(IT_CRISIS);
  });

  it('accepts region-tagged locales', () => {
    expect(getCrisisResponse('fr-CH')).toBe(getCrisisResponse('fr'));
  });

  it('never claims 24h for ANAR', () => {
    expect(getCrisisResponse('es')).toMatch(/ANAR \(900 20 20 10\) o al 024, que atiende las 24 horas/);
  });
});
