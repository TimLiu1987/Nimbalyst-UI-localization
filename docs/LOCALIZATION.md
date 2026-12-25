# Localization

The Nimbalyst interface can be shown in another language from **Settings > Application > Language / 語言**. English is the default. Text without a translation appears in English, so a partial translation is usable.

## Add a language

1. Copy `packages/runtime/src/i18n/locales/zh-TW/` to `locales/<tag>/`, using a BCP-47 tag such as `ja` or `pt-BR`, and translate the values in its JSON files. The keys are the English text and must not change.
2. Add one entry to `LOCALES` in `packages/runtime/src/i18n/locales.ts`: the language's own name, the system language prefixes it serves, and its messages.

Then run `pnpm check:i18n --missing`. The code editor (Monaco) ships its own translations. They load automatically when Monaco has a file for the same tag (`cs`, `de`, `es`, `fr`, `it`, `ja`, `ko`, `pl`, `pt-br`, `ru`, `tr`, `zh-cn`, `zh-tw`); restart the dev server after adding the folder.

## Translate

- `{{name}}` is a value filled in at run time. Keep it exactly, and move it wherever the sentence needs it.
- Entries with `{{count}}` can have plural forms: add `_one`, `_few`, `_many`, `_other` and so on after the key, as [Intl.PluralRules](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules) names them for the language. A language with one form uses the plain key.
- The JSON files only group entries by area for translators. A key belongs in one file.

| File | Area |
| --- | --- |
| `shell.json` | Navigation gutter and its menus (usage, permissions, account), project trust notice, title bar, project rail, welcome screen |
| `files.json` | File tree, new file dialogs, plans list, short relative times |
| `editor.json` | Tabs, editor header, AI change review, conflicts, shared document status |
| `quick-open.json` | Quick Open, its filters and the command palette |
| `dialogs.json` | History, share and feedback dialogs |
| `markdown.json` | Markdown editor: toolbars, slash menu, links, tables, blocks, find and replace, properties |
| `native.json` | Application and tray menus, native context menu, file dialogs, main-process file errors |
| `settings.json` | The Language page |
| `tips.json` | Tip cards and the All Tips dialog |
| `help.json` | Hover help, walkthroughs and canvas help |
| `shortcuts.json` | Keyboard Shortcuts dialog and canvas commands |

`pnpm check:i18n` fails on entries whose English text no longer exists, on wrong placeholders, and on keys defined twice. Missing translations never fail.

## Make text translatable

```tsx
import { t } from '@nimbalyst/runtime/i18n';
import { tRich } from '@nimbalyst/runtime/i18n/rich';

t('New File');
t('Delete {{name}}?', { name });
t('{{count}} files', { count }); // singular: add "{{count}} files_one" to locales/en/plurals.json
tRich('{{session}} edited {{file}}', { session: <b>{title}</b> }, { file }); // elements inside a sentence
```

- Pass a literal, whole sentence. `check:i18n` finds keys by reading the source, and a sentence built from fragments cannot be reordered. For a value from a known list, map it to literals.
- Translate where text is displayed. Ids, stored values, file contents, log lines, analytics, `data-testid`, icon names and prompts sent to agents stay in English. So do names saved to the database, such as a default session title.
- The English text is the key, so one English word has one translation. When two uses need different ones, give the odd one a context: `t('Text', { context: 'color' })` looks up `"Text_color"` and falls back to `"Text"`. A context is one lowercase word, written as a literal, and is not combined with `count`. Add one only when the translations really differ.
- English singular forms that only `packages/electron` uses go in `locales/en/desktop.json` instead, which the browser build leaves out. `check:i18n` reports one that shared code also uses.
- Never compare a translated string. Compare the id or status behind it.
- File types contributed by an extension translate their manifest `displayName`; `check:i18n` reads those from the built-in extensions.
- In the main process, call `t()` when a menu or dialog is built, never at module level: modules load before `initUiLanguage()` and stay loaded when the language changes. Text that stays on screen, such as a menu, is rebuilt from `onUiLanguageApplied` (`uiLanguageEvents.ts`).
- Format dates with `toLocaleDateString(getLocale(), ...)`.
- What the Markdown editor writes stays in English: default block content such as `Tab 1`, and exported or copied HTML. Modules that load headless (`*NodeCore.ts`, `*Transformer.ts`, `headlessBodyNodes.ts`, `headlessBodyTransformers.ts` and what they import) must not import i18n; pass the text in from the editor, as `CalloutExtension` and `setPageMarkLabels` do.
- A prompt a tip puts in the user's composer is translated, so the agent answers in the user's language. One the user types on from ends with `：` in Chinese. Slash commands stay as they are.
- In `main/menu/`, import `t` from `./i18n`. It also remembers the English label, which the command palette identifies menu items by (exclusions, search words, recently used commands). `applicationMenuLanguage.test.ts` compares the palette's commands in both languages.
- The command palette shows the names of settings and settings pages exactly as their page does, so they stay in English until the page is translated (`settingsControls.ts`, `settingsRoutes.ts`). Put such a name into a sentence through a placeholder.
- A searchable menu with translated labels also matches the English ones, through its keywords.
- A text input that acts on Enter or Escape must ignore keys while `event.nativeEvent.isComposing`, or confirming a candidate in a Chinese, Japanese or Korean input method submits the field.

## How it works

In a renderer the locale is fixed for the life of a window, so `t()` works at module level and components do not subscribe to it. The main process resolves `app.language` at startup (`UiLanguageService.ts`). Preload reads it synchronously and exposes it as a page global, which the i18n module reads when it first evaluates. Changing the language saves the setting, and **Reload to apply** switches the main process, rebuilds the application menu and the tray menu, and reloads the project windows. A window with unsaved changes refuses the reload, and the page asks for them to be saved; the menus are already in the new language. The title bar menu on Windows and Linux mirrors the application menu, so its text is not translated again.

The browser console has no language setting and always shows English. Its build (`packages/collab-bundle/vite.config.ts`) replaces the i18n module with `englishOnly.ts`, which keeps i18next and the translations out of the page's startup download. To support another language there, load its messages on demand instead of importing them all.

## Coverage

Translated so far: the window frame, file sidebar, tabs and editor chrome of Files mode, the native menus and dialogs they open, the application menu (except Developer) and the tray menu, the tip cards, hover help and walkthroughs, the Keyboard Shortcuts dialog, the canvas selection bar and right-click menu, Quick Open with the command palette, the warnings for files that cannot open as text, the history, share and feedback dialogs, and the Markdown editor (toolbars, slash menu, links, tables, layout and text blocks, images, Mermaid, date mentions, find and replace, properties, action buttons, decisions, run sheets, charts, embeds, transclusions, code excerpts, citations, page marks, comments and tracker links). Not yet: the page inside the About window, the menu bar panel and island, most Settings pages (and their names in the command palette), remote hosts, theme names and commands from extensions in the command palette, the math extension's slash entries, YAML errors in chart and run sheet blocks, the tracker views placed in a page, page history of shared documents, the AI chat and transcript, the canvas tool rail names (screen readers only), its zoom menu and screen navigation, the hover help of extension panels, and extensions.
