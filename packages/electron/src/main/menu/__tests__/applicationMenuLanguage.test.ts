// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '@nimbalyst/runtime/i18n';

const h = vi.hoisted(() => ({
  template: null as any[] | null,
  windows: [] as any[],
  aboutWindow: null as unknown,
  recent: [] as Array<{ name: string; path: string }>,
}));

vi.mock('electron', () => ({
  Menu: { buildFromTemplate: (template: any[]) => template, setApplicationMenu: (template: any[]) => { h.template = template; } },
  BrowserWindow: { getAllWindows: () => h.windows, getFocusedWindow: () => null },
  app: { getName: () => 'Nimbalyst', on: vi.fn() },
  dialog: {}, nativeTheme: {},
}));
vi.mock('../../utils/systemShell', () => ({}));
vi.mock('../../window/WindowManager', () => ({ windowStates: new Map([[2, { mode: 'empty' }]]), getWindowId: (window: any) => window.id }));
vi.mock('../../window/windowState', () => ({ resolveActiveWorkspacePath: () => null, onWorkspaceBoundToWindow: vi.fn() }));
vi.mock('../../shellCommand/shellCommandActions', () => ({}));
vi.mock('../../window/AboutWindow', () => ({ getAboutWindow: () => h.aboutWindow }));
vi.mock('../../window/EmptyWindow', () => ({}));
vi.mock('../../window/TeamManagementWindow', () => ({ isTeamManagementWindowFocused: () => true, registerTeamManagementFocusChange: vi.fn() }));
vi.mock('../../window/AIUsageReportWindow', () => ({}));
vi.mock('../../window/YearInReviewWindow', () => ({}));
vi.mock('../../window/DatabaseBrowserWindow', () => ({}));
vi.mock('../../window/DeveloperDashboardWindow', () => ({}));
vi.mock('../../window/SplashScreen', () => ({}));
vi.mock('../../window/startPageHandlers', () => ({}));
vi.mock('../../file/DiffErgonomicsFixture', () => ({}));
vi.mock('../../file/FileOperations', () => ({}));
vi.mock('../../file/FileWatcherDebug', () => ({}));
vi.mock('../../theme/ThemeManager', () => ({}));
vi.mock('../../database/PGLiteDatabaseWorker', () => ({}));
vi.mock('../../services/autoUpdater', () => ({}));
vi.mock('../../services/BrowserSessionService', () => ({}));
vi.mock('../../services/ExtensionProjectScaffolder', () => ({}));
vi.mock('../../services/SettingsService', () => ({ getSettingsService: () => ({ get: () => [], subscribe: vi.fn() }) }));
vi.mock('../../services/analytics/AnalyticsService', () => ({}));
vi.mock('../../services/analytics/FeatureTrackingService', () => ({}));
vi.mock('../../ipc/WalkthroughHandlers', () => ({ getRegisteredWalkthroughs: () => [], getRegisteredTips: () => [] }));
vi.mock('../../utils/store', () => ({ getTheme: () => 'dark', getRecentItems: () => h.recent, isExtensionDevToolsEnabled: () => true }));
vi.mock('../../utils/logger', () => ({ logger: { menu: { error: (...args: unknown[]) => { throw args.at(-1); } } } }));
vi.mock('../../utils/windowFocus', () => ({ getFocusedWindow: () => null }));
vi.mock('../../utils/dialogPaths', () => ({}));
vi.mock('../../utils/workspaceDetection', () => ({}));
vi.mock('../../utils/FileTree', () => ({}));
vi.mock('../menuBarBridge', () => ({ notifyWindowMenuChanged: vi.fn() }));

import { createApplicationMenu } from '../ApplicationMenu';
import { serializeMenuBar, type MenuLike } from '../menuBarSerialization';
import { buildMenuEntries, runMenuCommand } from '../../../renderer/components/UnifiedQuickOpen/commands/menuCommands';
import { notifyUiLanguageApplied } from '../../services/uiLanguageEvents';

const labels = (items: any[] | null): string[] =>
  (items ?? []).flatMap((item) => [item.label, ...labels(Array.isArray(item.submenu) ? item.submenu : null)]).filter(Boolean);
/** Electron turns each `submenu` array into a Menu and keeps every other property of an item. */
const asMenu = (items: any[]): MenuLike => ({
  items: items.map((item) => (Array.isArray(item.submenu) ? { ...item, submenu: asMenu(item.submenu) } : item)),
});
const menu = (label: string) => h.template?.find((item) => item.label === label);

