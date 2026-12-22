// @vitest-environment node
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ installs: {} as Record<string, unknown>, extensionsDir: '', fetch: vi.fn() }));
vi.mock('electron', () => ({ net: { fetch: env.fetch }, BrowserWindow: { getAllWindows: () => [] } }));
vi.mock('../../utils/logger', () => ({ logger: { main: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() } } }));
vi.mock('../../utils/ipcRegistry', () => ({ safeHandle: vi.fn() }));
vi.mock('../../utils/privateSettingsStore', () => ({ default: class {} }));
vi.mock('../../utils/store', () => ({
  getMarketplaceInstalls: () => env.installs,
  getMarketplaceInstall: (id: string) => env.installs[id],
  addMarketplaceInstall: vi.fn(),
  removeMarketplaceInstall: vi.fn(),
  updateMarketplaceInstall: vi.fn(),
}));
vi.mock('../ExtensionHandlers', () => ({
  getUserExtensionsDirectory: async () => env.extensionsDir,
  initializeExtensionFileTypes: vi.fn(),
}));
vi.mock('../../extensions/AgentProviderRegistry', () => ({ getAgentProviderRegistry: vi.fn() }));

import { isManifestOnlyExtension } from '../ExtensionMarketplaceHandlers';

describe('runExtensionAutoUpdate', () => {
  const LEGACY_ID = 'com.developer.nimbalyst-mindmap';

  beforeEach(() => {
    vi.resetModules(); // The registry is cached per module instance.
    env.installs = {};
    env.extensionsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nim-ext-update-'));
    env.fetch.mockReset().mockResolvedValue({ ok: true, json: async () => ({ extensions: [], categories: [] }) });
  });
  afterEach(() => fs.rmSync(env.extensionsDir, { recursive: true, force: true }));

  async function run() {
    const { runExtensionAutoUpdate } = await import('../ExtensionMarketplaceHandlers');
    await runExtensionAutoUpdate();
  }

  it('makes no request when nothing came from the marketplace', async () => {
    await run();
    expect(env.fetch).not.toHaveBeenCalled();
  });

  it('checks the registry when a marketplace extension is installed', async () => {
    env.installs = { 'com.example.one': { version: '1.0.0' } };
    await run();
    expect(env.fetch).toHaveBeenCalledOnce();
  });

  it('checks the registry when a renamed extension is on disk without a record', async () => {
    fs.mkdirSync(path.join(env.extensionsDir, LEGACY_ID));
    await run();
    expect(env.fetch).toHaveBeenCalledOnce();
  });
});

describe('isManifestOnlyExtension', () => {
  it('returns true for a themes-only manifest with no main field', () => {
    const manifest = {
      id: 'com.example.mytheme',
      name: 'My Theme',
      version: '1.0.0',
      contributions: {
        themes: [{ id: 'my-theme', name: 'My Theme', isDark: true, colors: {} }],
      },
    };
    expect(isManifestOnlyExtension(manifest)).toBe(true);
  });

  it('returns true for a claudePlugin-only manifest with no main field', () => {
    const manifest = {
      id: 'com.example.myplugin',
      version: '1.0.0',
      contributions: {
        claudePlugin: { systemPrompt: 'You are helpful.' },
      },
    };
    expect(isManifestOnlyExtension(manifest)).toBe(true);
  });

  it('returns false when manifest has a main field even if only themes are declared', () => {
    const manifest = {
      id: 'com.example.mytheme',
      version: '1.0.0',
      main: 'dist/index.js',
      contributions: {
        themes: [{ id: 'my-theme', name: 'My Theme', isDark: true, colors: {} }],
      },
    };
    expect(isManifestOnlyExtension(manifest)).toBe(false);
  });

  it('returns false when contributions includes aiTools alongside themes', () => {
    const manifest = {
      id: 'com.example.mixed',
      version: '1.0.0',
      contributions: {
        themes: [{ id: 'my-theme', name: 'My Theme', isDark: true, colors: {} }],
        aiTools: [{ name: 'myTool' }],
      },
    };
    expect(isManifestOnlyExtension(manifest)).toBe(false);
  });

  it('returns false when contributions includes customEditors', () => {
    const manifest = {
      id: 'com.example.editor',
      version: '1.0.0',
      main: 'dist/index.js',
      contributions: {
        customEditors: [{ viewType: 'myEditor', displayName: 'My Editor', selector: [{ filenamePattern: '*.foo' }] }],
      },
    };
    expect(isManifestOnlyExtension(manifest)).toBe(false);
  });

  it('returns false when contributions is absent', () => {
    const manifest = { id: 'com.example.empty', version: '1.0.0' };
    expect(isManifestOnlyExtension(manifest)).toBe(false);
  });

  it('returns false when both themes and claudePlugin are declared', () => {
    // Neither onlyThemes nor onlyClaudePlugin is satisfied when both are present
    const manifest = {
      id: 'com.example.combo',
      version: '1.0.0',
      contributions: {
        themes: [{ id: 'my-theme', name: 'My Theme', isDark: true, colors: {} }],
        claudePlugin: { systemPrompt: 'helper' },
      },
    };
    expect(isManifestOnlyExtension(manifest)).toBe(false);
  });

  it('matches the shape of the canonical example-theme manifest', () => {
    // Mirrors packages/extensions/example-theme/manifest.json
    const manifest = {
      id: 'com.nimbalyst.example-theme',
      name: 'Example Theme',
      version: '1.0.0',
      apiVersion: '1.0',
      contributions: {
        themes: [
          {
            id: 'midnight-orchid',
            name: 'Midnight Orchid',
            isDark: true,
            colors: { bg: '#1a0f24' },
          },
        ],
      },
    };
    expect(isManifestOnlyExtension(manifest)).toBe(true);
  });
});
