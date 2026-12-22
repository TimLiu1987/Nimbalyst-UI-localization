/** Opening a step only inspects it. Child checkboxes still write to the fence. */

import React, { useEffect, useMemo, useState, type JSX } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import type { NodeKey } from 'lexical';

import { t } from '../../../i18n';
import { acceptedStageIndex, parseStepsFence, rollupRunSheetStep, runSheetEditTargets, setStepChildDone } from '../../../core/runSheet';
import type { RunSheetStep, RunSheetStepsBlock } from '../../../core/runSheetTypes';
import { CheckGlyph, OwnerChip, RunSheetBroken, RunSheetFrame, writeBlockSource } from './RunSheetShared';
import { useRunSheetSession } from './runSheetLive';
import type { StepFixRound } from './editorFindings';

type StepState = 'fix' | 'accepted' | 'active' | 'waiting' | 'blocked' | 'planned';

const CANNOT_WRITE_BACK = t('This child is written in a layout that cannot be changed from here. Edit the block to change it.');
const CHILD_CHANGED = t('This child changed before your change was saved.');

function childKey(stepId: string, index: number): string {
  return `child:${stepId}:${index}`;
}

function fixRoundText(fix: StepFixRound): string {
  return fix.round === undefined
    ? t('Fix round, {{count}} open findings', { count: fix.open })
    : t('Fix round {{round}}, {{count}} open findings', { round: fix.round, count: fix.open });
}

/** What a screen reader says for the glyph. */
const STATE_LABEL: Record<StepState, string> = {
  fix: t('fix'),
  accepted: t('Complete'),
  active: t('active'),
  waiting: t('waiting'),
  blocked: t('blocked'),
  planned: t('planned'),
};

