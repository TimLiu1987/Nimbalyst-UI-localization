/**
 * The application shortcut registry: one id per entry of `KeyboardShortcuts`,
 * its label, and whether the user can turn it off. Read by the application
 * menu (accelerators), the renderer's global key handlers (`matchesShortcut`)
 * and the Keyboard Shortcuts dialog.
 *
 * Turning a shortcut off is per id, never per chord: several ids share a chord
 * on purpose (Cmd+N for New File and New Session, Cmd+K for Agent Mode and the
 * org window's New Message). A turned-off id never runs its action from a key
 * press by any route, and the key reaches the focused element untouched.
 *
 * Out of the registry on purpose: editor-internal shortcuts (Lexical's
 * ShortcutsPlugin), extension manifest keybindings, keys that only act inside
 * an open dialog or menu, tracker-local keys and the terminal's own keys.
 */

import { t } from '@nimbalyst/runtime/i18n';
import { KeyboardShortcuts } from './KeyboardShortcuts';

type Table = typeof KeyboardShortcuts;

export type ShortcutId = {
  [G in keyof Table]: `${G & string}.${keyof Table[G] & string}`
}[keyof Table];

export interface ShortcutInfo {
  /** A function: the main process loads this module before its language is known. */
  label: () => string;
  /** False for the system editing items and for entries with no route; they get no on/off control. */
  configurable?: false;
  /**
   * Not configurable on macOS: a system item whose application-menu
   * accelerator ignores the setting there (Command+Q).
   */
  systemOnMac?: true;
  /** A hidden alternate chord of another entry; it follows that entry's on/off state. */
  aliasOf?: ShortcutId;
  /**
   * Renderer matching kept as loose as the handler it replaced, so no key press
   * that worked before stops working. The chord shown and the menu accelerator
   * are unaffected.
   */
  match?: {
    /** `Cmd` accepts Meta or Ctrl on every platform (tab bar shortcuts). */
    eitherModifier?: true;
    /** Modifiers the old handler never checked, accepted when held. */
    ignore?: ReadonlyArray<'Alt' | 'Shift'>;
    /** Like `ignore`, on macOS only (Option was never checked there). */
    ignoreOnMac?: ReadonlyArray<'Alt'>;
    /** A letter also matches its physical key (`code`), on any layout. */
    physicalKey?: true;
  };
}

const IGNORE_ALT = { ignore: ['Alt'] } as const;
// The old `key === 'e'` checks never looked at Option on macOS. Elsewhere
// Ctrl+Alt is AltGr and stays refused, so AltGr characters can be typed.
const IGNORE_OPTION_ON_MAC = { ignoreOnMac: ['Alt'] } as const;

