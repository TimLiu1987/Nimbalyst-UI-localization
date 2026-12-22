// @vitest-environment node
import { EventEmitter } from 'node:events';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getLocale, setLocale } from '@nimbalyst/runtime/i18n';

const h = vi.hoisted(() => ({
  setting: 'en',
  handlers: new Map<string, (...args: any[]) => any>(),
  windows: new Map<number, any>(),
}));
vi.mock('electron', () => ({ app: { getPreferredSystemLanguages: () => ['zh-Hant-TW'] } }));
vi.mock('../../utils/ipcRegistry', () => ({
  safeHandle: (channel: string, fn: any) => h.handlers.set(channel, fn),
  safeOn: (channel: string, fn: any) => h.handlers.set(channel, fn),
}));
vi.mock('../../window/windowState', () => ({ windows: h.windows }));
vi.mock('../SettingsService', () => ({ getSettingsService: () => ({ get: () => h.setting }) }));

import { initUiLanguage } from '../UiLanguageService';
import { onUiLanguageApplied } from '../uiLanguageEvents';

function openWindow(id: number, { dirty = false } = {}) {
  const webContents = Object.assign(new EventEmitter(), {
    reload: vi.fn(() => {
      if (dirty) webContents.emit('will-prevent-unload');
      else webContents.emit('did-start-navigation', { isMainFrame: true });
    }),
  });
  h.windows.set(id, { isDestroyed: () => false, webContents });
  return webContents;
}

const activeSync = () => {
  const event: { returnValue?: unknown } = {};
  h.handlers.get('ui-language:get-active-sync')!(event);
  return event.returnValue;
};
const apply = (sender: unknown) => h.handlers.get('ui-language:apply')!({ sender });

describe('UiLanguageService', () => {
  beforeEach(() => {
    h.windows.clear();
    h.setting = 'en';
    setLocale('en');
    initUiLanguage();
  });

  it('keeps every window on the old language until the new one is applied', async () => {
    const own = openWindow(1);
    const other = openWindow(2);
    h.setting = 'system';
    expect(activeSync()).toBe('en');
    expect(h.handlers.get('ui-language:get-status')!()).toEqual({ active: 'en', selected: 'zh-TW' });

    expect(await apply(own)).toEqual({ blockedWindows: 0 });
    expect(activeSync()).toBe('zh-TW');
    expect(other.reload).toHaveBeenCalledBefore(own.reload);
  });

  it('reports a window whose unsaved changes stopped the reload', async () => {
    const own = openWindow(1);
    openWindow(2, { dirty: true });
    h.setting = 'zh-TW';
    expect(await apply(own)).toEqual({ blockedWindows: 1 });
    expect(own.reload).not.toHaveBeenCalled();
    expect(getLocale()).toBe('zh-TW');
  });

  it('rebuilds the menus in the new language, also when a window did not reload', async () => {
    const own = openWindow(1);
    openWindow(2, { dirty: true });
    const rebuiltIn: string[] = [];
    const off = onUiLanguageApplied(() => rebuiltIn.push(getLocale()));
    h.setting = 'zh-TW';
    await apply(own);
    off();
    expect(rebuiltIn).toEqual(['zh-TW']);
  });
});
