/**
 * `t()` for the application menu. The command palette knows menu items by their
 * English label paths (`View > Theme > System`), which must not change with the
 * language, so this remembers the English text of every label it translates.
 * `addEnglishLabels` puts it on the finished template, in one place: a menu item
 * needs nothing beyond `label: t('...')`.
 */
import { getLocale, t as translate, type TranslateValues } from '@nimbalyst/runtime/i18n';

let locale: string | undefined;
const englishByLabel = new Map<string, string>();

export function t(source: string, values: TranslateValues = {}): string {
  if (locale !== getLocale()) {
    locale = getLocale();
    englishByLabel.clear();
  }
  const label = translate(source, values);
  const english = source.replace(/{{\s*(\w+)\s*}}/g, (_match, name: string) => String(values[name] ?? ''));
  if (label !== english) englishByLabel.set(label, english);
  return label;
}

/** Names of projects and windows are not translated and get no English label. */
export function addEnglishLabels<T extends Record<string, any>>(template: readonly T[]): T[] {
  return template.map((item) => {
    const englishLabel = englishByLabel.get(item.label);
    return {
      ...item,
      ...(englishLabel !== undefined && { englishLabel }),
      ...(Array.isArray(item.submenu) && { submenu: addEnglishLabels(item.submenu) }),
    };
  });
}