export const SHORTCUT_INFO: Record<ShortcutId, ShortcutInfo> = {
  'file.newFile': { label: () => t('New File') },
  'file.newSession': { label: () => t('New Session') },
  'file.sessionLaunchPopup': { label: () => t('Launch Session Popup') },
  'file.trackerQuickCreate': { label: () => t('New Tracker Item') },
  'file.newBrowserTab': { label: () => t('New Browser Tab') },
  'file.open': { label: () => t('Open File'), match: IGNORE_ALT },
  'file.save': { label: () => t('Save') },
  'file.closeTab': { label: () => t('Close Tab') },
  'file.reopenClosedTab': { label: () => t('Reopen Closed Tab') },
  'file.closeProject': { label: () => t('Close Project') },
  'file.quit': { label: () => t('Quit'), systemOnMac: true },

  'edit.undo': { label: () => t('Undo'), configurable: false },
  'edit.redo': { label: () => t('Redo'), configurable: false },
  'edit.cut': { label: () => t('Cut'), configurable: false },
  'edit.copy': { label: () => t('Copy'), configurable: false },
  'edit.copyMarkdown': { label: () => t('Copy as Markdown') },
  'edit.paste': { label: () => t('Paste'), configurable: false },
  'edit.pasteAsText': { label: () => t('Paste as Text') },
  'edit.selectAll': { label: () => t('Select All'), configurable: false },
  'edit.find': { label: () => t('Find') },
  'edit.findNext': { label: () => t('Find Next') },
  'edit.findPrevious': { label: () => t('Find Previous') },
  // No route: shares Cmd+F with Find and is bound nowhere; shown only as data.
  'edit.findAndReplace': { label: () => t('Find and Replace'), configurable: false },
  'edit.viewHistory': { label: () => t('View Local History'), match: IGNORE_OPTION_ON_MAC },
  'edit.viewFolderHistory': { label: () => t('View Folder History') },
  'edit.approve': { label: () => t('Approve Current Action') },
  'edit.reject': { label: () => t('Reject Current Action') },

  'view.filesMode': { label: () => t('Files Mode'), match: IGNORE_OPTION_ON_MAC },
  'view.agentMode': { label: () => t('Agent Mode'), match: IGNORE_OPTION_ON_MAC },
  'view.toggleAIChat': { label: () => t('Toggle AI Chat Panel') },
  'view.toggleBottomPanel': { label: () => t('Toggle Bottom Panel') },
  'view.toggleTerminalPanel': { label: () => t('Toggle Terminal Panel') },
  'view.toggleCliTerminalDrawer': { label: () => t('Toggle Claude CLI Terminal Drawer') },
  'view.trackerMode': { label: () => t('Tracker Mode') },
  'view.collabMode': { label: () => t('Wiki') },
  'view.orgMode': { label: () => t('Organization') },
  'view.prReviewMode': { label: () => t('GitHub') },
  'view.toggleSidebar': { label: () => t('Toggle Sidebar') },
  'view.toggleExpandedTab': { label: () => t('Toggle Expanded Tab') },
  'view.navigateBack': { label: () => t('Navigate Back') },
  'view.navigateForward': { label: () => t('Navigate Forward') },
  'view.nextTab': { label: () => t('Next Tab') },
  'view.prevTab': { label: () => t('Previous Tab') },
  'view.actualSize': { label: () => t('Actual Size') },
  'view.zoomIn': { label: () => t('Zoom In') },
  'view.zoomOut': { label: () => t('Zoom Out') },
  'view.zoomInEquals': { label: () => t('Zoom In'), aliasOf: 'view.zoomIn' },
  'view.zoomInShiftEquals': { label: () => t('Zoom In'), aliasOf: 'view.zoomIn' },
  'view.zoomInNumpad': { label: () => t('Zoom In'), aliasOf: 'view.zoomIn' },
  'view.zoomOutNumpad': { label: () => t('Zoom Out'), aliasOf: 'view.zoomOut' },
  'view.toggleDevTools': { label: () => t('Toggle Developer Tools') },
  'view.reload': { label: () => t('Reload') },
  'view.forceReload': { label: () => t('Force Reload') },
  'view.toggleFullScreen': { label: () => t('Toggle Full Screen') },

  'window.commandPalette': { label: () => t('Command Palette'), match: IGNORE_ALT },
  // No route: displayed by HelpContent only, with no accelerator or handler.
  'window.sessionManager': { label: () => t('Session Manager'), configurable: false },
  'window.sessionQuickOpen': { label: () => t('Session Quick Open'), match: IGNORE_ALT },
  'window.promptQuickOpen': { label: () => t('Prompt Quick Open'), match: IGNORE_ALT },
  'window.contentSearch': { label: () => t('Content Search'), match: IGNORE_ALT },
  'window.globalSearch': { label: () => t('Memory Search'), match: IGNORE_ALT },
  'window.teamQuickOpen': { label: () => t('Team Quick Open'), match: IGNORE_ALT },
  'window.organizationManager': { label: () => t('Organization Messages') },
  'window.projectQuickOpen': { label: () => t('Switch Project'), match: IGNORE_ALT },
  'window.kanbanView': { label: () => t('Session Kanban View'), match: { physicalKey: true, ignore: ['Alt'] } },
  'window.newWorktree': { label: () => t('New Worktree'), match: { ignore: ['Shift'] } },
  'window.aiModels': { label: () => t('Settings') },
  // A role item: Electron falls back to the role's own accelerator when none is given.
  'window.minimize': { label: () => t('Minimize'), configurable: false },
  'window.switchProject': { label: () => t('Go to Project 1-9 (project rail)') },
  'window.closeRailProject': { label: () => t('Close Project (project rail)') },

  'tabs.jumpToTab': { label: () => t('Go to Tab 1-9'), match: { eitherModifier: true } },
  'tabs.previousTab': { label: () => t('Previous Tab in Tab Bar'), match: { eitherModifier: true, ignore: ['Alt'] } },
  'tabs.nextTab': { label: () => t('Next Tab in Tab Bar'), match: { eitherModifier: true, ignore: ['Alt'] } },

  'help.keyboardShortcuts': { label: () => t('Keyboard Shortcuts') },

  'orgWindow.newMessage': { label: () => t('New Message') },
  'orgWindow.searchMessages': { label: () => t('Search Messages') },
  'orgWindow.markAllRead': { label: () => t('Mark All as Read') },
  'orgWindow.nextConversation': { label: () => t('Next Conversation') },
  'orgWindow.previousConversation': { label: () => t('Previous Conversation') },
  'orgWindow.goToInbox': { label: () => t('Go to Inbox') },

  'dictation.holdToTalk': { label: () => t('Dictate: hold to talk, tap to toggle (Esc discards)') },

  'developer.refreshFileTree': { label: () => t('Refresh File Tree') },
};

