import { describe, expect, it } from 'vitest';
import {
  addCalendarMonths,
  addElapsedHours,
  addLegalDuration,
  applyReviewedBusinessDayRule,
  deadlineRangeFromAnchorRange,
  isDueSoon,
  isOverdue
} from '@/time/periods';
import type { HolidayCalendar } from '@/domain/legalTypes';

const calendar: HolidayCalendar = {
  id: 'gr-test',
  version: '2026-test',
  zone: 'Europe/Athens',
  holidays: ['2026-01-05'],
  nonworkingWeekdays: [6, 7],
  reviewedRuleIds: ['DORA_INITIAL_ELIGIBLE_TEST'],
  sourceReference: 'Synthetic reviewed calendar fixture',
  reviewedBy: 'legal reviewer fixture',
  reviewedAt: '2026-01-01T00:00:00.000Z'
};

describe('time period calculations', () => {
  it('adds elapsed 24 hours as real elapsed time across DST', () => {
    const result = addElapsedHours('2026-03-28T22:00:00.000Z', 24);
    expect(result).toBe('2026-03-29T22:00:00.000Z');
  });

  it('adds elapsed 72 hours without calendar-day reinterpretation', () => {
    const result = addElapsedHours('2026-03-28T22:00:00.000Z', 72);
    expect(result).toBe('2026-03-31T22:00:00.000Z');
  });

  it('never implements a calendar month as 30 days for January 31 in a leap year', () => {
    const result = addCalendarMonths('2024-01-30T22:00:00.000Z', 1, 'Europe/Athens');
    expect(result).toBe('2024-02-28T22:00:00.000Z');
  });

  it('constrains January 31 to February 28 in a non-leap year', () => {
    const result = addCalendarMonths('2025-01-30T22:00:00.000Z', 1, 'Europe/Athens');
    expect(result).toBe('2025-02-27T22:00:00.000Z');
  });

  it('preserves zone-aware calendar-month behavior rather than adding 720 hours', () => {
    const result = addCalendarMonths('2026-01-31T00:00:00.000Z', 1, 'Europe/Athens');
    expect(result).toBe('2026-02-28T00:00:00.000Z');
    expect(result).not.toBe(addElapsedHours('2026-01-31T00:00:00.000Z', 720));
  });

  it('applies a reviewed holiday adjustment only to an eligible rule', () => {
    const result = applyReviewedBusinessDayRule('2026-01-03T10:00:00.000Z', calendar, 'DORA_INITIAL_ELIGIBLE_TEST');
    expect(result).toBe('2026-01-06T10:00:00.000Z');
  });

  it('rejects business-day adjustment when the rule is not reviewed', () => {
    expect(() => applyReviewedBusinessDayRule('2026-01-03T10:00:00.000Z', calendar, 'UNREVIEWED_RULE')).toThrow('not reviewed');
  });

  it('rejects business-day adjustment without reviewer attribution', () => {
    const unreviewed = { ...calendar, reviewedBy: null };
    expect(() => applyReviewedBusinessDayRule('2026-01-03T10:00:00.000Z', unreviewed, 'DORA_INITIAL_ELIGIBLE_TEST')).toThrow('reviewer');
  });

  it('computes elapsed hours through the legal-duration facade', () => {
    const result = addLegalDuration({
      anchorUtc: '2026-01-01T00:00:00.000Z',
      durationType: 'ELAPSED_HOURS',
      durationValue: 24,
      specificDueAt: null,
      zone: 'UTC'
    });
    expect(result).toBe('2026-01-02T00:00:00.000Z');
  });

  it('computes calendar months through the legal-duration facade', () => {
    const result = addLegalDuration({
      anchorUtc: '2024-01-31T00:00:00.000Z',
      durationType: 'CALENDAR_MONTHS',
      durationValue: 1,
      specificDueAt: null,
      zone: 'UTC'
    });
    expect(result).toBe('2024-02-29T00:00:00.000Z');
  });

  it('uses earliest candidate deadline for uncertain anchor ranges', () => {
    const result = deadlineRangeFromAnchorRange('2026-01-01T00:00:00.000Z', '2026-01-01T02:00:00.000Z', {
      durationType: 'ELAPSED_HOURS',
      durationValue: 24,
      specificDueAt: null,
      zone: 'UTC'
    });
    expect(result.earliestDueUtc).toBe('2026-01-02T00:00:00.000Z');
    expect(result.latestDueUtc).toBe('2026-01-02T02:00:00.000Z');
    expect(result.planningDueUtc).toBe(result.earliestDueUtc);
    expect(result.uncertain).toBe(true);
  });

  it('detects due soon and overdue using real instants', () => {
    expect(isDueSoon('2026-01-02T00:00:00.000Z', '2026-01-01T23:00:00.000Z', 2)).toBe(true);
    expect(isOverdue('2026-01-02T00:00:00.000Z', '2026-01-02T00:00:01.000Z')).toBe(true);
  });
  it('rejects a reversed anchor uncertainty range', () => {
    expect(() => deadlineRangeFromAnchorRange('2026-01-02T00:00:00.000Z', '2026-01-01T00:00:00.000Z', {
      durationType: 'ELAPSED_HOURS',
      durationValue: 24,
      specificDueAt: null,
      zone: 'UTC'
    })).toThrow('reversed');
  });
});
