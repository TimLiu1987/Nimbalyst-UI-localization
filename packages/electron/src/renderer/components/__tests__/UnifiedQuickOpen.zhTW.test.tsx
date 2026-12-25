// @vitest-environment jsdom
/** The locale is fixed when modules evaluate, so the Chinese cases need their own file. */
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider, createStore } from 'jotai';
import { afterAll, afterEach, expect, it, vi } from 'vitest';

vi.hoisted(() => { vi.stubGlobal('__NIMBALYST_LOCALE__', 'zh-TW'); });
vi.mock('../../analytics/track', () => ({ track: vi.fn() }));

import { UnifiedQuickOpen } from '../UnifiedQuickOpen';
import { notificationSettingsAtom } from '../../store/atoms/appSettings';

afterAll(() => vi.unstubAllGlobals());
afterEach(cleanup);

function open(initialTab: 'projects' | 'commands', store = createStore()) {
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
    <Provider store={store}>
      <UnifiedQuickOpen
        isOpen
        initialTab={initialTab}
        onClose={vi.fn()}
        workspacePath="/ws"
        onFileSelect={vi.fn()}
        onSessionSelect={vi.fn()}
        onPromptSelect={vi.fn()}
      />
    </Provider>,
  );
  return store;
}
const search = (value: string) =>
  fireEvent.change(screen.getByTestId('unified-quick-open-search'), { target: { value } });

it('finds the project actions by their Chinese titles and by the English keywords', async () => {
  open('projects');
  for (const query of ['資料夾', 'folder']) {
    search(query);
    await screen.findByText('將資料夾加入工作區…');
    screen.getByText('將資料夾開啟為專案…');
  }
  search('加入');
  await screen.findByText('將資料夾加入工作區…');
  expect(screen.queryByText('將資料夾開啟為專案…')).toBeNull();
});

it('finds built-in commands and on/off values in either language', () => {
  const store = createStore();
  store.set(notificationSettingsAtom, { ...store.get(notificationSettingsAtom), completionSoundEnabled: true });
  open('commands', store);
  const selected = () => screen.getByRole('option', { selected: true }).textContent;
  const enter = (init = {}) => fireEvent.keyDown(window, { key: 'Enter', ...init });
  for (const query of ['主題', 'change theme']) {
    search(query);
    expect(selected()).toContain('變更佈景主題');
  }
  search('completion sounds');
  enter({ isComposing: true });
  expect((screen.getByTestId('unified-quick-open-search') as HTMLInputElement).value).toBe('completion sounds');
  enter();
  for (const query of ['關', 'off']) {
    search(query);
    expect(selected()).toContain('關閉');
  }
  enter();
  expect(store.get(notificationSettingsAtom).completionSoundEnabled).toBe(false);
});
