// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { developerFeatureSettingsAtom } from '../../../store/atoms/appSettings';
import { KeyboardShortcutsDialog } from '../KeyboardShortcutsDialog';

// Before the imports above: labels are translated as modules load.
vi.hoisted(() => {
  (globalThis as Record<string, unknown>).__NIMBALYST_LOCALE__ = 'zh-TW';
});

afterEach(cleanup);

describe('KeyboardShortcutsDialog in Traditional Chinese', () => {
  it('keeps the GitHub row in the View group in developer mode', () => {
    const store = createStore();
    store.set(developerFeatureSettingsAtom, { ...store.get(developerFeatureSettingsAtom), developerMode: true });
    render(<Provider store={store}><KeyboardShortcutsDialog isOpen onClose={() => {}} /></Provider>);

    const group = screen.getByText('GitHub').closest('.keyboard-shortcuts-group');
    expect(group?.querySelector('h3')?.textContent).toBe('檢視');
    // Built from the registry label when shown, as one sentence.
    screen.getByRole('switch', { name: '「GitHub」快速鍵已開啟' });
  });
});
