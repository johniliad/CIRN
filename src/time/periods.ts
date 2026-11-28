import { Temporal } from '@js-temporal/polyfill';
import type { HolidayCalendar } from '@/domain/legalTypes';

function canonicalInstant(instant: Temporal.Instant): string {
  return instant.toString({ smallestUnit: 'millisecond' });
}

export function addElapsedHours(anchorUtc: string, hours: number): string {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new Error('Elapsed hours must be a finite non-negative number.');
  }
  return canonicalInstant(Temporal.Instant.from(anchorUtc).add({ hours }));
}

export function addElapsedDays(anchorUtc: string, days: number): string {
  if (!Number.isInteger(days) || days < 0) {
    throw new Error('Elapsed days must be a non-negative integer.');
  }
  return canonicalInstant(Temporal.Instant.from(anchorUtc).add({ hours: days * 24 }));
}

export function addCalendarMonths(anchorUtc: string, months: number, zone: string): string {
  if (!Number.isInteger(months) || months < 0) {
    throw new Error('Calendar months must be a non-negative integer.');
  }
  try {
    const zoned = Temporal.Instant.from(anchorUtc).toZonedDateTimeISO(zone);
    return canonicalInstant(zoned.add({ months }, { overflow: 'constrain' }).toInstant());
  } catch {
    throw new Error('Unable to calculate calendar-month deadline for the requested zone.');
  }
}

export function applyReviewedBusinessDayRule(dueUtc: string, calendar: HolidayCalendar, ruleId: string): string {
  if (!calendar.reviewedRuleIds.includes(ruleId)) {
    throw new Error('Business-day adjustment rule is not reviewed for this calendar.');
  }
  if (!calendar.reviewedBy || !calendar.reviewedAt) {
    throw new Error('Business-day calendar lacks reviewer attribution.');
  }
  let zoned = Temporal.Instant.from(dueUtc).toZonedDateTimeISO(calendar.zone);
  for (let guard = 0; guard < 370 && !isWorkingDay(zoned, calendar); guard += 1) {
    zoned = zoned.add({ days: 1 });
  }
  if (!isWorkingDay(zoned, calendar)) {
    throw new Error('No working day found within the reviewed adjustment search window.');
  }
  return canonicalInstant(zoned.toInstant());
}

function isWorkingDay(zoned: Temporal.ZonedDateTime, calendar: HolidayCalendar): boolean {
  const isoDate = zoned.toPlainDate().toString();
  return !calendar.nonworkingWeekdays.includes(zoned.dayOfWeek) && !calendar.holidays.includes(isoDate);
}

export function isDueSoon(dueUtc: string, nowUtc: string, warningHours: number): boolean {
  if (!Number.isFinite(warningHours) || warningHours < 0) {
    throw new Error('Warning horizon must be a finite non-negative number of hours.');
  }
  const due = Temporal.Instant.from(dueUtc);
  const now = Temporal.Instant.from(nowUtc);
  const warningEnd = now.add({ hours: warningHours });
  return Temporal.Instant.compare(now, due) <= 0 && Temporal.Instant.compare(due, warningEnd) <= 0;
}

export function isOverdue(dueUtc: string, nowUtc: string): boolean {
  return Temporal.Instant.compare(Temporal.Instant.from(nowUtc), Temporal.Instant.from(dueUtc)) > 0;
}

export type DeadlineComputationInput = {
  readonly anchorUtc: string;
  readonly durationType: 'ELAPSED_HOURS' | 'ELAPSED_DAYS' | 'CALENDAR_MONTHS' | 'SPECIFIC_INSTANT';
  readonly durationValue: number | null;
  readonly specificDueAt: string | null;
  readonly zone: string;
};

export function addLegalDuration(input: DeadlineComputationInput): string {
  if (input.durationType === 'ELAPSED_HOURS') {
    if (input.durationValue === null) throw new Error('Elapsed-hour deadline requires a duration.');
    return addElapsedHours(input.anchorUtc, input.durationValue);
  }
  if (input.durationType === 'ELAPSED_DAYS') {
    if (input.durationValue === null) throw new Error('Elapsed-day deadline requires a duration.');
    return addElapsedDays(input.anchorUtc, input.durationValue);
  }
  if (input.durationType === 'CALENDAR_MONTHS') {
    if (input.durationValue === null) throw new Error('Calendar-month deadline requires a duration.');
    return addCalendarMonths(input.anchorUtc, input.durationValue, input.zone);
  }
  if (!input.specificDueAt) throw new Error('Specific-instant deadline requires an explicit instant.');
  return canonicalInstant(Temporal.Instant.from(input.specificDueAt));
}

export type DeadlineCandidateRange = {
  readonly earliestDueUtc: string;
  readonly latestDueUtc: string;
  readonly planningDueUtc: string;
  readonly uncertain: boolean;
};

export function deadlineRangeFromAnchorRange(
  earliestAnchorUtc: string,
  latestAnchorUtc: string,
  input: Omit<DeadlineComputationInput, 'anchorUtc'>
): DeadlineCandidateRange {
  if (Temporal.Instant.compare(Temporal.Instant.from(earliestAnchorUtc), Temporal.Instant.from(latestAnchorUtc)) > 0) {
    throw new Error('Anchor uncertainty range is reversed.');
  }
  const earliestDueUtc = addLegalDuration({ ...input, anchorUtc: earliestAnchorUtc });
  const latestDueUtc = addLegalDuration({ ...input, anchorUtc: latestAnchorUtc });
  return {
    earliestDueUtc,
    latestDueUtc,
    planningDueUtc: earliestDueUtc,
    uncertain: earliestAnchorUtc !== latestAnchorUtc
  };
}