describe('application menu language', () => {
  beforeEach(() => {
    setLocale('en');
    h.windows = [];
    h.aboutWindow = null;
    h.recent = [];
  });

  it.each(['darwin', 'win32'])('is rebuilt in the applied language on %s, and Developer stays in English', async (platform) => {
    const original = process.platform;
    Object.defineProperty(process, 'platform', { value: platform, configurable: true });
    try {
      await createApplicationMenu();
      const englishDeveloper = labels([menu('Developer')]);
      expect(menu('File')).toBeDefined();

      setLocale('zh-TW');
      notifyUiLanguageApplied();
      await vi.waitFor(() => expect(menu('檔案')).toBeDefined());

      expect(labels([menu('Developer')])).toEqual(englishDeveloper);
      // macOS finds the Help menu, for its search field, by role in any language.
      if (platform === 'darwin') expect(menu('說明')).toMatchObject({ role: 'help', submenu: expect.any(Array) });
      // Everything a user can see outside Developer is translated, except names.
      const visible = (items: any[]): any[] => items.filter((item) => item.visible !== false).map((item) => (
        Array.isArray(item.submenu) ? { ...item, submenu: visible(item.submenu) } : item));
      const english = labels(visible(h.template!.filter((item) => item.label !== 'Developer')))
        .filter((label) => !/[\u4e00-\u9fff]/.test(label));
      expect([...new Set(english)].sort()).toEqual(
        [...(platform === 'darwin' ? ['Nimbalyst'] : []), 'Instagram', 'LinkedIn', 'TikTok', 'X (Twitter)', 'YouTube'].sort());
    } finally {
      Object.defineProperty(process, 'platform', { value: original, configurable: true });
    }
  });

  it('keeps the About window out of Open Documents whatever its title is', async () => {
    setLocale('zh-TW');
    const about = { id: 1, isDestroyed: () => false, isFocused: () => false, getTitle: () => '關於 Nimbalyst' };
    h.windows = [about];
    h.aboutWindow = about;
    await createApplicationMenu();
    expect(labels([menu('視窗')])).not.toContain('開啟的文件');
    expect(labels([menu('視窗')])).not.toContain('未命名');
  });

  describe.each(['darwin', 'win32'] as const)('gives the command palette the same commands in Chinese on %s', (platform) => {
    const original = process.platform;
    beforeEach(() => { Object.defineProperty(process, 'platform', { value: platform, configurable: true }); });
    afterEach(() => {
      Object.defineProperty(process, 'platform', { value: original, configurable: true });
      vi.unstubAllGlobals();
    });

    const build = async (locale: 'en' | 'zh-TW') => {
      setLocale(locale);
      await createApplicationMenu();
      const menuBar = serializeMenuBar(asMenu(h.template!), platform, 1);
      return { menuBar, entries: buildMenuEntries(menuBar, platform === 'darwin', true) };
    };

    it('with the same ids, search words and exclusions, under translated titles', async () => {
      h.recent = [{ name: 'alpha', path: '/alpha' }];
      h.windows = [
        { id: 1, isDestroyed: () => false, isFocused: () => false },
        { id: 3, isDestroyed: () => false, isFocused: () => false },
      ];
      const { entries: english } = await build('en');
      const { entries: chinese } = await build('zh-TW');

      expect(chinese.map(({ id }) => id)).toEqual(english.map(({ id }) => id));
      const ids = chinese.map(({ id }) => id);
      expect(ids).toContain('menu:View > Theme > System');
      expect(ids).toContain('menu:Window > Untitled#2');
      expect(ids).toContain('menu:File > Recent Projects > Clear Recent Projects');
      for (const left of ['View > Command Palette...', 'View > Theme > Light', 'File > Recent Projects > alpha', 'Developer > Developer Dashboard']) {
        expect(ids).not.toContain(`menu:${left}`);
      }
      expect(ids.filter((id) => id.endsWith('Services'))).toEqual([]);

      chinese.forEach((entry, index) => {
        expect(entry.aliases ?? []).toEqual(expect.arrayContaining([...(english[index].aliases ?? [])]));
        if (entry.title !== english[index].title) expect(entry.aliases).toContain(english[index].title);
        expect(entry.disabledReason === undefined).toBe(english[index].disabledReason === undefined);
      });
      const theme = chinese.find(({ id }) => id === 'menu:View > Theme > System')!;
      expect(theme).toMatchObject({ title: '佈景主題：跟隨系統', subtitle: '檢視 > 佈景主題' });
      expect(chinese.find(({ title }) => title === '設定…')?.aliases).toContain('preferences');
      expect(chinese.find(({ title }) => title === '複製')?.disabledReason).toBeTruthy();
    });

    it('and runs a command that was remembered in English', async () => {
      const { menuBar } = await build('zh-TW');
      const invokeWindowMenuItem = vi.fn().mockResolvedValue({ invoked: true });
      vi.stubGlobal('window', { electronAPI: { getWindowMenuBar: vi.fn().mockResolvedValue(menuBar), invokeWindowMenuItem } });
      await runMenuCommand('menu:Edit > Find...', '尋找…');
      const [path] = invokeWindowMenuItem.mock.calls[0];
      const [parent, child] = path.split('.').map(Number);
      expect(h.template![parent].submenu[child].label).toBe('尋找…');
    });
  });
});
