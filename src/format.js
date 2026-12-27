// -----------------------------------------------------------------------------
// Dates and amounts, as people read them.
//
// The FDJ draws take place in Paris: their dates are shown in the
// Europe/Paris time zone whatever the time zone of the container.
// -----------------------------------------------------------------------------

import { dateFormatter } from './dateFormatter.js';

export const DRAW_TIME_ZONE = 'Europe/Paris';

// Languages the integration writes its texts in; anything else reads English.
export const LANGUAGES = ['en', 'fr', 'de', 'es'];

const LOCALES = { en: 'en-GB', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' };

const localeOf = (language) => LOCALES[language] ?? LOCALES.en;

function parts(iso) {
  const values = Object.fromEntries(
    dateFormatter('en-GB', {
      timeZone: DRAW_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map(({ type, value }) => [type, value]),
  );
  return values;
}

/** "2026-12-05": the draw day, in Paris. */
export function isoDay(iso) {
  const { year, month, day } = parts(iso);
  return `${year}-${month}-${day}`;
}

/** "2026-12-05 20:55": the draw day and time, in Paris. */
export function isoDayTime(iso) {
  const { year, month, day, hour, minute } = parts(iso);
  return `${year}-${month}-${day} ${hour}:${minute}`;
}

/** "05/12 20:55": a short draw time, fits a 12-character widget tile. */
export function shortDayTime(iso) {
  const { month, day, hour, minute } = parts(iso);
  return `${day}/${month} ${hour}:${minute}`;
}

/** "5 déc. 2026" / "5 Dec 2026": a short draw day in the reader's language. */
export function mediumDay(iso, language) {
  return dateFormatter(localeOf(language), {
    timeZone: DRAW_TIME_ZONE,
    dateStyle: 'medium',
  }).format(new Date(iso));
}

/** "1 000 000 €" / "€1,000,000" in the reader's language. */
export function euros(amount, language) {
  return new Intl.NumberFormat(localeOf(language), {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

/** "12 345" / "12,345" in the reader's language. */
export function count(value, language) {
  return new Intl.NumberFormat(localeOf(language)).format(value);
}

/**
 * Build a multi-language text `{ en, fr, de, es }` from one function of the
 * language — for the texts that embed a value formatted per language.
 */
export function localized(build) {
  return Object.fromEntries(LANGUAGES.map((language) => [language, build(language)]));
}
