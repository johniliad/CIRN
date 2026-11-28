import type { Clock } from '@/time/clock';

export type ClockSample = {
  readonly instantUtc: string;
  readonly monotonicMs: number;
  readonly sampledAtMs: number;
};

export function sampleClock(clock: Clock): ClockSample {
  const instantUtc = clock.now();
  return {
    instantUtc,
    monotonicMs: clock.monotonicMs(),
    sampledAtMs: Date.parse(instantUtc)
  };
}

export function detectClockDrift(before: ClockSample, after: ClockSample, toleranceMs: number): boolean {
  if (!Number.isFinite(toleranceMs) || toleranceMs < 0) {
    throw new Error('Clock drift tolerance must be a finite non-negative number.');
  }
  const wallDelta = after.sampledAtMs - before.sampledAtMs;
  const monotonicDelta = after.monotonicMs - before.monotonicMs;
  if (wallDelta < 0) {
    return true;
  }
  if (monotonicDelta < 0) {
    return true;
  }
  return Math.abs(wallDelta - monotonicDelta) > toleranceMs;
}

export function describeClockDrift(before: ClockSample, after: ClockSample): string {
  const wallDelta = after.sampledAtMs - before.sampledAtMs;
  const monotonicDelta = after.monotonicMs - before.monotonicMs;
  return `wall=${wallDelta}ms monotonic=${monotonicDelta}ms delta=${wallDelta - monotonicDelta}ms`;
}

export type ClockDriftResult = {
  readonly drifted: boolean;
  readonly wallDeltaMs: number;
  readonly monotonicDeltaMs: number;
  readonly differenceMs: number;
  readonly reason: string;
};

export function evaluateClockDrift(before: ClockSample, after: ClockSample, toleranceMs: number): ClockDriftResult {
  const wallDeltaMs = after.sampledAtMs - before.sampledAtMs;
  const monotonicDeltaMs = after.monotonicMs - before.monotonicMs;
  const differenceMs = wallDeltaMs - monotonicDeltaMs;
  const drifted = detectClockDrift(before, after, toleranceMs);
  let reason = 'within tolerance';
  if (wallDeltaMs < 0) reason = 'wall clock moved backward';
  else if (monotonicDeltaMs < 0) reason = 'monotonic clock moved backward';
  else if (drifted) reason = 'wall and monotonic clocks diverged';
  return { drifted, wallDeltaMs, monotonicDeltaMs, differenceMs, reason };
}
