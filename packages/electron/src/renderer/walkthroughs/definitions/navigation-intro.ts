/**
 * Navigation Introduction Walkthroughs
 *
 * Two context-aware walkthroughs that introduce users to the OTHER mode:
 * - In Files mode: introduces Agent Mode
 * - In Agent mode: introduces Files Mode
 */

import { t } from '@nimbalyst/runtime/i18n';
import { KeyboardShortcuts } from '../../../shared/KeyboardShortcuts';
import type { WalkthroughDefinition } from '../types';

/**
 * Shown in Files mode to introduce Agent Mode.
 */
export const agentModeIntro: WalkthroughDefinition = {
  id: 'agent-mode-intro',
  name: 'Agent Mode Introduction',
  version: 1,
  trigger: {
    screen: 'files',
    delay: 500,
    priority: 5,
  },
  steps: [
    {
      id: 'agent-mode',
      target: {
        testId: 'agent-mode-button',
      },
      title: t('Agent Mode'),
      body: t('A focused coding agent management interface. Manage many running AI agent sessions, track their execution, control their commits and organize them with a Kanban board. Pick your agent, give instructions, and the AI agent will write code, run commands, and make changes across your project.'),
      placement: 'right',
      shortcut: KeyboardShortcuts.view.agentMode,
    },
  ],
};

/**
 * Shown in Agent mode to introduce Files Mode.
 */
export const filesModeIntro: WalkthroughDefinition = {
  id: 'files-mode-intro',
  name: 'Files Mode Introduction',
  version: 1,
  trigger: {
    screen: 'agent',
    delay: 500,
    priority: 5,
  },
  steps: [
    {
      id: 'files-mode',
      target: {
        testId: 'files-mode-button',
      },
      title: t('Files Mode'),
      body: t('Browse and edit your project files. Open markdown documents, code files, and more. The AI assistant sidebar is available here too.'),
      placement: 'right',
      shortcut: KeyboardShortcuts.view.filesMode,
    },
  ],
};
