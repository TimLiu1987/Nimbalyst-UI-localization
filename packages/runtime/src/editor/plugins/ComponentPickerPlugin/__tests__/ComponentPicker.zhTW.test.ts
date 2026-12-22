/**
 * The slash menu in Traditional Chinese: what it finds, and what it writes.
 * The locale is fixed when modules evaluate, so each locale loads its own copy.
 */
import type { LexicalEditor } from 'lexical';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { LOCALE_GLOBAL } from '../../../../i18n/localeGlobal';

async function load(locale: string) {
  vi.resetModules();
  vi.stubGlobal(LOCALE_GLOBAL, locale);
  // One at a time: import order is the order commands and transformers register in.
  await import('../../../extensions/registerBuiltinExtensions');
  const lexical = await import('lexical');
  const extension = await import('@lexical/extension');
  const html = await import('@lexical/html');
  const root = await import('../../../extensions/NimbalystEditorExtensions');
  const markdown = await import('../../../markdown');
  const exporter = await import('../../../markdown/EnhancedMarkdownExport');
  const store = await import('../../../extensions/extensionContributionsStore');
  const picker = await import('../index');
  const tabs = await import('../../TabsPlugin/TabsNodes');
  const collapsible = await import('../../CollapsiblePlugin/CollapsibleCommands');
  const mentions = await import('../../MentionPlugin/mentionTypeahead');
  const placedViews = await import('../../EmbedPlugin/placedViewCommandEntries');
  const views = placedViews.buildPlacedViewCommandEntries([{
    type: 'task', displayNamePlural: 'Tasks', fields: [{ name: 'status', type: 'select' }, { name: 'x', type: 'number' }, { name: 'y', type: 'number' }],
  }]);
  store.setExtensionContributions('placed-view-embed', { userCommands: views });
  const references = await import('../../../../plugins/TrackerLinkPlugin/TrackerReferenceTypeahead');
  const trackers = await import('../../../../plugins/TrackerPlugin');
  store.setExtensionContributions('tracker', {
    userCommands: [...trackers.TRACKER_USER_COMMANDS, ...references.TRACKER_REFERENCE_USER_COMMANDS],
  });

  const newEditor = (): LexicalEditor => {
    const editor = extension.buildEditorFromExtensions(root.buildNimbalystRootExtension({ editable: true }));
    editor.update(() => {
      const paragraph = lexical.$createParagraphNode();
      lexical.$getRoot().clear().append(paragraph);
      paragraph.select();
    }, { discrete: true });
    return editor;
  };

  return {
    find: (query: string) => picker.findBaseOptions(newEditor(), () => {}, query).map((option) => option.label),
    dates: (query: string) => mentions.buildMentionOptions(query, [], new Date(2026, 9, 9)).map((option) => option.id),
    viewPayloads: views.map(({ payload }) => payload),
    titles: store.getAllExtensionUserCommands().map((command) => command.title),
    /** What each insert command leaves in the file and on the clipboard. */
    inserted: () => [
      ...store.getAllExtensionUserCommands().map(({ command, payload }) => ({ command, payload })),
      { command: collapsible.INSERT_COLLAPSIBLE_COMMAND, payload: undefined },
    ].map(({ command, payload }) => {
      const editor = newEditor();
      editor.update(() => { editor.dispatchCommand(command, payload); }, { discrete: true });
      editor.update(() => {
        const block = lexical.$getRoot().getChildren().find(tabs.$isTabsNode);
        if (block) tabs.$addTab(block);
      }, { discrete: true });
      return editor.read(() => ({
        command: command.type,
        markdown: exporter.$convertToEnhancedMarkdownString(markdown.getEditorTransformers()),
        html: html.$generateHtmlFromNodes(editor, null),
      }));
    }),
  };
}

let en: Awaited<ReturnType<typeof load>>;
let zh: Awaited<ReturnType<typeof load>>;

beforeAll(async () => {
  en = await load('en');
  zh = await load('zh-TW');
}, 60_000);
afterAll(() => vi.unstubAllGlobals());

describe('slash menu in Traditional Chinese', () => {
  it.each([
    ['標題', 'heading 1'],
    ['待辦清單', 'Check List'],
    ['分隔線', 'divider'],
    ['分頁', 'tabs'],
    ['目錄', 'Table of Contents'],
    ['備註', 'Callout: Note'],
    ['象限', '2x2 chart'],
    ['看板', 'Board: Tasks'],
    ['待決問題清單', 'Open questions list'],
    ['任務', 'Task Item'],
    ['轉換為決策', 'Convert to Decision'],
    ['嵌入追蹤項目', 'Embedded Tracker Item'],
  ])('finds a block by "%s" and by "%s"', (chinese, english) => {
    const byEnglish = zh.find(english);
    expect(byEnglish).not.toEqual([]);
    expect(zh.find(chinese)).toEqual(expect.arrayContaining(byEnglish.slice(0, 1)));
  });

  it('finds everything an English title finds in English', () => {
    for (const title of en.find('')) {
      expect(zh.find(title), title).toHaveLength(en.find(title).length);
    }
  });

  it('writes the same file content and clipboard HTML as in English', () => {
    expect(zh.titles).not.toEqual(en.titles);
    expect(zh.viewPayloads).toEqual(en.viewPayloads);
    const written = zh.inserted();
    expect(written).toEqual(en.inserted());
    const all = written.map((entry) => entry.markdown).join('\n');
    for (const text of ['<summary>Tab 3</summary>', '> [!NOTE]', '```mermaid', '<details open>']) expect(all).toContain(text);
  });
});

describe('date mentions in Traditional Chinese', () => {
  it.each([
    ['今', '2026-10-09'], ['明天', '2026-10-10'], ['下週', '2026-10-16'],
    ['today', '2026-10-09'], ['tom', '2026-10-10'], ['next', '2026-10-16'],
  ])('"%s" offers %s', (query, iso) => {
    expect(zh.dates(query)).toEqual([`mention-date:${iso}`]);
  });

  it('offers every date for "日期" and "date"', () => {
    expect(zh.dates('日期')).toHaveLength(3);
    expect(zh.dates('日期')).toEqual(zh.dates('date'));
  });
});
