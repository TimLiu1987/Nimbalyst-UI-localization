// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatSnapshotTimestamp, formatVersionLabel, snapshotTypeLabel } from '../snapshotLabels';

const NOW = Date.parse('2026-03-10T12:00:00Z');
const ago = (ms: number) => new Date(NOW - ms).toISOString();

afterEach(() => vi.useRealTimers());

describe('snapshot labels', () => {
  it('names known types and shows an unknown type as it was stored', () => {
    expect(snapshotTypeLabel('auto-save')).toBe('auto save');
    expect(snapshotTypeLabel('future-type')).toBe('future type');
  });

  it('uses the singular for one unit only', () => {
    vi.useFakeTimers({ now: NOW });
    expect(formatSnapshotTimestamp(ago(0))).toBe('0 minutes ago');
    expect(formatSnapshotTimestamp(ago(60_000))).toBe('1 minute ago');
    expect(formatSnapshotTimestamp(ago(2 * 3_600_000))).toBe('2 hours ago');
    expect(formatVersionLabel('ai-diff', ago(86_400_000))).toBe('AI Edit 1 day ago');
    expect(formatVersionLabel('future-type', ago(60_000))).toBe('future-type 1 minute ago');
  });
});
