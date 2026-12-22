// @vitest-environment jsdom
/** Restore must write exactly the snapshot that is selected, or nothing. */
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@nimbalyst/runtime/editors/MarkdownEditor', () => ({ MarkdownEditor: () => null }));
vi.mock('@nimbalyst/runtime/editors/MonacoEditor', () => ({
  MonacoEditor: ({ host }: { host: { loadContent: () => Promise<string> } }) => {
    const [text, setText] = React.useState('');
    React.useEffect(() => { void host.loadContent().then(setText); }, []);
    return <div data-testid="version">{text}</div>;
  },
}));
vi.mock('../MonacoDiffViewer', () => ({
  MonacoDiffViewer: (props: { oldContent: string; newContent: string }) => (
    <div data-testid="diff">{`${props.oldContent}>${props.newContent}`}</div>
  ),
}));
vi.mock('../DiffPreviewEditor', () => ({ DiffPreviewEditor: () => null }));
vi.mock('../../../analytics/track', () => ({ track: vi.fn() }));

import { HistoryDialog } from '../HistoryDialog';

const at = (day: number) => `2026-01-0${day}T00:00:00.000Z`;
/** Newest first, as the list shows them: index 0 is day 4. */
const SNAPSHOTS = [4, 3, 2, 1].map((day) => ({
  timestamp: at(day), type: 'manual', size: 1, baseMarkdownHash: `h${day}`,
}));

let load: ReturnType<typeof vi.fn<(filePath: string, timestamp: string) => Promise<string>>>;
const onRestore = vi.fn();

beforeEach(() => {
  onRestore.mockClear();
  load = vi.fn(async (_filePath: string, timestamp: string) => `day ${new Date(timestamp).getUTCDate()}`);
  (window as unknown as { electronAPI: unknown }).electronAPI = {
    history: { listSnapshots: async () => SNAPSHOTS, loadSnapshot: load },
  };
});

afterEach(cleanup);

async function open(mode: 'Diff' | 'Full') {
  render(<HistoryDialog isOpen onClose={vi.fn()} filePath="/ws/a.ts" onRestore={onRestore} />);
  await screen.findByTestId('history-item-0');
  fireEvent.click(screen.getByRole('button', { name: mode }));
}

const select = (index: number, init = {}) => fireEvent.click(screen.getByTestId(`history-item-${index}`), init);
const restoreButton = () => screen.getByRole('button', { name: 'Restore This Version' }) as HTMLButtonElement;
const shown = (testId: string, text: string) =>
  waitFor(() => expect(screen.getByTestId(testId).textContent).toBe(text));
const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

describe('HistoryDialog restore', () => {
  it.each([
    ['Diff', 'diff', 'day 3>day 4'],
    ['Full', 'version', 'day 4'],
  ] as const)('%s: restores the selected snapshot', async (mode, testId, text) => {
    await open(mode);
    select(0);
    await shown(testId, text);
    fireEvent.click(restoreButton());
    expect(onRestore.mock.calls).toEqual([['day 4']]);
  });

  it.each([
    ['Diff', 'diff', 'day 3>day 4'],
    ['Full', 'version', 'day 4'],
  ] as const)('%s: restores nothing after a snapshot fails to load', async (mode, testId, text) => {
    await open(mode);
    select(0);
    await shown(testId, text);

    load.mockRejectedValue(new Error('gone'));
    select(2);
    await settle();
    expect(restoreButton().disabled).toBe(true);
    // Not only the disabled attribute stands between the user and their file.
    restoreButton().disabled = false;
    fireEvent.click(restoreButton());
    expect(onRestore).not.toHaveBeenCalled();
    screen.getByText('Failed to load snapshot');
    expect(screen.queryByTestId(testId)).toBeNull();
  });

  it('cannot restore the previous snapshot while the next one is loading or when it is blank', async () => {
    await open('Full');
    select(0);
    await shown('version', 'day 4');

    let finish!: (content: string) => void;
    load.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    select(1);
    expect(restoreButton().disabled).toBe(true);
    await act(async () => finish(''));
    await shown('version', '');
    expect(restoreButton().disabled).toBe(true);
  });

  it.each(['Diff', 'Full'] as const)('%s: ignores a slow response for an earlier selection', async (mode) => {
    await open(mode);
    let finishSlow!: (content: string) => void;
    load.mockImplementation((_filePath, timestamp) => timestamp === at(4)
      ? new Promise((resolve) => { finishSlow = resolve; })
      : Promise.resolve(`day ${new Date(timestamp).getUTCDate()}`));
    select(0);
    select(2);
    await settle();
    await act(async () => finishSlow('day 4'));
    await settle();
    fireEvent.click(restoreButton());
    expect(onRestore.mock.calls).toEqual([['day 2']]);
  });

  it('offers no restore while two versions are compared', async () => {
    await open('Diff');
    select(0);
    await shown('diff', 'day 3>day 4');
    select(3, { metaKey: true });
    await shown('diff', 'day 1>day 4');
    expect(screen.queryByRole('button', { name: 'Restore This Version' })).toBeNull();
  });
});
