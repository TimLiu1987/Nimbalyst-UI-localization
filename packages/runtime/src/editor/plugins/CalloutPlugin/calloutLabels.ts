/**
 * The callout types' names as shown in the editor. Kept out of `CalloutNode`,
 * which also loads headless; `CalloutExtension` hands the header names to it.
 */

import { t } from '../../../i18n';
import type { CalloutType } from './CalloutNode';

interface CalloutTypeText {
  /** The header of a callout without its own title. */
  name: string;
  /** The slash menu entry, and the English one that also finds it. */
  command: string;
  englishCommand: string;
  description: string;
  /** The block menu item that switches to this type. */
  changeTo: string;
}

export const CALLOUT_TEXT: Record<CalloutType, CalloutTypeText> = {
  note: {
    name: t('Note'),
    command: t('Callout: Note'),
    englishCommand: 'Callout: Note',
    description: t('Insert a note callout'),
    changeTo: t('Change to note'),
  },
  tip: {
    name: t('Tip'),
    command: t('Callout: Tip'),
    englishCommand: 'Callout: Tip',
    description: t('Insert a tip callout'),
    changeTo: t('Change to tip'),
  },
  important: {
    name: t('Important'),
    command: t('Callout: Important'),
    englishCommand: 'Callout: Important',
    description: t('Insert a important callout'),
    changeTo: t('Change to important'),
  },
  warning: {
    name: t('Warning'),
    command: t('Callout: Warning'),
    englishCommand: 'Callout: Warning',
    description: t('Insert a warning callout'),
    changeTo: t('Change to warning'),
  },
  caution: {
    name: t('Caution'),
    command: t('Callout: Caution'),
    englishCommand: 'Callout: Caution',
    description: t('Insert a caution callout'),
    changeTo: t('Change to caution'),
  },
};
