// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LanguagePanel } from '../LanguagePanel';

const showError = vi.hoisted(() => vi.fn());
vi.mock('../../../../services/ErrorNotificationService', () => ({ errorNotificationService: { showError } }));

const invoke = vi.fn();

beforeEach(() => {
  invoke.mockReset();
  showError.mockReset();
  Object.defineProperty(window, 'electronAPI', { configurable: true, value: { invoke } });
});
afterEach(cleanup);

// This window's own locale is 'en' throughout: no preload global is set.

it('still offers the reload when main switched but this window did not reload', async () => {
  invoke.mockResolvedValue({ active: 'zh-TW', selected: 'zh-TW' });
  render(<LanguagePanel />);
  await screen.findByTestId('language-apply');
});

it('offers the reload when the choice returns to this window\'s language after main switched', async () => {
  invoke.mockResolvedValue({ active: 'zh-TW', selected: 'en' });
  render(<LanguagePanel />);
  await screen.findByTestId('language-apply');
});

it('reports a failed status read', async () => {
  invoke.mockRejectedValue(new Error('no status'));
  render(<LanguagePanel />);
  await waitFor(() => expect(showError).toHaveBeenCalledWith('Could not change the language', 'no status'));
});

it('reports a failed apply', async () => {
  invoke.mockImplementation(async (channel: string) => {
    if (channel === 'ui-language:apply') throw new Error('no reload');
    return { active: 'en', selected: 'zh-TW' };
  });
  render(<LanguagePanel />);
  fireEvent.click(await screen.findByTestId('language-apply'));
  await waitFor(() => expect(showError).toHaveBeenCalledWith('Could not change the language', 'no reload'));
});
