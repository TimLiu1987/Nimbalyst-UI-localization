import { useEffect, useState } from 'react';
import type { LexicalEditor } from 'lexical';
import { parseRunSheet, rollupRunSheet } from '@nimbalyst/runtime/core/runSheet';
import type { RunSheetStepRollup } from '@nimbalyst/runtime/core/runSheetTypes';
import { useRunSheetSession } from '@nimbalyst/runtime/editor/plugins/RunSheetPlugin/runSheetLive';
import { DocumentHeaderRegistry, type DocumentHeaderComponentProps } from '@nimbalyst/runtime/plugins/TrackerPlugin/documentHeader';
import { navigateToTrackerReference, useResolvedTrackerReference } from '@nimbalyst/runtime/plugins/TrackerLinkPlugin/trackerReferenceData';
import { t } from '@nimbalyst/runtime/i18n';

function TrackerLink({ reference }: { reference: string }) {
  const item = useResolvedTrackerReference(reference);
  return item && (
    <button type="button" className="text-nim-link" onClick={() => navigateToTrackerReference(item)} title={item.title}>
      {item.issueKey ?? reference}
    </button>
  );
}

function StepLink({ step, filePath, editor, index }: {
  step: RunSheetStepRollup;
  filePath: string;
  editor: LexicalEditor;
  index: number;
}) {
  const live = useRunSheetSession(step.owner, filePath);
  const [state, tone] = live?.state === 'waiting' ? [t('Waiting'), 'yellow']
    : step.blocked ? [t('Blocked'), 'yellow']
    : step.inFixRound ? [t('Needs review'), 'yellow']
    : step.accepted ? [t('Complete'), 'green']
    : step.progress !== undefined ? [`${step.progress}%`, 'active']
    : live?.state === 'running' ? [t('Running'), 'active']
    : step.reached ? [t('In progress'), 'active'] : [t('Planned'), 'planned'];
  const label = `${step.title} — ${state}`;
  const color = tone === 'green' ? 'bg-[var(--nim-text-color-green)]'
    : tone === 'yellow' ? 'bg-[var(--nim-text-color-yellow)]'
    : tone === 'planned' ? 'bg-[var(--nim-text-muted)]' : 'bg-nim-primary';
  return (
    <button type="button" title={label} aria-label={label} className="flex-1 min-w-0 py-2"
      onClick={() => editor.getRootElement()?.querySelectorAll('[data-step-id]')[index]?.scrollIntoView({ block: 'center' })}>
      <span className={`block h-1.5 rounded-sm ${color}`} />
    </button>
  );
}

function RunSheetHeader({ editor, getContent, contentVersion, filePath }: DocumentHeaderComponentProps) {
  const [sheet, setSheet] = useState(() => parseRunSheet(getContent()));
  useEffect(() => {
    const refresh = () => setSheet(parseRunSheet(getContent()));
    refresh();
    if (!editor) return;
    // Ignore caret moves. Coalesce typing and read from this editor, including unsaved changes.
    let timer: ReturnType<typeof setTimeout>;
    const stop = (editor as LexicalEditor).registerUpdateListener(({ dirtyElements, dirtyLeaves }) => {
      if (!dirtyElements.size && !dirtyLeaves.size) return;
      clearTimeout(timer);
      timer = setTimeout(refresh, 150);
    });
    return () => { stop(); clearTimeout(timer); };
  }, [editor, getContent, contentVersion]);

  if (!editor || !sheet.isRunSheet || !sheet.steps.length) return null;
  const { steps, acceptedSteps, openQuestions } = rollupRunSheet(sheet);
  if (!steps.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 px-3 pt-2 text-xs text-nim-muted" data-testid="run-sheet-progress">
      {sheet.frontmatter.tracker && <TrackerLink reference={sheet.frontmatter.tracker} />}
      <span>{t('{{done}} of {{total}} complete', { done: acceptedSteps, total: steps.length })}</span>
      <div className="flex flex-1 min-w-16 gap-0.5">
        {steps.map((step, index) => <StepLink key={index} {...{ step, index, filePath, editor }} />)}
      </div>
      {openQuestions > 0 && (
        <button type="button" className="text-nim-link"
          onClick={() => editor.getRootElement()?.querySelector('.decision-block:not(.decision-block--broken)')?.scrollIntoView({ block: 'center' })}>
          {t('{{count}} open questions', { count: openQuestions })}
        </button>
      )}
    </div>
  );
}

DocumentHeaderRegistry.register({
  id: 'run-sheet-progress',
  priority: 10,
  inline: true,
  shouldRender: content => content.includes('runSheet') && parseRunSheet(content).isRunSheet,
  component: RunSheetHeader,
});
