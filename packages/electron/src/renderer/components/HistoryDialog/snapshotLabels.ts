import { getLocale, t } from '@nimbalyst/runtime/i18n';

/** Names in the snapshot lists. The lists capitalize them with CSS. */
const LIST_LABELS = new Map([
  ['auto-save', t('auto save')],
  ['auto', t('auto')],
  ['manual', t('manual')],
  ['ai-diff', t('ai diff')],
  ['ai-edit', t('ai edit')],
  ['pre-apply', t('pre apply')],
  ['pre-edit', t('pre edit')],
  ['incremental-approval', t('incremental approval')],
  ['external-change', t('external change')],
]);

/** Names above a diff, where they are followed by a time. */
const VERSION_LABELS = new Map([
  ['ai-diff', t('AI Edit')],
  ['pre-apply', t('Pre-edit')],
  ['pre-edit', t('AI Session Start')],
  ['incremental-approval', t('Partial Review')],
  ['manual', t('Manual Save')],
  ['auto-save', t('Auto-save')],
  ['external-change', t('External Change')],
]);

export function snapshotTypeLabel(type: string): string {
  return LIST_LABELS.get(type) ?? type.replace('-', ' ');
}

export function formatSnapshotTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  const diff = Date.now() - date.getTime();

  // Less than 1 hour
  if (diff < 3600000) {
    return t('{{count}} minutes ago', { count: Math.floor(diff / 60000) });
  }

  // Less than 24 hours
  if (diff < 86400000) {
    return t('{{count}} hours ago', { count: Math.floor(diff / 3600000) });
  }

  // Less than 7 days
  if (diff < 604800000) {
    return t('{{count}} days ago', { count: Math.floor(diff / 86400000) });
  }

  // Show full date
  return `${date.toLocaleDateString(getLocale())} ${date.toLocaleTimeString(getLocale())}`;
}

export function formatVersionLabel(type: string, timestamp: string): string {
  return `${VERSION_LABELS.get(type) ?? type} ${formatSnapshotTimestamp(timestamp)}`;
}
