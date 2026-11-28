import { describe, expect, it } from 'vitest';
import { detectClockDrift, evaluateClockDrift, sampleClock } from '@/time/drift';
import { FixedClock } from '@/time/clock';

describe('clock drift detection', () => {
  it('accepts wall and monotonic movement within tolerance', () => {
    const clock = new FixedClock('2026-01-01T00:00:00.000Z');
    const before = sampleClock(clock);
    clock.advanceBy(1_000);
    const after = sampleClock(clock);
    expect(detectClockDrift(before, after, 100)).toBe(false);
  });

  it('detects backward wall-clock movement', () => {
    const before = { instantUtc: '2026-01-02T00:00:00.000Z', monotonicMs: 0, sampledAtMs: Date.parse('2026-01-02T00:00:00.000Z') };
    const after = { instantUtc: '2026-01-01T00:00:00.000Z', monotonicMs: 1_000, sampledAtMs: Date.parse('2026-01-01T00:00:00.000Z') };
    const result = evaluateClockDrift(before, after, 100);
    expect(result.drifted).toBe(true);
    expect(result.reason).toBe('wall clock moved backward');
  });
});
