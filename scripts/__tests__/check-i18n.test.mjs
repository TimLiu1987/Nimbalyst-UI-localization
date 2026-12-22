import assert from 'node:assert/strict';
import test from 'node:test';

import { compareLocale, sourceKeys } from '../check-i18n.mjs';

test('collects literal keys from t and tRich only', () => {
  const text = `t('One'); tRich("Two {{x}}", {}); obj.t('No'); t(dynamic); // t('Comment')`;
  assert.deepEqual([...sourceKeys('a.ts', text)], ['One', 'Two {{x}}']);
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
