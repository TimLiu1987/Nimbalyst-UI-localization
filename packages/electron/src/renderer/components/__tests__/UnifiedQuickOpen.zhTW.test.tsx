// @vitest-environment jsdom
/** The locale is fixed when modules evaluate, so the Chinese cases need their own file. */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider, createStore } from 'jotai';
import { afterAll, expect, it, vi } from 'vitest';

vi.hoisted(() => { vi.stubGlobal('__NIMBALYST_LOCALE__', 'zh-TW'); });
vi.mock('../../analytics/track', () => ({ track: vi.fn() }));

import { UnifiedQuickOpen } from '../UnifiedQuickOpen';

afterAll(() => vi.unstubAllGlobals());

it('finds the project actions by their Chinese titles and by the English keywords', async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn();
  (window as unknown as { electronAPI: unknown }).electronAPI = {
    invoke: vi.fn(async (channel: string) => (channel === 'get-recent-workspaces' ? [] : undefined)),
    workspaceManager: { getOpenWorkspaces: async () => [] },
    ai: { listUserPrompts: async () => ({ success: true, prompts: [] }) },
    getRecentWorkspaceFiles: async () => [],
    buildQuickOpenCache: async () => undefined,
    semanticSearch: { isAvailable: async () => false },
  };
  render(
    <Provider store={createStore()}>
      <UnifiedQuickOpen
        isOpen
        initialTab="projects"
        onClose={vi.fn()}
        workspacePath="/ws"
        onFileSelect={vi.fn()}
        onSessionSelect={vi.fn()}
        onPromptSelect={vi.fn()}
      />
    </Provider>,
  );
  const search = (value: string) =>
    fireEvent.change(screen.getByTestId('unified-quick-open-search'), { target: { value } });

  for (const query of ['資料夾', 'folder']) {
    search(query);
    await screen.findByText('將資料夾加入工作區…');
    screen.getByText('將資料夾開啟為專案…');
  }
  search('加入');
  await screen.findByText('將資料夾加入工作區…');
  expect(screen.queryByText('將資料夾開啟為專案…')).toBeNull();
});
