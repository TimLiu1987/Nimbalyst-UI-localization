import React, { useState, useEffect } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import { KeyboardShortcuts, getShortcutDisplay } from '../../../shared/KeyboardShortcuts';
import {
  SHORTCUT_INFO,
  getShortcutChord,
  isShortcutConfigurable,
  type ShortcutId,
} from '../../../shared/shortcutRegistry';
import { settingAtom } from '../../store/atoms/settingAtomFamily';
import { restoreShortcutDefaultsAtom, setShortcutEnabledAtom } from '../../keyboard/shortcutToggles';
import {
  getRegisteredKeybindings,
  subscribeToCommandRegistry,
  type RegisteredKeybinding,
} from '../../extensions/commands/ExtensionCommandRegistry';
import { getExtensionLoader } from '@nimbalyst/runtime/extensions/ExtensionLoader';
import { t } from '@nimbalyst/runtime/i18n';
import { tRich } from '@nimbalyst/runtime/i18n/rich';
import { CANVAS_SHORTCUT_TABLE } from '@nimbalyst/runtime/canvas/canvasKeymap';
import { chatSendKeyAtom, developerModeAtom } from '../../store/atoms/appSettings';
import { dictationEnabledAtom } from '../../store/atoms/dictation';

interface KeyboardShortcutsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutRow {
  label: string;
  shortcut: string;
  /** Registry id; rows with one that can be turned off get an on/off switch. */
  id?: ShortcutId;
}

interface ShortcutGroup {
  /** Stable across languages; an extension's group uses the extension id. */
  id: string;
  title: string;
  shortcuts: ShortcutRow[];
}

/** A row for an application shortcut, labelled and bound from the registry. */
function row(id: ShortcutId): ShortcutRow {
  return { id, label: SHORTCUT_INFO[id].label(), shortcut: getShortcutChord(id) };
}

type TabId = 'general' | 'editor' | 'extensions';

const IS_MAC = navigator.platform.toUpperCase().indexOf('MAC') >= 0;

const canvasKeyTokens: Record<string, string> = {
  Mod: 'Cmd',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  '+': 'Plus',
  '-': 'Minus',
};

// Shared across renders: never mutate this group or its shortcuts in place.
const canvasShortcuts: ShortcutGroup = {
  id: 'canvas',
  title: t('Project Canvas'),
  shortcuts: CANVAS_SHORTCUT_TABLE.map(({ label, keys }) => ({
    label,
    shortcut: keys.map(key => canvasKeyTokens[key] ?? key).join('+'),
  })),
};

/**
 * Convert a manifest key string like "ctrl+shift+g" to the display format
 * compatible with getShortcutDisplay (e.g., "Ctrl+Shift+G").
 */
