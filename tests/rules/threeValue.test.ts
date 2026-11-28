import { describe, expect, it } from 'vitest';
import { truthFromBoolean, truthToBooleanOrNull, tvAnd, tvCompare, tvEquals, tvNot, tvOr } from '@/rules/threeValue';

describe('three-valued logic', () => {
  it('implements unknown-preserving conjunction', () => {
    expect(tvAnd(['TRUE', 'TRUE'])).toBe('TRUE');
    expect(tvAnd(['TRUE', 'UNKNOWN'])).toBe('UNKNOWN');
    expect(tvAnd(['FALSE', 'UNKNOWN'])).toBe('FALSE');
    expect(tvAnd([])).toBe('TRUE');
  });

  it('implements unknown-preserving disjunction and negation', () => {
    expect(tvOr(['FALSE', 'UNKNOWN'])).toBe('UNKNOWN');
    expect(tvOr(['FALSE', 'FALSE'])).toBe('FALSE');
    expect(tvOr([])).toBe('FALSE');
    expect(tvNot('UNKNOWN')).toBe('UNKNOWN');
  });

  it('does not use JavaScript truthiness for missing values', () => {
    expect(truthFromBoolean(undefined)).toBe('UNKNOWN');
    expect(truthFromBoolean(null)).toBe('UNKNOWN');
    expect(truthToBooleanOrNull('UNKNOWN')).toBeNull();
  });

  it('keeps equality and numeric comparison unknown for missing values', () => {
    expect(tvEquals(null, false)).toBe('UNKNOWN');
    expect(tvCompare(undefined, 4, 'gte')).toBe('UNKNOWN');
    expect(tvCompare(5, 4, 'gte')).toBe('TRUE');
  });
});
