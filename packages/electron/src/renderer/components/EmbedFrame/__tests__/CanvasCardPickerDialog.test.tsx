import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('../../../store/atoms/fileMention', async () => {
  const { atom } = await import('jotai');
  const options = atom([{ id: 'a.md', label: 'a.md', data: { path: 'a.md' } }]);
  const loading = atom(false);
  return { fileMentionOptionsAtom: () => options, documentsLoadingAtom: () => loading, searchFileMentionAtom: atom(null, () => {}) };
});
vi.mock('../../../store/atoms/collabDocuments', async () => {
  const { atom } = await import('jotai');
  return { activeTeamOrgIdAtom: atom(null), sharedDocumentsAtom: atom([]) };
});

import { CanvasCardPickerDialog } from '../CanvasCardPickerDialog';

it('leaves Enter and Escape to the input method while it is composing', () => {
  const onPick = vi.fn();
  const onClose = vi.fn();
  render(<CanvasCardPickerDialog isOpen onClose={onClose} data={{ workspacePath: '/w', onPick }} />);
  const input = screen.getByRole('textbox');
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
  expect(onPick).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onPick).toHaveBeenCalledTimes(1);
});
