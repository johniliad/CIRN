import { Temporal } from '@js-temporal/polyfill';
import type { TimestampFact } from '@/domain/types';

const OFFSET_OR_ZONE_PATTERN = /(?:Z|[+-]\d{2}:\d{2})(?:\[[^\]]+\])?$/u;

export function parseInstant(isoWithOffset: string): string {
  const input = isoWithOffset.trim();
  if (!input) {
    throw new Error('Timestamp input is empty.');
  }
  if (!OFFSET_OR_ZONE_PATTERN.test(input)) {
    throw new Error('Timestamp must include an explicit UTC offset or IANA zone.');
  }
  try {
    if (input.includes('[')) {
      return Temporal.ZonedDateTime.from(input).toInstant().toString({ smallestUnit: 'millisecond' });
    }
    return Temporal.Instant.from(input).toString({ smallestUnit: 'millisecond' });
  } catch {
    throw new Error('Timestamp is not a valid instant with explicit offset or zone.');
  }
}

export function formatWithZone(instant: string, zone: string): string {
  try {
    const parsed = Temporal.Instant.from(instant);
    return parsed.toZonedDateTimeISO(zone).toString({ smallestUnit: 'second' });
  } catch {
    throw new Error('Cannot format instant for the requested IANA zone.');
  }
}

export function validateChronology(events: readonly TimestampFact[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const event of events) {
    if (seen.has(event.id)) {
      errors.push(`Duplicate timestamp fact id ${event.id}.`);
    }
    seen.add(event.id);
    if (!event.zone.trim()) {
      errors.push(`Timestamp fact ${event.id} is missing its original zone.`);
    }
    if (!event.originalInput.trim()) {
      errors.push(`Timestamp fact ${event.id} is missing its original input.`);
    }
    if (event.utcInstant === null && event.precision !== 'UNKNOWN' && event.precision !== 'RANGE') {
      errors.push(`Timestamp fact ${event.id} has precision ${event.precision} without a UTC instant.`);
    }
    if (event.rangeStartUtc && event.rangeEndUtc) {
      const start = Temporal.Instant.from(event.rangeStartUtc);
      const end = Temporal.Instant.from(event.rangeEndUtc);
      if (Temporal.Instant.compare(start, end) > 0) {
        errors.push(`Timestamp fact ${event.id} has a reversed uncertainty range.`);
      }
    }
    if ((event.rangeStartUtc === null) !== (event.rangeEndUtc === null)) {
      errors.push(`Timestamp fact ${event.id} has only one end of its uncertainty range.`);
    }
  }
  return errors;
}

export function compareInstants(leftUtc: string, rightUtc: string): number {
  return Temporal.Instant.compare(Temporal.Instant.from(leftUtc), Temporal.Instant.from(rightUtc));
}

export function hasExplicitOffsetOrZone(input: string): boolean {
  return OFFSET_OR_ZONE_PATTERN.test(input.trim());
}

export function instantOrNull(isoWithOffset: string): string | null {
  try {
    return parseInstant(isoWithOffset);
  } catch {
    return null;
  }
}
