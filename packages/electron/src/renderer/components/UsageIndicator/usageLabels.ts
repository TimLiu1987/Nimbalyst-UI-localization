import { t } from '@nimbalyst/runtime/i18n';

/**
 * The fixed meter names and window descriptions from shared/*Usage.ts. Those
 * stay in English because usage history stores them; translate on display.
 */
const USAGE_LABELS = new Map<string, string>([
  ['Session', t('Session')],
  ['Daily', t('Daily')],
  ['Weekly', t('Weekly')],
  ['Monthly', t('Monthly')],
  ['Annual', t('Annual')],
  ['Usage', t('Usage')],
  ['Secondary usage', t('Secondary usage')],
  ['5-hour', t('5-hour')],
  ['Opus (Weekly)', t('Opus (Weekly)')],
  ['Usage window', t('Usage window')],
  ['5-hour window', t('5-hour window')],
  ['24-hour window', t('24-hour window')],
  ['7-day window', t('7-day window')],
  ['30-day window', t('30-day window')],
  ['365-day window', t('365-day window')],
]);

/** The translated label, or the label itself when it is not a fixed one. */
export function usageLabel(label: string): string {
  return USAGE_LABELS.get(label) ?? label;
}
