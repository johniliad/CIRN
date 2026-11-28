import { describe, expect, it } from 'vitest';
import type { HolidayCalendar, ObligationDefinition } from '@/domain/legalTypes';
import { adjustDeadline } from '@/legal/adjustments';
import { computeDoraInitialOuterLimit, computeObligationClock } from '@/legal/clocks';
import { loadLegalPacks } from '@/legal/packs';
import { clockContext, legalProfile, submission, timestampFact } from './fixtures';

const dora = loadLegalPacks().find((pack) => pack.profileKey === 'DORA')!;
if (!dora) throw new Error('DORA pack missing');
const initial = dora.obligations.find((obligation) => obligation.id === 'DORA-INITIAL-MAJOR')!;
if (!initial) throw new Error('DORA initial obligation missing');

function doraClock(awareness: string, classification: string, now = '2026-01-02T00:00:00.000Z') {
  return computeObligationClock(initial, {
    caseId: '77777777-7777-4777-8777-777777777777',
    legalEntityId: '33333333-3333-4333-8333-333333333333',
    profile: legalProfile({ profileKey: 'DORA' }),
    timestampFacts: [timestampFact('DORA_ICT_AWARENESS', awareness), timestampFact('DORA_MAJOR_CLASSIFICATION', classification)],
    submissions: [],
    context: clockContext(now),
  });
}

describe('DORA reporting formula', () => {
  it('uses the earlier four-hour and twenty-four-hour caps for classification within the first day', () => {
    expect(computeDoraInitialOuterLimit('2026-01-01T00:00:00.000Z', '2026-01-01T10:00:00.000Z')).toBe('2026-01-01T14:00:00.000Z');
    expect(computeDoraInitialOuterLimit('2026-01-01T00:00:00.000Z', '2026-01-01T23:30:00.000Z')).toBe('2026-01-02T00:00:00.000Z');
  });

  it('uses four hours from classification when classification occurs after the first twenty-four hours', () => {
    expect(computeDoraInitialOuterLimit('2026-01-01T00:00:00.000Z', '2026-01-02T00:00:01.000Z')).toBe('2026-01-02T04:00:01.000Z');
    expect(doraClock('2026-01-01T00:00:00.000Z', '2026-01-02T00:00:01.000Z').unadjustedDueUtc).toBe('2026-01-02T04:00:01.000Z');
  });

  it('anchors final reporting to the latest actual updated intermediate submission', () => {
    const final = dora.obligations.find((obligation) => obligation.id === 'DORA-FINAL');
    if (!final) throw new Error('DORA final missing');
    const result = computeObligationClock(final, {
      caseId: '77777777-7777-4777-8777-777777777777',
      legalEntityId: '33333333-3333-4333-8333-333333333333',
      profile: legalProfile({ profileKey: 'DORA' }),
      timestampFacts: [],
      submissions: [submission('DORA-INTERMEDIATE', '2026-01-05T10:00:00.000Z', '1'), submission('DORA-INTERMEDIATE', '2026-01-08T10:00:00.000Z', '2')],
      context: clockContext(),
    });
    expect(result.originalAnchorUtc).toBe('2026-01-08T10:00:00.000Z');
    expect(result.unadjustedDueUtc).toBe('2026-02-08T10:00:00.000Z');
  });

  it('applies only reviewed entity-specific weekend relief and preserves the unadjusted value', () => {
    const calendar: HolidayCalendar = {
      id: 'gr-test-calendar', version: '2026.1', zone: 'Europe/Athens', holidays: [], nonworkingWeekdays: [6, 7], reviewedRuleIds: ['dora-initial-weekend-relief'], sourceReference: 'synthetic reviewed fixture', reviewedBy: 'legal reviewer', reviewedAt: '2026-01-01T00:00:00.000Z',
    };
    const adjustable: ObligationDefinition = { ...initial, holidayCalendarId: calendar.id, businessDayRuleId: 'dora-initial-weekend-relief' };
    const adjusted = adjustDeadline('2026-01-03T12:00:00.000Z', adjustable, { nowUtc: '2026-01-01T00:00:00.000Z', holidayCalendars: [calendar], policyVersion: 'test', manualReviewRequired: false });
    expect(adjusted.unadjustedDueUtc).toBe('2026-01-03T12:00:00.000Z');
    expect(adjusted.adjustedDueUtc).toBe('2026-01-05T12:00:00.000Z');
  });

  it('does not quietly grant weekend relief when eligibility or review is unknown', () => {
    const calendar: HolidayCalendar = {
      id: 'unreviewed', version: '2026.1', zone: 'Europe/Athens', holidays: [], nonworkingWeekdays: [6, 7], reviewedRuleIds: [], sourceReference: 'unreviewed fixture', reviewedBy: null, reviewedAt: null,
    };
    const adjustable: ObligationDefinition = { ...initial, holidayCalendarId: calendar.id, businessDayRuleId: 'unknown-rule' };
    const adjusted = adjustDeadline('2026-01-03T12:00:00.000Z', adjustable, { nowUtc: '2026-01-01T00:00:00.000Z', holidayCalendars: [calendar], policyVersion: 'test', manualReviewRequired: false });
    expect(adjusted.adjustedDueUtc).toBeNull();
    expect(adjusted.reviewRequired).toBe(true);
    expect(adjusted.unadjustedDueUtc).toBe('2026-01-03T12:00:00.000Z');
  });

  it('keeps classification assessment incomplete rather than implementing arbitrary threshold shortcuts', () => {
    const classification = dora.obligations.find((obligation) => obligation.id === 'DORA-CLASSIFICATION');
    expect(classification?.durationType).toBe('MANUAL_ASSESSMENT');
    expect(classification?.incompleteRules.join(' ')).toContain('Article 6');
  });
});
