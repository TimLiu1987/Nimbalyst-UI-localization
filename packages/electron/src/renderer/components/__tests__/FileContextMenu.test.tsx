// @vitest-environment jsdom

import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

vi.mock('../CommonFileActions', () => ({ CommonFileActions: () => null }));
vi.mock('../../store', async () => {
  const { atom } = await import('jotai');
  return { historyDialogFileAtom: atom(null) };
});
vi.mock('../../dialogs/requestConfirmation', () => ({ requestConfirmation: vi.fn() }));

import { FileContextMenu } from '../FileContextMenu';

afterEach(cleanup);

it('does not rename while Enter is confirming an IME candidate', () => {
  const onRename = vi.fn();
  render(
    <FileContextMenu
      x={0}
      y={0}
      filePath="/w/a.md"
      fileName="a.md"
      fileType="file"
      onClose={vi.fn()}
      onRename={onRename}
      onDelete={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByText('Rename'));
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: '筆記.md' } });
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  expect(onRename).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onRename).toHaveBeenCalledWith('/w/a.md', '筆記.md');
});
