import React from 'react';
import { t, type TranslateValues } from './index';

/**
 * Translate a sentence that has elements inside it, so translators can move
 * them: `tRich('Delete {{name}}?', { name: <strong>{name}</strong> })`.
 */
export function tRich(
  source: string,
  elements: Record<string, React.ReactNode>,
  values: TranslateValues = {},
): React.ReactNode {
  const placeholders = Object.fromEntries(
    Object.keys(elements).map((name) => [name, `\u0000${name}\u0000`]),
  );
  return t(source, { ...values, ...placeholders })
    .split('\u0000')
    .map((part, index) =>
      // Split on a delimiter pair, so odd parts are element names.
      <React.Fragment key={index}>{index % 2 === 1 ? elements[part] : part}</React.Fragment>);
}
