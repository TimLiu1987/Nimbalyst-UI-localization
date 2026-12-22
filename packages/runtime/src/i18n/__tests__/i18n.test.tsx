// @vitest-environment node
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as englishOnly from '../englishOnly';
import { getLocale, resolveLocale, setLocale, t, type TranslateValues } from '../index';
import { LOCALE_GLOBAL } from '../localeGlobal';
import plurals from '../locales/en/plurals.json';
import { tRich } from '../rich';

afterEach(() => setLocale('en'));

describe('t', () => {
  it('shows the source text when a translation is missing', () => {
    setLocale('zh-TW');
    expect(t('Not translated: {{name}}.', { name: 'a.md' })).toBe('Not translated: a.md.');
    expect(t('Retry')).toBe('重試');
  });

  it('picks the singular form in English and the only form in Chinese', () => {
    expect(t('{{count}} days ago', { count: 1 })).toBe('1 day ago');
    expect(t('{{count}} days ago', { count: 2 })).toBe('2 days ago');
    setLocale('zh-TW');
    expect(t('{{count}} days ago', { count: 1 })).toBe('1 天前');
  });

  it('uses the translation for a context, else the plain one, and never shows the context', () => {
    expect(t('Text', { context: 'color' })).toBe('Text');
    setLocale('zh-TW');
    expect(t('Text', { context: 'color' })).not.toBe(t('Text'));
    expect(t('Text', { context: 'unknown' })).toBe(t('Text'));
  });

  it('inserts file names literally', () => {
    for (const name of ['$t(Retry).md', '{{count}}.md', "$&$'.md", '<b>&.md']) {
      expect(t('Could not delete {{name}}.', { name, count: 3 })).toBe(`Could not delete ${name}.`);
    }
  });

  it('starts in the locale the host exposed, before any setup call', async () => {
    vi.resetModules();
    vi.stubGlobal(LOCALE_GLOBAL, 'zh-TW');
    const fresh = await import('../index');
    vi.unstubAllGlobals();
    expect(fresh.getLocale()).toBe('zh-TW');
    expect(getLocale()).toBe('en');
  });
});

describe('englishOnly', () => {
  it('gives the same English as the full module', () => {
    const sources = [
      ...Object.keys(plurals).flatMap((key) => [key, key.replace(/_[a-z]+$/, '')]),
      'Text',
      'Delete {{name}}?',
      '{{ name }} and {{name}} of {{count}}',
      'Not listed: {{count}} files',
    ];
    const names = [...new Set(sources.flatMap((source) =>
      [...source.matchAll(/\{\{(.+?)\}\}/g)].map((match) => match[1].trim())))].filter((name) => name !== 'count');
    const fills = ['a.md', '', 0, '{{count}}', "$&$'<b>&", '$t(Text)'].map((value) =>
      Object.fromEntries(names.map((name) => [name, value])));
    // `one` and `other` are plural forms, which a context must not be taken for.
    const contexts: TranslateValues[] = [{}, { context: '' }, { context: 'color' }, { context: 'one' }, { context: 'other' }];
    const counts: TranslateValues[] = [{}, ...[0, 1, 2, -1, 1.5, 1000, '1'].map((count) => ({ count }))];

    const differences = sources.flatMap((source) => [{}, ...fills].flatMap((fill) =>
      contexts.flatMap((context) => counts.flatMap((count) => {
        const values = { ...fill, ...context, ...count };
        const expected = t(source, values);
        const actual = englishOnly.t(source, values);
        return actual === expected ? [] : [{ source, values, expected, actual }];
      }))));
    expect(differences.slice(0, 5)).toEqual([]);
    expect(englishOnly.t('Retry')).toBe(t('Retry'));
    expect(englishOnly.getLocale()).toBe(getLocale());
  });
});

describe('tRich', () => {
  it('lets a translation reorder the elements', () => {
    setLocale('zh-TW');
    const html = renderToStaticMarkup(
      <>{tRich('{{session}} edited {{file}}', { session: <b>S</b> }, { file: 'a.md' })}</>,
    );
    expect(html).toBe('<b>S</b> 編輯了 a.md');
  });
});

describe('resolveLocale', () => {
  it.each([
    ['zh-TW', [], 'zh-TW'],
    ['system', ['zh-Hant-TW', 'en-US'], 'zh-TW'],
    ['system', ['zh-HK'], 'zh-TW'],
    // Simplified Chinese is a different language here, so the next choice wins.
    ['system', ['zh-Hans-CN', 'en-US'], 'en'],
    ['system', ['fr-FR'], 'en'],
    ['removed-locale', ['zh-TW'], 'en'],
  ])('%s with %j is %s', (setting, system, expected) => {
    expect(resolveLocale(setting, system)).toBe(expected);
  });
});
