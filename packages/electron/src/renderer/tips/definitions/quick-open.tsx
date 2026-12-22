/**
 * Tip: Quick Open
 *
 * Surfaces fuzzy file open to returning users, in sessions and on the Files
 * empty state.
 */

import React from 'react';
import { t } from '@nimbalyst/runtime/i18n';
import { MaterialSymbol } from '@nimbalyst/runtime/ui/icons/MaterialSymbol';
import { FEATURE_USAGE_KEYS } from '../../../shared/featureUsage';
import { KeyboardShortcuts, getShortcutDisplay } from '../../../shared/KeyboardShortcuts';
import type { TipDefinition } from '../types';
import { TIP_BAND } from './bands';

const SearchIcon = <MaterialSymbol icon="search" size={16} />;
const shortcut = getShortcutDisplay(KeyboardShortcuts.file.open);

export const quickOpenTip: TipDefinition = {
  id: 'tip-quick-open',
  name: 'Quick Open Shortcut',
  version: 1,
  trigger: {
    screen: ['*', 'files-empty'],
    condition: (context) =>
      context.hasReachedCount(FEATURE_USAGE_KEYS.APP_LAUNCH, 7),
    delay: 2000,
    priority: TIP_BAND.rotation,
  },
  content: {
    icon: SearchIcon,
    title: t('Open any file by typing part of its name'),
    body: t('Skip the file tree. **{{shortcut}}** opens a fuzzy finder over every file in the project: type a fragment of the path and press Enter.', { shortcut }),
  },
};