function StepRow({
  writable,
  block,
  step,
  fix,
  filePath,
  canToggle,
  errors,
  onToggle,
}: {
  writable: boolean[];
  block: RunSheetStepsBlock;
  step: RunSheetStep;
  fix: StepFixRound | undefined;
  filePath: string | null;
  /** The editor is editable, so a tick writes the block's own node. */
  canToggle: boolean;
  errors: Readonly<Record<string, string>>;
  onToggle: (stepId: string, index: number, done: boolean, title: string) => void;
}): JSX.Element {
  const live = useRunSheetSession(step.owner, filePath);
  const { reached, accepted, blocked, progress } = rollupRunSheetStep(block, step, !!fix);
  const state: StepState = live?.state === 'waiting' ? 'waiting'
    : blocked ? 'blocked'
    : fix ? 'fix'
    : accepted ? 'accepted'
    : reached > 0 || progress !== undefined || live?.state === 'running' ? 'active'
    : 'planned';
  const stage = accepted && reached <= acceptedStageIndex(block) ? t('done')
    : step.stage ?? (progress !== undefined ? t('started') : t('planned'));
  const children = step.steps ?? [];
  const unknown = step.stage && !blocked && !reached && step.stage !== 'planned';
  return (
    <li className={`run-sheet-step run-sheet-step--${state}`} data-step-id={step.id} data-state={state} data-testid="run-sheet-step">
      <details className="run-sheet-step-details">
        <summary className="run-sheet-step-summary">
          <span className={`run-sheet-glyph run-sheet-glyph--${state}`} aria-label={STATE_LABEL[state]}>
            {state === 'accepted' ? <CheckGlyph />
              : state === 'waiting' ? '?'
              : state === 'fix' || state === 'blocked' ? '!'
              : progress !== undefined ? <span className="run-sheet-progress-fill" style={{ height: `${progress}%` }} />
              : null}
          </span>
          <span className="run-sheet-step-title select-text">
            {step.title || t('Untitled step')}
            {state === 'waiting' ? <span className="run-sheet-warning">{t('Needs input')}</span> : null}
            {state === 'blocked' ? <span className="run-sheet-warning">{t('Blocked')}</span> : null}
            {fix ? <span className="run-sheet-warning run-sheet-fix-round">{fixRoundText(fix)}</span> : null}
            {unknown ? <span className="run-sheet-warning">{t('Unknown stage “{{stage}}”', { stage: step.stage ?? '' })}</span> : null}
          </span>
          {state === 'active' ? <span className="run-sheet-active-label">{progress === undefined ? t('In progress') : `${progress}%`}</span> : null}
        </summary>
        <div className="run-sheet-step-meta">
          <span>{t('Step {{step}} · {{stage}}', { step: step.id, stage })}</span>
          {step.owner ? <OwnerChip owner={step.owner} filePath={filePath} role={t('Owner')} /> : null}
          {step.evidence ? <span className="run-sheet-evidence select-text">{step.evidence}</span> : null}
          {step.files?.length ? <span className="run-sheet-files select-text">{step.files.join(', ')}</span> : null}
          {block.stages.length > 1 ? (
            <span>
              {block.acceptedAt
                ? t('Stages · {{stages}} · complete at {{stage}}', { stages: block.stages.join(' → '), stage: block.acceptedAt })
                : t('Stages · {{stages}}', { stages: block.stages.join(' → ') })}
            </span>
          ) : null}
        </div>
      </details>
      {children.length > 0 ? (
        <ul className="run-sheet-children">
          {children.map((child, index) => {
            const error = errors[childKey(step.id, index)];
            return (
              <li key={index} className={`run-sheet-child${child.done ? ' run-sheet-child--done' : ''}`}>
                <label className="run-sheet-child-label">
                  <input
                    type="checkbox"
                    className="run-sheet-child-check"
                    checked={child.done}
                    disabled={!canToggle || !writable[index]}
                    title={writable[index] ? undefined : CANNOT_WRITE_BACK}
                    onChange={(event) => onToggle(step.id, index, event.target.checked, child.title)}
                    data-testid="run-sheet-child-check"
                  />
                  <span className="run-sheet-child-title select-text">{child.title}</span>
                </label>
                {error ? (
                  <span className="run-sheet-action-error" role="alert" data-testid="run-sheet-action-error">
                    {error}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </li>
  );
}

export function StepsBlock({
  source,
  nodeKey,
  filePath,
  fixRounds,
}: {
  source: string;
  nodeKey: NodeKey;
  filePath: string | null;
  fixRounds: ReadonlyMap<string, StepFixRound>;
}): JSX.Element {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const parsed = useMemo(() => parseStepsFence(source), [source]);
  // A refusal shows beside its child until the block's content next changes.
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  useEffect(() => setErrors({}), [source]);
  const writable = useMemo(() => {
    if (!parsed.ok) return [];
    const targets = runSheetEditTargets(source);
    return parsed.value.items.map(step =>
      (step.steps ?? []).map((child, j) => targets.child(step.id, j, !child.done) !== null),
    );
  }, [source, parsed]);

  // Only an editable editor writes, into its own node. The tick names the child
  // by what the person saw: when another writer renamed, moved or removed it in
  // the node before this block re-rendered, nothing is written.
  const onToggle = (stepId: string, index: number, done: boolean, title: string) => {
    if (!editable) return;
    let refusal: string | null = null;
    const written = writeBlockSource(editor, nodeKey, (current) => {
      const live = parseStepsFence(current);
      const matches = live.ok ? live.value.items.filter((item) => item.id === stepId) : [];
      const child = matches.length === 1 ? matches[0].steps?.[index] : undefined;
      if (!child || child.title !== title) {
        refusal = CHILD_CHANGED;
        return null;
      }
      if (child.done === done) return current;
      const next = setStepChildDone(current, stepId, index, done);
      if (next === null) refusal = CANNOT_WRITE_BACK;
      return next;
    });
    const key = childKey(stepId, index);
    setErrors((prev) => {
      if (written) {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: refusal ?? CHILD_CHANGED };
    });
  };

  if (!parsed.ok) {
    return (
      <RunSheetFrame kind="steps" source={source} nodeKey={nodeKey}>
        <RunSheetBroken kind="steps" source={source} error={parsed.error} />
      </RunSheetFrame>
    );
  }

  const block = parsed.value;
  return (
    <RunSheetFrame kind="steps" source={source} nodeKey={nodeKey}>
      {block.items.length === 0 ? (
        <div className="run-sheet-empty">{t('No steps yet.')}</div>
      ) : (
        <ul className="run-sheet-steps">
          {block.items.map((step, i) => (
            <StepRow
              key={step.id}
              writable={writable[i]}
              block={block}
              step={step}
              fix={fixRounds.get(step.id)}
              filePath={filePath}
              canToggle={editable}
              errors={errors}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </RunSheetFrame>
  );
}