function formatManifestKey(key: string): string {
  return key
    .split('+')
    .map(part => {
      const lower = part.toLowerCase();
      if (lower === 'ctrl') return 'Ctrl';
      if (lower === 'cmd') return 'Cmd';
      if (lower === 'shift') return 'Shift';
      if (lower === 'alt') return 'Alt';
      if (lower === 'option') return 'Option';
      // Single character keys get uppercased, multi-char stay as-is
      return part.length === 1 ? part.toUpperCase() : part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join('+');
}

/**
 * Build extension shortcut groups from registered keybindings,
 * grouped by extension name.
 */
function buildExtensionShortcutGroups(keybindings: RegisteredKeybinding[]): ShortcutGroup[] {
  if (keybindings.length === 0) return [];

  // Group by extension ID
  const byExtension = new Map<string, RegisteredKeybinding[]>();
  for (const kb of keybindings) {
    const list = byExtension.get(kb.extensionId) ?? [];
    list.push(kb);
    byExtension.set(kb.extensionId, list);
  }

  // Resolve extension names
  const loader = getExtensionLoader();
  const groups: ShortcutGroup[] = [];

  for (const [extensionId, kbs] of byExtension) {
    const ext = loader.getExtension(extensionId);
    const title = ext?.manifest.name ?? extensionId;

    groups.push({
      id: extensionId,
      title,
      shortcuts: kbs.map(kb => ({
        label: kb.commandTitle,
        shortcut: formatManifestKey(kb.key),
      })),
    });
  }

  return groups;
}

export function KeyboardShortcutsDialog({ isOpen, onClose }: KeyboardShortcutsDialogProps) {
  const [activeTab, setActiveTab] = useState<TabId>('general');
  const [extensionGroups, setExtensionGroups] = useState<ShortcutGroup[]>([]);
  const developerMode = useAtomValue(developerModeAtom);
  const dictationEnabled = useAtomValue(dictationEnabledAtom);
  const chatSendKey = useAtomValue(chatSendKeyAtom);
  const disabledShortcuts = useAtomValue(settingAtom('keyboard.disabledShortcuts'));
  const setShortcutEnabled = useSetAtom(setShortcutEnabledAtom);
  const restoreShortcutDefaults = useSetAtom(restoreShortcutDefaultsAtom);

  // Handle Escape key to close dialog
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Subscribe to extension keybinding changes
  useEffect(() => {
    function sync() {
      setExtensionGroups(buildExtensionShortcutGroups(getRegisteredKeybindings()));
    }
    sync();
    const unsubscribe = subscribeToCommandRegistry(sync);
    return unsubscribe;
  }, []);

  if (!isOpen) return null;

  // Application shortcuts come from shared/KeyboardShortcuts.ts; canvas shortcuts come from the runtime keymap.
  const generalShortcuts: ShortcutGroup[] = [
    {
      id: 'file',
      title: t('File'),
      shortcuts: [
        row('file.newFile'),
        row('file.newSession'),
        row('file.sessionLaunchPopup'),
        row('file.trackerQuickCreate'),
        row('file.newBrowserTab'),
        row('file.open'),
        row('file.save'),
        row('file.closeTab'),
        row('file.reopenClosedTab'),
        row('file.closeProject'),
        row('file.quit'),
      ],
    },
    {
      id: 'edit',
      title: t('Edit'),
      shortcuts: [
        row('edit.undo'),
        row('edit.redo'),
        row('edit.cut'),
        row('edit.copy'),
        row('edit.copyMarkdown'),
        row('edit.paste'),
        row('edit.pasteAsText'),
        row('edit.selectAll'),
        row('edit.find'),
        row('edit.findNext'),
        row('edit.findPrevious'),
        row('edit.viewHistory'),
        row('edit.viewFolderHistory'),
        row('edit.approve'),
        row('edit.reject'),
        // Follows Settings > Advanced > Send AI Messages With (chatSendKey.ts).
        { label: t('Send AI Message'), shortcut: chatSendKey === 'mod-enter' ? 'Cmd+Enter' : 'Enter' },
        { label: t('New Line in AI Message'), shortcut: chatSendKey === 'mod-enter' ? 'Enter' : 'Shift+Enter' },
        { label: t('Queue AI Message (while running)'), shortcut: 'Cmd+Shift+Enter' }, // AIInput.tsx
        { label: t('Toggle Plan Mode (Claude Code)'), shortcut: 'Shift+Tab' }, // AIInput.tsx - toggle between Plan/Agent mode
        { label: t('Fill in suggested next prompt (empty input)'), shortcut: 'Tab' }, // AIInput.tsx - promptSuggestionKeys.ts
        { label: t('Choose AI Model (AI input focused)'), shortcut: 'Cmd+Shift+M' }, // AIInput.tsx
        { label: t('Next / Previous AI menu (model, effort, actions)'), shortcut: 'Tab / Shift+Tab' }, // AIInputControls.tsx
        // Hidden when Dictation is off in Settings: no hints for a disabled feature.
        ...(dictationEnabled
          ? [row('dictation.holdToTalk')] // dictation/dictationShortcut.ts
          : []),
      ],
    },
    {
      id: 'view',
      title: t('View'),
      shortcuts: [
        row('view.filesMode'),
        row('view.agentMode'),
        row('window.kanbanView'),
        row('view.toggleAIChat'),
        row('view.toggleBottomPanel'),
        row('view.toggleTerminalPanel'),
        row('view.toggleCliTerminalDrawer'),
        { label: t('Clear Terminal (while the terminal has focus, macOS)'), shortcut: 'Cmd+K' }, // Terminal/terminalKeys.ts; Agent Mode everywhere else
        row('view.trackerMode'),
        row('view.collabMode'),
        row('view.orgMode'),
        row('view.toggleSidebar'),
        row('view.toggleExpandedTab'),
        row('view.navigateBack'),
        row('view.navigateForward'),
        row('view.nextTab'),
        row('view.prevTab'),
        row('tabs.jumpToTab'),
        row('tabs.previousTab'),
        row('tabs.nextTab'),
        row('view.actualSize'),
        row('view.zoomIn'),
        row('view.zoomOut'),
        row('view.toggleFullScreen'),
      ],
    },
    {
      id: 'window',
      title: t('Window'),
      shortcuts: [
        { label: t('Project menu (focused rail icon)'), shortcut: 'Shift+F10' },
        row('window.workspaceManager'),
        row('window.projectQuickOpen'),
        row('window.switchProject'),
        row('window.closeRailProject'),
        row('window.sessionQuickOpen'),
        row('window.promptQuickOpen'),
        row('window.contentSearch'),
        row('window.globalSearch'),
        row('window.teamQuickOpen'),
        row('window.organizationManager'),
        row('window.newWorktree'),
        row('window.aiModels'),
        row('window.minimize'),
        row('help.keyboardShortcuts'),
      ],
    },
    {
      // Live only while the Organization window is focused — the application
      // menu swaps them in and out with it, so Cmd+K and Cmd+F keep their
      // project-window meanings everywhere else.
      id: 'orgWindow',
      title: t('Organization Window — Messages'),
      shortcuts: [
        row('orgWindow.newMessage'),
        row('orgWindow.goToInbox'),
        row('orgWindow.searchMessages'),
        row('orgWindow.nextConversation'),
        row('orgWindow.previousConversation'),
        row('orgWindow.markAllRead'),
      ],
    },
    {
      // Pages navigates like a wiki: a click shows the page in the current tab.
      id: 'wiki',
      title: t('Wiki'),
      shortcuts: [
        { label: t('Back in the current tab'), shortcut: KeyboardShortcuts.view.navigateBack }, // App.tsx -> pagesTabNavigation.ts - Cmd+[
        { label: t('Forward in the current tab'), shortcut: KeyboardShortcuts.view.navigateForward }, // App.tsx -> pagesTabNavigation.ts - Cmd+]
        { label: t('Open a page in a new tab'), shortcut: t('{{modifier}}+Click', { modifier: IS_MAC ? '⌘' : 'Ctrl' }) }, // usePagesTabNavigation.tsx
      ],
    },
    {
      id: 'trackerGrid',
      title: t('Tracker Grid'),
      shortcuts: [
        { label: t('Move between cells'), shortcut: t('Arrow keys / Tab') },
        { label: t('Edit focused cell'), shortcut: t('F2 or start typing') },
        { label: t('Open focused item details'), shortcut: 'Enter' },
        { label: t('Commit edit / next row'), shortcut: t('Enter (while editing)') },
        { label: t('Cancel edit / close details'), shortcut: 'Escape' },
        { label: t('Undo last grid edit'), shortcut: IS_MAC ? '⌘+Z' : 'Ctrl+Z' },
        { label: t('Redo grid edit'), shortcut: IS_MAC ? '⌘+Shift+Z' : 'Ctrl+Shift+Z' },
      ],
    },
    canvasShortcuts,
  ];

  // Editor shortcuts are defined in: packages/runtime/src/editor/plugins/ShortcutsPlugin/shortcuts.ts
  const editorShortcuts: ShortcutGroup[] = [
    {
      id: 'textFormatting',
      title: t('Text Formatting'),
      shortcuts: [
        { label: t('Bold'), shortcut: IS_MAC ? '⌘+B' : 'Ctrl+B' }, // shortcuts.ts:48 - BOLD
        { label: t('Italic'), shortcut: IS_MAC ? '⌘+I' : 'Ctrl+I' }, // shortcuts.ts:49 - ITALIC
        { label: t('Underline'), shortcut: IS_MAC ? '⌘+U' : 'Ctrl+U' }, // shortcuts.ts:50 - UNDERLINE
        { label: t('Strikethrough'), shortcut: IS_MAC ? '⌘+Shift+X' : 'Ctrl+Shift+X' }, // shortcuts.ts:31 - STRIKETHROUGH
        { label: t('Insert Link'), shortcut: IS_MAC ? '⌘+K' : 'Ctrl+K' }, // shortcuts.ts:51 - INSERT_LINK
        { label: t('Clear Formatting'), shortcut: IS_MAC ? '⌘+\\' : 'Ctrl+\\' }, // shortcuts.ts:45 - CLEAR_FORMATTING
      ],
    },
    {
      id: 'paragraphFormatting',
      title: t('Paragraph Formatting'),
      shortcuts: [
        { label: t('Normal Text'), shortcut: IS_MAC ? '⌘+Opt+0' : 'Ctrl+Alt+0' }, // shortcuts.ts:16 - NORMAL
        { label: t('Heading 1'), shortcut: IS_MAC ? '⌘+Opt+1' : 'Ctrl+Alt+1' }, // shortcuts.ts:17 - HEADING1
        { label: t('Heading 2'), shortcut: IS_MAC ? '⌘+Opt+2' : 'Ctrl+Alt+2' }, // shortcuts.ts:18 - HEADING2
        { label: t('Heading 3'), shortcut: IS_MAC ? '⌘+Opt+3' : 'Ctrl+Alt+3' }, // shortcuts.ts:19 - HEADING3
        { label: t('Numbered List'), shortcut: IS_MAC ? '⌘+Shift+7' : 'Ctrl+Shift+7' }, // shortcuts.ts:20 - NUMBERED_LIST
        { label: t('Bullet List'), shortcut: IS_MAC ? '⌘+Shift+8' : 'Ctrl+Shift+8' }, // shortcuts.ts:21 - BULLET_LIST
        { label: t('Check List'), shortcut: IS_MAC ? '⌘+Shift+9' : 'Ctrl+Shift+9' }, // shortcuts.ts:22 - CHECK_LIST
        { label: t('Code Block'), shortcut: IS_MAC ? '⌘+Opt+C' : 'Ctrl+Alt+C' }, // shortcuts.ts:23 - CODE_BLOCK
        { label: t('Quote'), shortcut: IS_MAC ? '⌃+Shift+Q' : 'Ctrl+Shift+Q' }, // shortcuts.ts:24 - QUOTE
      ],
    },
    {
      id: 'textAlignment',
      title: t('Text Alignment'),
      shortcuts: [
        { label: t('Left Align'), shortcut: IS_MAC ? '⌘+Shift+L' : 'Ctrl+Shift+L' }, // shortcuts.ts:37 - LEFT_ALIGN
        { label: t('Center Align'), shortcut: IS_MAC ? '⌘+Shift+E' : 'Ctrl+Shift+E' }, // shortcuts.ts:35 - CENTER_ALIGN
        { label: t('Right Align'), shortcut: IS_MAC ? '⌘+Shift+R' : 'Ctrl+Shift+R' }, // shortcuts.ts:38 - RIGHT_ALIGN
        { label: t('Justify'), shortcut: IS_MAC ? '⌘+Shift+J' : 'Ctrl+Shift+J' }, // shortcuts.ts:36 - JUSTIFY_ALIGN
        { label: t('Indent'), shortcut: IS_MAC ? '⌘+]' : 'Ctrl+]' }, // shortcuts.ts:43 - INDENT
        { label: t('Outdent'), shortcut: IS_MAC ? '⌘+[' : 'Ctrl+[' }, // shortcuts.ts:44 - OUTDENT
      ],
    },
    {
      id: 'textCaseAndSize',
      title: t('Text Case & Size'),
      shortcuts: [
        { label: t('Lowercase'), shortcut: IS_MAC ? '⌃+Shift+1' : 'Ctrl+Shift+1' }, // shortcuts.ts:32 - LOWERCASE
        { label: t('Uppercase'), shortcut: IS_MAC ? '⌃+Shift+2' : 'Ctrl+Shift+2' }, // shortcuts.ts:33 - UPPERCASE
        { label: t('Capitalize'), shortcut: IS_MAC ? '⌃+Shift+3' : 'Ctrl+Shift+3' }, // shortcuts.ts:34 - CAPITALIZE
        { label: t('Increase Font Size'), shortcut: IS_MAC ? '⌘+Shift+.' : 'Ctrl+Shift+.' }, // shortcuts.ts:28 - INCREASE_FONT_SIZE
        { label: t('Decrease Font Size'), shortcut: IS_MAC ? '⌘+Shift+,' : 'Ctrl+Shift+,' }, // shortcuts.ts:29 - DECREASE_FONT_SIZE
        { label: t('Subscript'), shortcut: IS_MAC ? '⌘+,' : 'Ctrl+,' }, // shortcuts.ts:41 - SUBSCRIPT
        { label: t('Superscript'), shortcut: IS_MAC ? '⌘+.' : 'Ctrl+.' }, // shortcuts.ts:42 - SUPERSCRIPT
      ],
    },
  ];

  if (developerMode) {
    const viewGroup = generalShortcuts.find((group) => group.id === 'view');
    viewGroup?.shortcuts.splice(8, 0, row('view.prReviewMode'));
    generalShortcuts.push({
      id: 'developer',
      title: t('Developer'),
      shortcuts: [
        row('view.toggleDevTools'),
        row('view.reload'),
        row('view.forceReload'),
        row('developer.refreshFileTree'),
      ],
    });
  }

  const shortcutGroups = activeTab === 'general'
    ? generalShortcuts
    : activeTab === 'editor'
    ? editorShortcuts
    : extensionGroups;

  return (
    <div
      className="keyboard-shortcuts-dialog-overlay nim-overlay"
      onClick={onClose}
    >
      <div
        className="keyboard-shortcuts-dialog flex flex-col w-[90vw] max-w-[900px] h-[85vh] rounded-lg border border-[var(--nim-border)] bg-[var(--nim-bg)] shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="keyboard-shortcuts-dialog-header flex items-center justify-between px-6 py-5 border-b border-[var(--nim-border)]">
          <h2 className="m-0 text-xl font-semibold text-[var(--nim-text)]">
            {t('Keyboard Shortcuts')}
          </h2>
          <button
            className="keyboard-shortcuts-dialog-close flex items-center justify-center w-8 h-8 p-0 bg-transparent border-none text-[32px] leading-none text-[var(--nim-text-muted)] cursor-pointer rounded transition-all duration-200 hover:bg-[var(--nim-bg-hover)] hover:text-[var(--nim-text)]"
            onClick={onClose}
            aria-label={t('Close')}
          >
            ×
          </button>
        </div>

        {/* Tab navigation */}
        <div className="flex gap-1 px-6 pt-4 border-b border-[var(--nim-border)]">
          {(['general', 'editor', 'extensions'] as TabId[]).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium rounded-t-md transition-colors ${
                activeTab === tab
                  ? 'bg-[var(--nim-bg-secondary)] text-[var(--nim-text)] border-b-2 border-[var(--nim-primary)]'
                  : 'text-[var(--nim-text-muted)] hover:text-[var(--nim-text)] hover:bg-[var(--nim-bg-hover)]'
              }`}
            >
              {tab === 'general' ? t('General') : tab === 'editor' ? t('Editor Formatting') : t('Extensions')}
            </button>
          ))}
        </div>

        <div className="keyboard-shortcuts-dialog-content overflow-y-auto flex-1 p-6 grid grid-cols-[repeat(auto-fit,minmax(350px,1fr))] gap-8 max-[900px]:grid-cols-1 max-[600px]:p-5 max-[600px]:gap-6">
          {shortcutGroups.length === 0 && activeTab === 'extensions' ? (
            <div className="text-[var(--nim-text-muted)] text-sm">
              {t('No extension keybindings registered. Extensions can contribute keybindings via their manifest.json.')}
            </div>
          ) : (
            shortcutGroups.map((group) => (
              <div key={group.id} className="keyboard-shortcuts-group flex flex-col gap-3">
                <h3 className="keyboard-shortcuts-group-title m-0 text-sm font-semibold text-[var(--nim-text-muted)] uppercase tracking-[0.5px]">
                  {group.title}
                </h3>
                <div className="keyboard-shortcuts-list flex flex-col gap-1">
                  {group.shortcuts.map((item) => {
                    const configurable = item.id !== undefined && isShortcutConfigurable(item.id);
                    const isOff = configurable && disabledShortcuts.includes(item.id!);
                    return (
                      <div
                        key={item.id ?? item.label}
                        className={`keyboard-shortcut-item flex items-center justify-between py-1.5 gap-4 ${isOff ? 'opacity-50' : ''}`}
                      >
                        <span className="keyboard-shortcut-label text-[var(--nim-text)] text-sm flex-1">
                          {item.label}
                        </span>
                        <kbd className={`keyboard-shortcut-key bg-[var(--nim-bg-secondary)] border border-[var(--nim-border)] rounded px-2.5 py-1 font-sans text-[13px] font-medium text-[var(--nim-text)] whitespace-nowrap shadow-[0_1px_2px_rgba(0,0,0,0.1)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)] min-w-[60px] text-center ${isOff ? 'line-through' : ''}`}>
                          {getShortcutDisplay(item.shortcut)}
                        </kbd>
                        {configurable ? (
                          <button
                            type="button"
                            role="switch"
                            aria-checked={!isOff}
                            aria-label={isOff ? t('{{label}} shortcut off', { label: item.label }) : t('{{label}} shortcut on', { label: item.label })}
                            title={isOff ? t('Turn this shortcut on') : t('Turn this shortcut off')}
                            onClick={() => void setShortcutEnabled({ id: item.id!, enabled: isOff })}
                            className={`keyboard-shortcut-toggle relative shrink-0 w-8 h-[18px] rounded-full border-none p-0 cursor-pointer transition-colors ${isOff ? 'bg-[var(--nim-bg-tertiary)]' : 'bg-[var(--nim-primary)]'}`}
                          >
                            <span
                              className={`absolute top-[2px] w-[14px] h-[14px] rounded-full bg-[var(--nim-bg)] transition-[left] ${isOff ? 'left-[2px]' : 'left-[16px]'}`}
                            />
                          </button>
                        ) : (
                          <span className="keyboard-shortcut-toggle-placeholder shrink-0 w-8" aria-hidden="true" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="keyboard-shortcuts-dialog-footer flex items-center justify-between gap-4 px-6 py-3 border-t border-[var(--nim-border)] text-[var(--nim-text-muted)] text-xs">
          <span>
            {tRich('Press {{key}} to close. A shortcut turned off here leaves its key to the focused editor. This dialog stays in the Help menu.', {
              key: <kbd className="bg-[var(--nim-bg-secondary)] border border-[var(--nim-border)] rounded px-1.5 py-0.5 mx-1">Esc</kbd>,
            })}
          </span>
          <button
            type="button"
            className="keyboard-shortcuts-restore-defaults shrink-0 px-3 py-1 rounded border border-[var(--nim-border)] bg-transparent text-[var(--nim-text)] text-xs cursor-pointer hover:bg-[var(--nim-bg-hover)] disabled:opacity-50 disabled:cursor-default"
            disabled={disabledShortcuts.length === 0}
            onClick={() => void restoreShortcutDefaults()}
          >
            {t('Restore defaults')}
          </button>
        </div>
      </div>
    </div>
  );
}
