#!/usr/bin/env node
/**
 * Compares the locale files in packages/runtime/src/i18n/locales with the
 * strings the source passes to `t()` and `tRich()`.
 *
 *   pnpm check:i18n             summary; fails on broken or unused entries
 *   pnpm check:i18n --missing   also lists what each locale has not translated
 *   pnpm check:i18n --keys      prints every source string as JSON
 *
 * Missing translations never fail: they show in English.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import ts from 'typescript';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCALES_DIR = 'packages/runtime/src/i18n/locales';
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

/** The literal `context` in a call's values; i18next looks it up as `<source>_<context>`. */
function contextOf(values) {
  if (!values || !ts.isObjectLiteralExpression(values)) return undefined;
  const property = values.properties.find((entry) => entry.name?.getText() === 'context');
  if (!property) return undefined;
  return ts.isPropertyAssignment(property) && ts.isStringLiteralLike(property.initializer)
    ? { literal: property.initializer.text } : { literal: null };
}

/**
 * The literal strings passed to `t()` / `tRich()` in one source file. A string
 * with a literal context is a key of its own; with a dynamic one it is not found.
 */
export function sourceKeys(fileName, text) {
  const keys = new Set();
  const visit = (node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)
      && (node.expression.text === 't' || node.expression.text === 'tRich')) {
      const [first] = node.arguments;
      const context = contextOf(node.arguments[node.expression.text === 't' ? 1 : 2]);
      if (first && ts.isStringLiteralLike(first) && context?.literal !== null) {
        keys.add(context ? `${first.text}_${context.literal}` : first.text);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true,
    fileName.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
  return keys;
}

const placeholders = (text) => [...new Set(text.match(/{{\s*[\w]+\s*}}/g) ?? [])].map((p) => p.replace(/\s/g, '')).sort();

/**
 * @param {Set<string>} keys source strings
 * @param {Record<string, string>} messages one locale
 */
export function compareLocale(keys, messages) {
  const unused = [];
  const mismatched = [];
  const translated = new Set();
  for (const [entry, translation] of Object.entries(messages)) {
    const key = keys.has(entry) ? entry : entry.replace(PLURAL_SUFFIX, '');
    if (!keys.has(key)) {
      unused.push(entry);
      continue;
    }
    translated.add(key);
    // A translation may drop a placeholder on purpose only if it is plural.
    const wanted = placeholders(key);
    const got = placeholders(translation);
    const unknown = got.some((p) => !wanted.includes(p));
    const dropped = !PLURAL_SUFFIX.test(entry) && wanted.some((p) => !got.includes(p));
    if (unknown || dropped) mismatched.push(entry);
  }
  return { unused, mismatched, missing: [...keys].filter((key) => !translated.has(key)) };
}

function readLocale(locale) {
  const dir = path.join(repoRoot, LOCALES_DIR, locale);
  const messages = {};
  const duplicates = [];
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
    for (const [key, value] of Object.entries(JSON.parse(readFileSync(path.join(dir, file), 'utf8')))) {
      if (key in messages) duplicates.push(key);
      messages[key] = value;
    }
  }
  return { messages, duplicates };
}

/** Singular forms kept out of the browser build although code it can load uses them. */
export function misplacedDesktopForms(sharedKeys, desktopForms) {
  return Object.keys(desktopForms).filter((entry) => sharedKeys.has(entry.replace(PLURAL_SUFFIX, '')));
}

/** `sharedKeys` are the ones found outside packages/electron. */
function collectKeys() {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'packages/*.ts', 'packages/*.tsx'],
    { cwd: repoRoot, encoding: 'utf8', maxBuffer: 1 << 26 })
    .split('\n')
    .filter((file) => file && !/__tests__|\.(test|spec|d)\.tsx?$/.test(file));
  const keys = new Set();
  const sharedKeys = new Set();
  for (const file of files) {
    let text;
    try {
      text = readFileSync(path.join(repoRoot, file), 'utf8');
    } catch {
      continue; // Deleted in the working tree.
    }
    // `/i18n'` is also the application menu's own `t()`, main/menu/i18n.ts.
    if (!/\/i18n(\/|['"])/.test(text) && !file.includes('runtime/src/')) continue;
    for (const key of sourceKeys(file, text)) {
      keys.add(key);
      if (!file.startsWith('packages/electron/')) sharedKeys.add(key);
    }
  }
  // File type names come from extension manifests, not from a literal.
  const manifests = execFileSync('git', ['ls-files', 'packages/extensions/*/manifest.json'],
    { cwd: repoRoot, encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const file of manifests) {
    const { contributions } = JSON.parse(readFileSync(path.join(repoRoot, file), 'utf8'));
    for (const { displayName } of contributions?.newFileMenu ?? []) keys.add(displayName);
  }
  return { keys, sharedKeys };
}

function main() {
  const { keys, sharedKeys } = collectKeys();
  if (process.argv.includes('--keys')) {
    console.log(JSON.stringify([...keys], null, 2));
    return;
  }
  const desktopForms = JSON.parse(readFileSync(path.join(repoRoot, LOCALES_DIR, 'en/desktop.json'), 'utf8'));
  let failed = false;
  const locales = readdirSync(path.join(repoRoot, LOCALES_DIR), { withFileTypes: true })
    .filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  for (const locale of locales) {
    const { messages, duplicates } = readLocale(locale);
    const { unused, mismatched, missing } = compareLocale(keys, messages);
    // English is the source; its files hold only singular forms.
    const coverage = locale === 'en' ? 'source' : `${keys.size - missing.length}/${keys.size} translated`;
    console.log(`${locale}: ${coverage}`);
    for (const [label, entries] of [
      ['Unused (the source text changed or was removed)', unused],
      ['Wrong {{placeholders}}', mismatched],
      ['Defined in two files', duplicates],
      ['Used outside packages/electron: move from desktop.json to plurals.json',
        locale === 'en' ? misplacedDesktopForms(sharedKeys, desktopForms) : []],
    ]) {
      if (entries.length === 0) continue;
      failed = true;
      console.log(`  ${label}:`);
      for (const entry of entries) console.log(`    ${JSON.stringify(entry)}`);
    }
    if (locale !== 'en' && process.argv.includes('--missing')) {
      for (const entry of missing) console.log(`  missing ${JSON.stringify(entry)}`);
    }
  }
  if (failed) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
