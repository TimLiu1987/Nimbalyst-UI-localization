// @vitest-environment node
/** The locale is fixed when modules evaluate, so the Chinese cases need their own file. */
import { afterAll, expect, it, vi } from 'vitest';

vi.hoisted(() => { vi.stubGlobal('__NIMBALYST_LOCALE__', 'zh-TW'); });

import { groupPaletteEntries } from '../rankPaletteEntries';
import { buildSettingControlEntries, buildSettingsRouteEntries } from '../settingsEntries';

afterAll(() => vi.unstubAllGlobals());

const shared = {
  context: { developerMode: false, showDirectChatProviders: false, teamsConfigured: false },
  workspacePath: '/work/app',
  projectName: 'app',
  openSettings: vi.fn(),
};

it('keeps the names of settings and pages as Settings shows them, in Chinese sentences', () => {
  const entries = [
    ...buildSettingControlEntries({
      ...shared, edits: {}, switches: { 'notifications.completion-sounds': false }, applyEdit: vi.fn(),
    }),
    ...buildSettingsRouteEntries({ ...shared, extensionRoutes: [], extensionProviders: [] }),
  ];
  const entry = (id: string) => entries.find((candidate) => candidate.id === id);
  expect(entry('setting:notifications.sound-type')).toMatchObject({
    subtitle: '應用程式 › Notifications · 需要先開啟「Completion Sounds」',
    primaryLabel: '前往「Completion Sounds」',
  });
  expect(entry('setting:voice-mode.pause')?.subtitle).toContain('以及以語音偵測作為輸入模式');
  expect(entry('settings:project:project-mcp-servers')).toMatchObject({
    title: 'MCP Servers', subtitle: '「app」的專案設定', badge: '專案',
  });
  expect(entry('settings:application:notifications')?.subtitle).toBe('應用程式設定');
  expect(groupPaletteEntries(entries, 'sound').groups.map(({ key, label }) => [key, label])).toEqual([['settings', '設定']]);
});
