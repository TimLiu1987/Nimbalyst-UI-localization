/**
 * How the editor shows a date mention and offers one in the `@` menu. Display
 * only: the file and the clipboard keep `@YYYY-MM-DD` (`MentionNodeCore`).
 */

import { getLocale, t } from '../../../i18n';
import { daysFromToday, isIsoDate, localDate, toIsoDate } from './mentionDates';

/**
 * What a date chip shows: "today", "tomorrow", "yesterday", "in 6 days" or
 * "3 days ago" within a week, otherwise "Oct 15" (this year) or
 * "Oct 15, 2027".
 */
export function formatRelativeDate(iso: string, now: Date = new Date()): string {
  const days = daysFromToday(iso, now);
  const date = localDate(iso);
  if (days === null || !date) return iso;
  if (days === 0) return t('today');
  if (days === 1) return t('tomorrow');
  if (days === -1) return t('yesterday');
  if (days > 1 && days <= 7) return t('in {{count}} days', { count: days });
  if (days < -1 && days >= -7) return t('{{count}} days ago', { count: -days });
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(getLocale(), sameYear
    ? { month: 'short', day: 'numeric' }
    : { month: 'short', day: 'numeric', year: 'numeric' });
}

/** The chip's hover text: "Thursday, October 15, 2026". */
export function formatAbsoluteDate(iso: string): string {
  const date = localDate(iso);
  return date
    ? date.toLocaleDateString(getLocale(), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    : iso;
}

export interface DateShortcut {
  label: string;
  iso: string;
}

function addDays(now: Date, days: number): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

/**
 * The date options the `@` typeahead offers for `query`: today, tomorrow and
 * next week (matched by prefix, in English or the interface language), all of
 * them for "date", or the typed date itself once it is a full
 * `YYYY-MM-DD`.
 */
export function dateShortcuts(query: string, now: Date = new Date()): DateShortcut[] {
  const q = query.trim().toLowerCase();
  if (isIsoDate(q)) return [{ label: q, iso: q }];
  const all = [
    { label: t('Today'), english: 'today', iso: toIsoDate(now) },
    { label: t('Tomorrow'), english: 'tomorrow', iso: toIsoDate(addDays(now, 1)) },
    { label: t('Next week'), english: 'next week', iso: toIsoDate(addDays(now, 7)) },
  ];
  const isAll = 'date'.startsWith(q) || t('date').startsWith(q);
  return all
    .filter(({ label, english }) => isAll || label.toLowerCase().startsWith(q) || english.startsWith(q))
    .map(({ label, iso }) => ({ label, iso }));
}
