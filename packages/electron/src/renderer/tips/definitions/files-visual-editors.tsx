import React from 'react';
import { t } from '@nimbalyst/runtime/i18n';
import { MaterialSymbol } from '@nimbalyst/runtime/ui/icons/MaterialSymbol';
import type { TipDefinition } from '../types';

const VisualEditorsIcon = <MaterialSymbol icon="lightbulb" size={20} />;

export const filesVisualEditorsTip: TipDefinition = {
  id: 'tip-files-visual-editors',
  name: 'Files Visual Editors',
  version: 1,
  trigger: {
    screen: 'files-empty',
    condition: () => true,
    priority: 10,
  },
  content: {
    icon: VisualEditorsIcon,
    title: t('Preview mockups and diagrams instantly'),
    body: t('Files like **.mockup.html**, **.excalidraw** and **.csv** open in visual editors. Ask the agent to create one and it renders live as it writes.'),
    action: {
      label: t('Try it'),
      insertPrompt: t('Create a visual mockup for '),
      variant: 'primary',
    },
  },
};
