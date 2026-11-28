export type Truth = 'TRUE' | 'FALSE' | 'UNKNOWN';

export function tvAnd(values: readonly Truth[]): Truth {
  if (values.length === 0) return 'TRUE';
  if (values.includes('FALSE')) return 'FALSE';
  return values.every((value) => value === 'TRUE') ? 'TRUE' : 'UNKNOWN';
}

export function tvOr(values: readonly Truth[]): Truth {
  if (values.length === 0) return 'FALSE';
  if (values.includes('TRUE')) return 'TRUE';
  return values.every((value) => value === 'FALSE') ? 'FALSE' : 'UNKNOWN';
}

export function tvNot(value: Truth): Truth {
  if (value === 'TRUE') return 'FALSE';
  if (value === 'FALSE') return 'TRUE';
  return 'UNKNOWN';
}

export function truthFromBoolean(value: boolean | null | undefined): Truth {
  if (value === true) return 'TRUE';
  if (value === false) return 'FALSE';
  return 'UNKNOWN';
}

export function truthToBooleanOrNull(value: Truth): boolean | null {
  if (value === 'TRUE') return true;
  if (value === 'FALSE') return false;
  return null;
}

export function tvEquals(left: unknown, right: unknown): Truth {
  if (left === null || left === undefined || right === null || right === undefined) {
    return 'UNKNOWN';
  }
  return Object.is(left, right) ? 'TRUE' : 'FALSE';
}

export function tvCompare(left: number | null | undefined, right: number, comparator: 'gt' | 'gte' | 'lt' | 'lte'): Truth {
  if (left === null || left === undefined || !Number.isFinite(left) || !Number.isFinite(right)) {
    return 'UNKNOWN';
  }
  if (comparator === 'gt') return left > right ? 'TRUE' : 'FALSE';
  if (comparator === 'gte') return left >= right ? 'TRUE' : 'FALSE';
  if (comparator === 'lt') return left < right ? 'TRUE' : 'FALSE';
  return left <= right ? 'TRUE' : 'FALSE';
}

export function explainTruth(value: Truth): string {
  if (value === 'TRUE') return 'condition is true';
  if (value === 'FALSE') return 'condition is false';
  return 'condition is unknown because required information is missing or disputed';
}
