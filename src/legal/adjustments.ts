import type { ClockComputationContext, HolidayCalendar, ObligationDefinition } from '@/domain/legalTypes';
import { applyReviewedBusinessDayRule } from '@/time/periods';

export interface DeadlineAdjustmentResult {
  readonly unadjustedDueUtc: string;
  readonly adjustedDueUtc: string | null;
  readonly exceptions: readonly string[];
  readonly reviewRequired: boolean;
  readonly calendar: HolidayCalendar | null;
}

export function findReviewedCalendar(calendars: readonly HolidayCalendar[], id: string | null, ruleId: string | null): HolidayCalendar | null {
  if (!id || !ruleId) return null;
  const calendar = calendars.find((candidate) => candidate.id === id) ?? null;
  if (!calendar?.reviewedRuleIds.includes(ruleId)) return null;
  if (!calendar.reviewedBy || !calendar.reviewedAt) return null;
  return calendar;
}

export function adjustDeadline(unadjustedDueUtc: string, obligation: ObligationDefinition, context: ClockComputationContext): DeadlineAdjustmentResult {
  const exceptions: string[] = [];
  if (!obligation.holidayCalendarId || !obligation.businessDayRuleId) {
    return { unadjustedDueUtc, adjustedDueUtc: null, exceptions, reviewRequired: false, calendar: null };
  }
  const calendar = context.holidayCalendars.find((candidate) => candidate.id === obligation.holidayCalendarId) ?? null;
  if (!calendar) {
    exceptions.push('Requested business-calendar adjustment is unavailable; use the unadjusted planning deadline pending review.');
    return { unadjustedDueUtc, adjustedDueUtc: null, exceptions, reviewRequired: true, calendar: null };
  }
  if (!calendar.reviewedRuleIds.includes(obligation.businessDayRuleId) || !calendar.reviewedBy || !calendar.reviewedAt) {
    exceptions.push('Business-day relief eligibility or calendar provenance is unreviewed; no relief is granted automatically.');
    return { unadjustedDueUtc, adjustedDueUtc: null, exceptions, reviewRequired: true, calendar };
  }
  try {
    const adjustedDueUtc = applyReviewedBusinessDayRule(unadjustedDueUtc, calendar, obligation.businessDayRuleId);
    exceptions.push(`Reviewed adjustment ${obligation.businessDayRuleId} applied using ${calendar.id} version ${calendar.version}; unadjusted deadline remains visible.`);
    return { unadjustedDueUtc, adjustedDueUtc, exceptions, reviewRequired: false, calendar };
  } catch (error) {
    exceptions.push(error instanceof Error ? error.message : String(error));
    return { unadjustedDueUtc, adjustedDueUtc: null, exceptions, reviewRequired: true, calendar };
  }
}

export function effectivePlanningDeadline(result: DeadlineAdjustmentResult): string {
  return result.adjustedDueUtc ?? result.unadjustedDueUtc;
}
