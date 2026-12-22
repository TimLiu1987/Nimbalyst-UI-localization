/** The faint text a mark shows, in the interface language. The markdown and copied HTML keep `core/pageMarkSyntax`'s English. */

import { formatPageMarkDate, type PageMarkAttrs, type PageMarkKind } from '../../../core/pageMarkSyntax';
import { getLocale, t } from '../../../i18n';
import { localDate } from '../MentionPlugin/mentionDates';

export const PAGE_MARK_KIND_LABEL: Record<PageMarkKind, string> = {
  decided: t('decided'),
  open: t('open', { context: 'mark' }),
};

/** `Sep 30`, or `Sep 30, 2025` in another year. */
export function pageMarkDateLabel(on: string): string {
  const year = new Date().getFullYear();
  const date = localDate(on);
  if (getLocale() === 'en' || !date) return formatPageMarkDate(on, year);
  return date.toLocaleDateString(getLocale(), {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() === year ? {} : { year: 'numeric' }),
  });
}

/** `Greg, Sep 30, over our own engine`, as `describePageMark`. */
export function pageMarkWhoLabel(attrs: PageMarkAttrs): string {
  return [
    attrs.by,
    attrs.on && pageMarkDateLabel(attrs.on),
    attrs.over && attrs.kind === 'decided' && t('over {{choice}}', { choice: attrs.over }),
  ].filter(Boolean).join(', ');
}
