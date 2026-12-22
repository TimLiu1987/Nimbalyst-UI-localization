import assert from 'node:assert/strict';
import test from 'node:test';

import { compareLocale, misplacedDesktopForms, sourceKeys } from '../check-i18n.mjs';

test('collects literal keys from t and tRich only', () => {
  const text = `t('One'); tRich("Two {{x}}", {}); obj.t('No'); t(dynamic); // t('Comment')`;
  assert.deepEqual([...sourceKeys('a.ts', text)], ['One', 'Two {{x}}']);
});

test('a literal context makes a key of its own', () => {
  const text = `t('Text'); t('Text', { context: 'color' }); t('Hi {{x}}', { x, context: 'title' }); tRich('Two', { x }, { context: 'link' }); t('Dynamic', { context });`;
  const keys = sourceKeys('a.ts', text);
  assert.deepEqual([...keys], ['Text', 'Text_color', 'Hi {{x}}_title', 'Two_link']);
  assert.deepEqual(compareLocale(keys, {
    Text: 'plain', Text_colour: 'typo', 'Hi {{x}}_title': 'hi', Two: 'context not used',
  }), { unused: ['Text_colour', 'Two'], mismatched: ['Hi {{x}}_title'], missing: ['Text_color', 'Two_link'] });
});

test('reports unused, missing, and wrongly named placeholders', () => {
  const keys = new Set(['Save', 'Delete {{name}}?', '{{count}} files', 'Close']);
  const result = compareLocale(keys, {
    Save: 'S',
    'Delete {{name}}?': 'D {{nmae}}?',
    '{{count}} files_one': 'one file',
    Removed: 'R',
  });
  assert.deepEqual(result, { unused: ['Removed'], mismatched: ['Delete {{name}}?'], missing: ['Close'] });
});

test('a singular form that browser code uses may not be desktop-only', () => {
  assert.deepEqual(
    misplacedDesktopForms(new Set(['{{count}} links']), { '{{count}} links_one': '', '{{count}} windows_one': '' }),
    ['{{count}} links_one'],
  );
});
