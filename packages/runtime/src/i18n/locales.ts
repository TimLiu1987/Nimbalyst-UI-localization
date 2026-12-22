/**
 * The UI languages Nimbalyst ships. Adding one takes two steps: copy
 * `locales/zh-TW/` to `locales/<tag>/` and translate it, then add a line here.
 * See docs/LOCALIZATION.md.
 */
import en from './locales/en';
import zhTW from './locales/zh-TW';

export type Messages = Record<string, string>;

export interface LocaleDefinition {
  /** The language's own name, shown untranslated in Settings. */
  label: string;
  /**
   * Lowercase BCP-47 prefixes of system locales this language serves. Only
   * consulted when the setting is `system`.
   */
  systemPrefixes: readonly string[];
  messages: Messages;
}

export const LOCALES = {
  en: { label: 'English', systemPrefixes: ['en'], messages: en },
  'zh-TW': {
    label: '繁體中文',
    systemPrefixes: ['zh-tw', 'zh-hant', 'zh-hk', 'zh-mo'],
    messages: zhTW,
  },
} satisfies Record<string, LocaleDefinition>;

export type Locale = keyof typeof LOCALES;

export const DEFAULT_LOCALE: Locale = 'en';

/** Follow the operating system's language list. */
export const SYSTEM_LANGUAGE = 'system';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && Object.keys(LOCALES).includes(value);
}

/**
 * Turn the stored language setting into a locale we ship. A language that a
 * later build dropped falls back to English rather than failing.
 */
export function resolveLocale(setting: string, systemLanguages: readonly string[] = []): Locale {
  if (isLocale(setting)) return setting;
  if (setting !== SYSTEM_LANGUAGE) return DEFAULT_LOCALE;
  for (const language of systemLanguages) {
    const tag = language.replace(/_/g, '-').toLowerCase();
    for (const [locale, { systemPrefixes }] of Object.entries(LOCALES)) {
      if (systemPrefixes.some((prefix) => tag === prefix || tag.startsWith(`${prefix}-`))) {
        return locale as Locale;
      }
    }
  }
  return DEFAULT_LOCALE;
}
