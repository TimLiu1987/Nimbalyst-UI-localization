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
| `quick-open.json` | Quick Open and its filters |
| `dialogs.json` | History, share and feedback dialogs |
| `native.json` | Native context menu, file dialogs, main-process file errors |
| `settings.json` | The Language page |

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
- Never compare a translated string. Compare the id or status behind it.
- File types contributed by an extension translate their manifest `displayName`; `check:i18n` reads those from the built-in extensions.
- Format dates with `toLocaleDateString(getLocale(), ...)`.
- A text input that acts on Enter or Escape must ignore keys while `event.nativeEvent.isComposing`, or confirming a candidate in a Chinese, Japanese or Korean input method submits the field.

## How it works

The locale is fixed for the life of a window, so `t()` works at module level and components do not subscribe to it. The main process resolves `app.language` at startup (`UiLanguageService.ts`). Preload reads it synchronously and exposes it as a page global, which the i18n module reads when it first evaluates. Changing the language saves the setting, and **Reload to apply** switches the main process and reloads the project windows. A window with unsaved changes refuses the reload, and the page asks for them to be saved.

## Coverage

Translated so far: the window frame, file sidebar, tabs and editor chrome of Files mode, the native menus and dialogs they open, Quick Open, and the history, share and feedback dialogs. Not yet: the application menu, most Settings pages, the Markdown editor, page history of shared documents, the AI chat and transcript, tips and walkthroughs, and extensions.
