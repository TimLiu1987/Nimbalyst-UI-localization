import { t } from '../../../i18n';

export function getShowInFileBrowserLabel(
  platform = typeof navigator !== 'undefined' ? navigator.platform : '',
): string {
  if (platform.startsWith('Mac')) return t('Show in Finder');
  if (platform.startsWith('Win')) return t('Show in Explorer');
  return t('Show in Folder');
}
