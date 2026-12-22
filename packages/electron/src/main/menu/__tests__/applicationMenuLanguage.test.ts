// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '@nimbalyst/runtime/i18n';

const h = vi.hoisted(() => ({
  template: null as any[] | null,
  windows: [] as any[],
  aboutWindow: null as unknown,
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
vi.mock('../../utils/store', () => ({ getTheme: () => 'dark', getRecentItems: () => [], isExtensionDevToolsEnabled: () => true }));
vi.mock('../../utils/logger', () => ({ logger: { menu: { error: (...args: unknown[]) => { throw args.at(-1); } } } }));
vi.mock('../../utils/windowFocus', () => ({ getFocusedWindow: () => null }));
vi.mock('../../utils/dialogPaths', () => ({}));
vi.mock('../../utils/workspaceDetection', () => ({}));
vi.mock('../../utils/FileTree', () => ({}));
vi.mock('../menuBarBridge', () => ({ notifyWindowMenuChanged: vi.fn() }));

import { createApplicationMenu } from '../ApplicationMenu';
import { notifyUiLanguageApplied } from '../../services/uiLanguageEvents';

const labels = (items: any[] | null): string[] =>
  (items ?? []).flatMap((item) => [item.label, ...labels(Array.isArray(item.submenu) ? item.submenu : null)]).filter(Boolean);
const menu = (label: string) => h.template?.find((item) => item.label === label);

describe('application menu language', () => {
  beforeEach(() => {
    setLocale('en');
    h.windows = [];
    h.aboutWindow = null;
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
});
