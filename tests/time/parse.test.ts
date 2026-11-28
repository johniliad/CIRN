import { describe, expect, it } from 'vitest';
import { formatWithZone, instantOrNull, parseInstant, validateChronology } from '@/time/parse';
import { makeTimestampFact } from '../domain/fixtures';

describe('timestamp parsing', () => {
  it('parses an explicit offset into a UTC instant', () => {
    expect(parseInstant('2026-01-01T02:00:00+02:00')).toBe('2026-01-01T00:00:00.000Z');
  });

  it('parses an IANA zoned input into a UTC instant', () => {
    expect(parseInstant('2026-01-01T02:00:00+02:00[Europe/Athens]')).toBe('2026-01-01T00:00:00.000Z');
  });

  it('rejects ambiguous unzoned input', () => {
    expect(() => parseInstant('2026-01-01T02:00:00')).toThrow('explicit UTC offset or IANA zone');
    expect(instantOrNull('2026-01-01T02:00:00')).toBeNull();
  });

  it('formats an instant with an explicit zone and offset', () => {
    expect(formatWithZone('2026-01-01T00:00:00.000Z', 'Europe/Athens')).toContain('Europe/Athens');
    expect(formatWithZone('2026-01-01T00:00:00.000Z', 'Europe/Athens')).toContain('+02:00');
  });

  it('detects reversed uncertainty ranges', () => {
    const fact = {
      ...makeTimestampFact(),
      utcInstant: null,
      precision: 'RANGE' as const,
      rangeStartUtc: '2026-01-02T00:00:00.000Z',
      rangeEndUtc: '2026-01-01T00:00:00.000Z'
    };
    expect(validateChronology([fact]).join(' ')).toContain('reversed');
  });
});
