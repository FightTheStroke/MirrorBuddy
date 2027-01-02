/**
 * Azure AI Speech locale and phrase-hint selection for the five student locales.
 * Phase 1 (flag voice_eu_speech_transcription): see DESIGN notes in the PR.
 */

const SPEECH_LOCALES: Record<string, string> = {
  it: 'it-IT',
  en: 'en-GB',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
};

const DEFAULT_LOCALE = 'it';

// Short school vocabulary that general models often mishear; capped well below
// the service limit so the phrase list stays cheap to send.
const PHRASE_HINTS: Record<string, string[]> = {
  it: ['MirrorBuddy', 'fotosintesi', 'equazione', 'denominatore', 'Risorgimento', 'analisi logica'],
  en: ['MirrorBuddy', 'photosynthesis', 'equation', 'denominator', 'fractions'],
  fr: ['MirrorBuddy', 'photosynthèse', 'équation', 'dénominateur', 'fractions'],
  de: ['MirrorBuddy', 'Fotosynthese', 'Gleichung', 'Nenner', 'Bruchrechnung'],
  es: ['MirrorBuddy', 'fotosíntesis', 'ecuación', 'denominador', 'fracciones'],
};

function normalize(locale: string | null | undefined): string {
  const base = (locale ?? '').toLowerCase().split('-')[0];
  return base in SPEECH_LOCALES ? base : DEFAULT_LOCALE;
}

export function speechLocaleFor(locale: string | null | undefined): string {
  return SPEECH_LOCALES[normalize(locale)];
}

export function phraseHintsFor(locale: string | null | undefined): string[] {
  return PHRASE_HINTS[normalize(locale)];
}
