/**
 * Student-facing crisis message, per locale.
 * Helpline numbers come only from official sources (service site or public body),
 * checked 2027-01-01 — see the PR for the URL of each number. Italian is the
 * default and must stay byte-identical to the original SAFE_RESPONSES.crisis.
 * System safety message, not a Maestro persona: informal address for children.
 */

const CRISIS_MESSAGES = {
  it: 'Mi preoccupo per te. Per favore, parla con un adulto di fiducia o chiama Telefono Azzurro (19696).',
  en: "I'm worried about you. Please talk to an adult you trust. If you need to talk to someone now: Childline 0800 1111 in the UK or 1800 66 66 66 in Ireland (free, day and night). In an emergency, call 112.",
  fr: "Je m'inquiète pour toi. Parle à un adulte de confiance. Si tu as besoin de parler à quelqu'un maintenant : en France, appelle le 119 ou le 3114 (gratuits, jour et nuit) ; en Suisse, le 147. En cas d'urgence, appelle le 112.",
  de: 'Ich mache mir Sorgen um dich. Bitte sprich mit einem Erwachsenen, dem du vertraust. Wenn du jetzt mit jemandem reden möchtest: in Deutschland die Nummer gegen Kummer 116 111 (Mo–Sa 14–20 Uhr) oder die TelefonSeelsorge 0800 111 0 111 (rund um die Uhr), in Österreich und in der Schweiz die 147. Im Notfall ruf 112 an.',
  es: 'Me preocupo por ti. Por favor, habla con un adulto de confianza. Si necesitas hablar con alguien ahora, en España puedes llamar gratis a la Fundación ANAR (900 20 20 10) o al 024, que atiende las 24 horas. En una emergencia, llama al 112.',
} as const;

type CrisisLocale = keyof typeof CRISIS_MESSAGES;

function isCrisisLocale(value: string): value is CrisisLocale {
  return Object.prototype.hasOwnProperty.call(CRISIS_MESSAGES, value);
}

/** Crisis message for the student's locale; unknown, empty or missing → Italian. */
export function getCrisisResponse(locale?: string | null): string {
  const base = typeof locale === 'string' ? locale.toLowerCase().split(/[-_]/)[0] : '';
  return isCrisisLocale(base) ? CRISIS_MESSAGES[base] : CRISIS_MESSAGES.it;
}
