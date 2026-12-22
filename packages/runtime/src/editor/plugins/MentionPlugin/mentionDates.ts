/**
 * Date mention helpers that load headless with `MentionNodeCore`. Dates are
 * calendar days with no time zone; every computation here works in the
 * viewer's local calendar so "today" means the viewer's today. What the editor
 * shows for a date is in `mentionDateLabels.ts`.
 */

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseIsoDate(value: string): { year: number; month: number; day: number } | null {
  const match = value.match(ISO_DATE_REGEX);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  return { year, month, day };
}

/** True for a real calendar date written `YYYY-MM-DD`. */
export function isIsoDate(value: string): boolean {
  return parseIsoDate(value) !== null;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** The viewer's local calendar day as `YYYY-MM-DD`. */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Calendar days from `now`'s local day to `iso` (negative in the past). */
export function daysFromToday(iso: string, now: Date): number | null {
  const parsed = parseIsoDate(iso);
  if (!parsed) return null;
  const target = Date.UTC(parsed.year, parsed.month - 1, parsed.day);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / DAY_MS);
}

/** Midnight of `iso` in the viewer's time zone. */
export function localDate(iso: string): Date | null {
  const parsed = parseIsoDate(iso);
  return parsed ? new Date(parsed.year, parsed.month - 1, parsed.day) : null;
}
