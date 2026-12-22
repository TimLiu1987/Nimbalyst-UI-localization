/**
 * The UI language. Main owns the active locale: every renderer reads it
 * synchronously in preload, so all windows and native dialogs agree even while
 * a newly chosen language is waiting to be applied.
 */
import { app, type BrowserWindow } from 'electron';
import { getLocale, resolveLocale, setLocale, type Locale } from '@nimbalyst/runtime/i18n';
import { safeHandle, safeOn } from '../utils/ipcRegistry';
import { windows } from '../window/windowState';
import { getSettingsService } from './SettingsService';
import { notifyUiLanguageApplied } from './uiLanguageEvents';

export interface UiLanguageStatus {
  active: Locale;
  /** What the saved setting resolves to; differs from `active` until applied. */
  selected: Locale;
}

export interface ApplyUiLanguageResult {
  /** Windows that kept unsaved changes and did not reload. */
  blockedWindows: number;
}

function selectedLocale(): Locale {
  return resolveLocale(getSettingsService().get('app.language'), app.getPreferredSystemLanguages());
}

/** Reload a window; resolves false when its unsaved changes stopped the reload. */
function reloadWindow(window: BrowserWindow): Promise<boolean> {
  const { webContents } = window;
  return new Promise((resolve) => {
    const settle = (reloaded: boolean) => {
      webContents.off('will-prevent-unload', onPrevented);
      webContents.off('did-start-navigation', onNavigation);
      webContents.off('destroyed', onDestroyed);
      resolve(reloaded);
    };
    const onPrevented = () => settle(false);
    const onNavigation = (details: Electron.Event<Electron.WebContentsDidStartNavigationEventParams>) => {
      if (details.isMainFrame) settle(true);
    };
    const onDestroyed = () => settle(true);
    webContents.on('will-prevent-unload', onPrevented);
    webContents.on('did-start-navigation', onNavigation);
    webContents.on('destroyed', onDestroyed);
    webContents.reload();
  });
}

/**
 * Switch to the saved language, rebuild the native menus and reload the project windows. The requesting
 * window goes last and stays up if another window was blocked, so it can say so.
 */
async function applyUiLanguage(requester: Electron.WebContents): Promise<ApplyUiLanguageResult> {
  setLocale(selectedLocale());
  notifyUiLanguageApplied();
  const open = [...windows.values()].filter((window) => !window.isDestroyed());
  const others = open.filter((window) => window.webContents !== requester);
  const reloaded = await Promise.all(others.map(reloadWindow));
  const blockedWindows = reloaded.filter((ok) => !ok).length;
  if (blockedWindows > 0) return { blockedWindows };

  const own = open.find((window) => window.webContents === requester);
  return { blockedWindows: own && !(await reloadWindow(own)) ? 1 : 0 };
}

/** Call before the first window opens. */
export function initUiLanguage(): void {
  setLocale(selectedLocale());
  safeOn('ui-language:get-active-sync', (event) => {
    event.returnValue = getLocale();
  });
  safeHandle('ui-language:get-status', (): UiLanguageStatus => ({
    active: getLocale(),
    selected: selectedLocale(),
  }));
  safeHandle('ui-language:apply', (event) => applyUiLanguage(event.sender));
}
