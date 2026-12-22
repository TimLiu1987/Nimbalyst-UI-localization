/**
 * `./index` for a host that only shows English. The browser build swaps this in
 * (packages/collab-bundle/vite.config.ts), so i18next and the translations stay
 * out of its eager code. It must not import `./locales` or i18next. The shared
 * test in `__tests__/i18n.test.tsx` holds `t` to the same English as `./index`.
 */
import type { TranslateValues } from './index';
import type { Locale } from './locales';
import en from './locales/en';

const messages: Record<string, string> = en;
const plurals = new Intl.PluralRules('en');

export function t(source: string, values: TranslateValues = {}): string {
  const { context, count } = values;
  const bases = context === undefined || context === '' ? [source] : [`${source}_${context}`, source];
  const keys = typeof count === 'number'
    ? bases.flatMap((base) => [`${base}_${plurals.select(count)}`, base])
    : bases;
  const key = keys.find((candidate) => Object.hasOwn(messages, candidate));
  // One pass, so a value that looks like a placeholder is inserted literally.
  return (key === undefined ? source : messages[key]).replace(/\{\{(.+?)\}\}/g, (placeholder, name: string) => {
    const value = name.trim();
    return Object.hasOwn(values, value) ? String(values[value] ?? '') : placeholder;
  });
}

export function getLocale(): Locale {
  return 'en';
}

export function setLocale(_locale: Locale): void {}
