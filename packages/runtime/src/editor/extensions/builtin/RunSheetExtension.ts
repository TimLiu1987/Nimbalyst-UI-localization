/**
 * Headless extension that owns the run sheet blocks: the ```steps, ```findings
 * and ```ship nodes, their fence transformers, and the slash entries that
 * insert one with a starter body.
 */

import {
  $getSelection,
  $insertNodes,
  $isRangeSelection,
  COMMAND_PRIORITY_EDITOR,
  defineExtension,
} from 'lexical';

import { t } from '../../../i18n';
import {
  $createFindingsNode,
  $createShipNode,
  $createStepsNode,
  FindingsNode,
  ShipNode,
  StepsNode,
} from '../../plugins/RunSheetPlugin/RunSheetNodes';
import { RUN_SHEET_TRANSFORMERS } from '../../plugins/RunSheetPlugin/RunSheetTransformers';
import { INSERT_RUN_SHEET_BLOCK_COMMAND } from '../../plugins/RunSheetPlugin/RunSheetCommands';
import { setExtensionContributions } from '../extensionContributionsStore';

const NAME = '@nimbalyst/editor/run-sheet';

export const RunSheetExtension = defineExtension({
  name: NAME,
  nodes: [StepsNode, FindingsNode, ShipNode],
  register: (editor) =>
    editor.registerCommand(
      INSERT_RUN_SHEET_BLOCK_COMMAND,
      (kind) => {
        if (!$isRangeSelection($getSelection())) return false;
        $insertNodes([kind === 'findings' ? $createFindingsNode() : kind === 'ship' ? $createShipNode() : $createStepsNode()]);
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    ),
});

setExtensionContributions(NAME, {
  markdownTransformers: RUN_SHEET_TRANSFORMERS,
  userCommands: [
    {
      title: t('Steps'),
      description: t('An outline of steps with owners, stages and evidence'),
      icon: 'checklist',
      keywords: ['steps', 'plan', 'run sheet', 'orchestration', 'stages', 'progress'],
      command: INSERT_RUN_SHEET_BLOCK_COMMAND,
      payload: 'steps',
    },
    {
      title: t('Findings'),
      description: t('Review findings by round, open ones first'),
      icon: 'rule',
      keywords: ['findings', 'review', 'run sheet', 'orchestration', 'issues'],
      command: INSERT_RUN_SHEET_BLOCK_COMMAND,
      payload: 'findings',
    },
    {
      title: t('Ship state'),
      description: t('Gate, commit and deploy per repository'),
      icon: 'rocket_launch',
      keywords: ['Ship state', 'ship', 'gate', 'deploy', 'commit', 'run sheet', 'orchestration'],
      command: INSERT_RUN_SHEET_BLOCK_COMMAND,
      payload: 'ship',
    },
  ],
});
