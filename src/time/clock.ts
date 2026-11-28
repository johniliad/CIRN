export interface Clock {
  now(): string;
  monotonicMs(): number;
}

export class SystemClock implements Clock {
  now(): string {
    return new Date().toISOString();
  }

  monotonicMs(): number {
    return globalThis.performance?.now?.() ?? Date.now();
  }
}

export class FixedClock implements Clock {
  private instantMs: number;
  private monotonic: number;

  constructor(instant: string) {
    const parsed = Date.parse(instant);
    if (Number.isNaN(parsed)) {
      throw new Error('FixedClock requires a valid ISO instant.');
    }
    this.instantMs = parsed;
    this.monotonic = 0;
  }

  now(): string {
    return new Date(this.instantMs).toISOString();
  }

  monotonicMs(): number {
    return this.monotonic;
  }

  advanceBy(milliseconds: number): void {
    if (!Number.isFinite(milliseconds)) {
      throw new Error('Clock advance must be finite.');
    }
    this.instantMs += milliseconds;
    this.monotonic += milliseconds;
  }
}

export function assertInstantString(instant: string): string {
  const parsed = Date.parse(instant);
  if (Number.isNaN(parsed)) {
    throw new Error('Invalid UTC instant.');
  }
  return new Date(parsed).toISOString();
}

export const DEFAULT_CLOCK_DRIFT_TOLERANCE_MS = 1_000;