export const SHORTCUT_IDS = Object.keys(SHORTCUT_INFO) as ShortcutId[];

export function isShortcutId(value: string): value is ShortcutId {
  return Object.prototype.hasOwnProperty.call(SHORTCUT_INFO, value);
}

/** The default chord of `id` in the shared `Cmd+Shift+K` notation. */
export function getShortcutChord(id: ShortcutId): string {
  const [group, name] = id.split('.') as [keyof Table, string];
  return (KeyboardShortcuts[group] as Record<string, string>)[name];
}

/** macOS in the renderer (navigator) and in main (process.platform). */
function platformIsMac(): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.platform === 'string') return navigator.platform.startsWith('Mac');
  return typeof process !== 'undefined' && process.platform === 'darwin';
}

/** False for entries the user cannot turn off on this platform. */
function canBeTurnedOff(info: ShortcutInfo, isMac: boolean): boolean {
  return info.configurable !== false && !(isMac && info.systemOnMac);
}

/** True when the Keyboard Shortcuts dialog shows an on/off switch for `id`. */
export function isShortcutConfigurable(id: ShortcutId, isMac: boolean = platformIsMac()): boolean {
  const info = SHORTCUT_INFO[id];
  return canBeTurnedOff(info, isMac) && !info.aliasOf;
}

/** True when the user turned `id` (or the entry it is an alias of) off. */
export function isShortcutDisabled(id: ShortcutId, disabled: Iterable<string> | undefined, isMac: boolean = platformIsMac()): boolean {
  if (!disabled || !canBeTurnedOff(SHORTCUT_INFO[id], isMac)) return false;
  const set = disabled instanceof Set ? disabled as ReadonlySet<string> : new Set(disabled);
  const alias = SHORTCUT_INFO[id].aliasOf;
  return set.has(id) || (alias !== undefined && set.has(alias));
}

/** The Electron accelerator for `id`, or undefined while it is turned off. */
export function getShortcutAccelerator(id: ShortcutId, disabled?: Iterable<string>, isMac: boolean = platformIsMac()): string | undefined {
  if (isShortcutDisabled(id, disabled, isMac)) return undefined;
  return getShortcutChord(id).replace('Cmd', 'CmdOrCtrl');
}

export type ShortcutKeyEvent = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>;

export interface MatchOptions {
  isMac: boolean;
  disabled?: Iterable<string>;
}

/**
 * The digit 1-9 of a digit-row chord, read from the physical key. `key`
 * carries the typed character, which depends on the layout: on AZERTY the
 * unshifted number row types '&', 'é', ... (#1431). Numpad digits count only
 * while they type a digit, so Ctrl+End with Num Lock off is left alone.
 */
