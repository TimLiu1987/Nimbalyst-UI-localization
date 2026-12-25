const MAC_KEYS: Record<string, string> = { Mod: '⌘', Cmd: '⌘', Ctrl: '⌃', Alt: '⌥', Option: '⌥', Shift: '⇧' };
const OTHER_KEYS: Record<string, string> = { Mod: 'Ctrl', Cmd: 'Ctrl', Option: 'Alt' };
const ARROWS: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };

/**
 * A shortcut as the user reads it: `Mod+Shift+L` is `⌘⇧L` on macOS and
 * `Ctrl+Shift+L` elsewhere, as in the desktop Keyboard Shortcuts window.
 * For display only; the registry and the keymap keep their own notation.
 */
export function canvasShortcutDisplay(
  shortcut: string,
  isMac: boolean = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
): string {
  // The plus key itself, not a separator.
  if (shortcut === '+') return shortcut;
  const names = isMac ? MAC_KEYS : OTHER_KEYS;
  return shortcut
    .split('+')
    .map((key) => ARROWS[key] ?? names[key] ?? key)
    .join(isMac ? '' : '+');
}
