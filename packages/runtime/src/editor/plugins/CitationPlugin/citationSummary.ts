import type { CitationSummary } from '../../../core/citationSyntax';
import { t } from '../../../i18n';

/** What the sources line lists: `3 from Greg`, `2 documents`, `1 link`. */
export function formatCitationSummaryParts(summary: CitationSummary): string[] {
  const parts = summary.people.map(({ by, count }) => t('{{number}} from {{name}}', { number: count, name: by }));
  if (summary.documents > 0) parts.push(t('{{count}} documents', { count: summary.documents }));
  if (summary.links > 0) parts.push(t('{{count}} links', { count: summary.links }));
  return parts;
}
