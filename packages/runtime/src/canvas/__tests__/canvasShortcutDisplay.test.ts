// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { canvasShortcutDisplay } from '../canvasShortcutDisplay';

describe('canvasShortcutDisplay', () => {
  it.each([
    ['Mod+D', '⌘D', 'Ctrl+D'],
    ['Cmd+C', '⌘C', 'Ctrl+C'],
    ['Mod+Shift+L', '⌘⇧L', 'Ctrl+Shift+L'],
    ['Mod+0', '⌘0', 'Ctrl+0'],
    ['Shift+1', '⇧1', 'Shift+1'],
    ['ArrowLeft', '←', '←'],
    ['Shift+ArrowDown', '⇧↓', 'Shift+↓'],
    ['+', '+', '+'],
    ['-', '-', '-'],
    ['[', '[', '['],
    ['Backspace', 'Backspace', 'Backspace'],
  ])('shows %s as %s on macOS and %s elsewhere', (shortcut, mac, other) => {
    expect(canvasShortcutDisplay(shortcut, true)).toBe(mac);
    expect(canvasShortcutDisplay(shortcut, false)).toBe(other);
  });
});
