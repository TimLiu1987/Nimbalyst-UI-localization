/**
 * UI translation for every process. The English source text is the key, so a
 * string without a translation shows in English:
 *
 *   t('New File')
 *   t('Delete {{name}}?', { name })
 *   t('{{count}} files', { count })   // English singular: locales/en
 *
 * The locale is fixed before any other module evaluates, so `t()` is safe at
 * module level. Changing language therefore reloads the window; components do
 * not subscribe. See docs/LOCALIZATION.md.
 */
import i18next from 'i18next';
import { LOCALE_GLOBAL } from './localeGlobal';
import { DEFAULT_LOCALE, LOCALES, isLocale, type Locale } from './locales';

export * from './locales';

export type TranslateValues = Record<string, string | number>;

/**
 * Read here, not passed in by the entry module: bundled chunks evaluate before
 * the entry body, and module-level strings would already be English.
 */
function hostLocale(): Locale {
  const value = (globalThis as Record<string, unknown>)[LOCALE_GLOBAL];
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

const instance = i18next.createInstance();

void instance.init({
  lng: hostLocale(),
  fallbackLng: DEFAULT_LOCALE,
  resources: Object.fromEntries(
    Object.entries(LOCALES).map(([locale, { messages }]) => [locale, { translation: messages }]),
  ),
  // Keys are sentences: `.` and `:` are punctuation, not paths.
  keySeparator: false,
  nsSeparator: false,
  // React and native menus escape on their own.
  interpolation: { escapeValue: false },
  initAsync: false,
});

export function t(source: string, values: TranslateValues = {}): string {
  return instance.t(source, values);
}

export function getLocale(): Locale {
  return instance.language as Locale;
}

/** For the main process, which reads the setting itself. Renderers reload instead. */
export function setLocale(locale: Locale): void {
  void instance.changeLanguage(locale);
}