export function shortcutDigit(event: Pick<KeyboardEvent, 'key' | 'code'>): number | null {
  const row = /^Digit([1-9])$/.exec(event.code ?? '');
  if (row) return Number(row[1]);
  const pad = /^Numpad([1-9])$/.exec(event.code ?? '');
  if (pad && event.key === pad[1]) return Number(pad[1]);
  return null;
}

function matchesKey(event: ShortcutKeyEvent, token: string, physicalKey: boolean, wantAlt: boolean): boolean {
  if (token === '1-9') return shortcutDigit(event) !== null;
  // Physical keys: the backquote's character varies by layout, and Space is
  // matched the way the dictation chord always was.
  if (token === '`') return event.code === 'Backquote';
  if (token === 'Space') return event.code === 'Space';
  if (/^[A-Za-z]$/.test(token)) {
    const letter = token.toLowerCase();
    if (event.key?.toLowerCase() === letter) return true;
    // Option rewrites the character on macOS (Option+M is "µ"), so for a
    // chord that includes Alt the letter is matched on the physical key as
    // well. Where Alt is only tolerated, the character is still required, as
    // the old handlers required it (Cmd+Option+O typing "ø" never opened).
    return (physicalKey || (wantAlt && event.altKey)) && event.code === `Key${letter.toUpperCase()}`;
  }
  return event.key === token;
}

/**
 * True when `event` is the chord of `id` and `id` is not turned off.
 *
 * `Cmd` is the app modifier (Command on macOS, Ctrl elsewhere); `Ctrl` is the
 * Control key on every platform. Shift and Alt must match the chord exactly,
 * unless the entry's `match.ignore` says its old handler never checked them.
 * Control on macOS with a Command chord, and the Windows key elsewhere, are
 * not checked, as the handlers this replaces did not check them.
 *
 * Two narrowings are deliberate. Cmd+Shift+E and Cmd+Shift+Y never reach
 * Files mode or History: the old `key === 'e'` check let them through only
 * when `key` stayed lower-case (Caps Lock on), and then swallowed the editor's
 * own Cmd+Shift+E. And Ctrl+Alt (AltGr on Windows and Linux) no longer
 * matches Cmd+K, Cmd+E or Cmd+Y, so AltGr characters can be typed; on macOS
 * Command+Option with those letters still matches, as before.
 */
export function matchesShortcut(event: ShortcutKeyEvent, id: ShortcutId, { isMac, disabled }: MatchOptions): boolean {
  if (isShortcutDisabled(id, disabled, isMac)) return false;
  const options = SHORTCUT_INFO[id].match ?? {};
  const tokens = getShortcutChord(id).split('+');
  const key = tokens.pop() ?? '';
  const wantApp = tokens.includes('Cmd');
  const wantCtrl = tokens.includes('Ctrl');
  const wantAlt = tokens.includes('Alt') || tokens.includes('Option');
  const wantShift = tokens.includes('Shift');
  const ignoreAlt = (options.ignore?.includes('Alt') ?? false) || (isMac && (options.ignoreOnMac?.includes('Alt') ?? false));
  const ignoreShift = options.ignore?.includes('Shift') ?? false;

  if (event.shiftKey !== wantShift && !(ignoreShift && !wantShift)) return false;
  if (event.altKey !== wantAlt && !(ignoreAlt && !wantAlt)) return false;
  if (wantApp && options.eitherModifier) {
    if (!event.metaKey && !event.ctrlKey) return false;
  } else if (isMac) {
    if (event.metaKey !== wantApp) return false;
    if (wantCtrl ? !event.ctrlKey : (!wantApp && event.ctrlKey)) return false;
  } else {
    if (event.ctrlKey !== (wantApp || wantCtrl)) return false;
    // A Ctrl chord (the terminal's Ctrl+`, dictation) refuses the Windows /
    // Super key, as its old handler did.
    if (!wantApp && event.metaKey) return false;
  }
  return matchesKey(event, key, options.physicalKey === true, wantAlt);
}
