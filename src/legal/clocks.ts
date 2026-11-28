import type { ClockResult, LegalProfile, ObligationDefinition, SubmissionRecord, ClockComputationContext, DeadlineAnchor } from '@/domain/legalTypes';
import type { TimestampFact } from '@/domain/types';
import type { ClockState } from '@/domain/enums';
import { adjustDeadline, effectivePlanningDeadline } from '@/legal/adjustments';
import { submissionState } from '@/legal/submissions';
import { Temporal } from '@js-temporal/polyfill';
import { addElapsedHours, addLegalDuration, deadlineRangeFromAnchorRange, isDueSoon, isOverdue } from '@/time/periods';

export interface ClockInput {
  readonly caseId: string;
  readonly legalEntityId: string;
  readonly profile: LegalProfile;
  readonly timestampFacts: readonly TimestampFact[];
  readonly submissions: readonly SubmissionRecord[];
  readonly context: ClockComputationContext;
  readonly warningHours?: number | undefined;
}

function latestFact(facts: readonly TimestampFact[], kind: string): TimestampFact | null {
  return facts.filter((fact) => fact.kind === kind).sort((left, right) => right.revision - left.revision || left.createdAt.localeCompare(right.createdAt))[0] ?? null;
}

function anchorFromFact(fact: TimestampFact | null, semantic: string, proposedMapping = false): DeadlineAnchor {
  return {
    fact,
    semantic,
    confirmed: fact !== null && fact.utcInstant !== null && fact.confidence !== 'UNKNOWN',
    disputed: fact?.confidence === 'UNKNOWN',
    proposedMapping,
    rationale: fact ? `Using revision ${fact.revision} recorded by attributed user with precision ${fact.precision}.` : 'No attributed anchor fact is currently available.',
  };
}

function actualSubmission(submissions: readonly SubmissionRecord[], obligationId: string): SubmissionRecord | null {
  return submissions.filter((submission) => submission.obligationId === obligationId && submission.submittedAt !== null)
    .sort((left, right) => (left.submittedAt ?? '').localeCompare(right.submittedAt ?? '')).at(-1) ?? null;
}

function anchorInstant(obligation: ObligationDefinition, facts: readonly TimestampFact[], submissions: readonly SubmissionRecord[]): { readonly fact: TimestampFact | null; readonly anchorUtc: string | null; readonly rangeStart: string | null; readonly rangeEnd: string | null; readonly provenance: string } {
  if (obligation.anchorSemantic.startsWith('submissionOf:')) {
    const sourceObligation = obligation.anchorSemantic.slice('submissionOf:'.length);
    const submission = actualSubmission(submissions, sourceObligation);
    return { fact: null, anchorUtc: submission?.submittedAt ?? null, rangeStart: null, rangeEnd: null, provenance: `actual submission of ${sourceObligation}` };
  }
  const fact = latestFact(facts, obligation.anchorSemantic);
  return { fact, anchorUtc: fact?.utcInstant ?? null, rangeStart: fact?.rangeStartUtc ?? null, rangeEnd: fact?.rangeEndUtc ?? null, provenance: `timestamp fact kind ${obligation.anchorSemantic}` };
}

export function computeDoraInitialOuterLimit(ictAwarenessAt: string, majorClassifiedAt: string): string {
  const awarenessLimit = addElapsedHours(ictAwarenessAt, 24);
  const classificationLimit = addElapsedHours(majorClassifiedAt, 4);
  const withinFirstDay = Temporal.Instant.compare(Temporal.Instant.from(majorClassifiedAt), Temporal.Instant.from(awarenessLimit)) <= 0;
  return withinFirstDay && Temporal.Instant.compare(Temporal.Instant.from(awarenessLimit), Temporal.Instant.from(classificationLimit)) < 0 ? awarenessLimit : classificationLimit;
}

function calculateDue(obligation: ObligationDefinition, anchorUtc: string, context: ClockComputationContext) {
  if (obligation.durationType === 'WITHOUT_UNDUE_DELAY' || obligation.durationType === 'MANUAL_ASSESSMENT' || obligation.durationType === 'REVIEWED_BUSINESS_CALENDAR') return null;
  const unadjusted = addLegalDuration({ anchorUtc, durationType: obligation.durationType, durationValue: obligation.durationValue, specificDueAt: obligation.specificDueAt, zone: obligation.timezone });
  return adjustDeadline(unadjusted, obligation, context);
}

function clockState(dueUtc: string | null, nowUtc: string, warningHours: number, submission: SubmissionRecord | null, provisional: boolean, awaiting: boolean): ClockState {
  const state = submissionState(submission);
  if (state === 'ACKNOWLEDGED') return 'ACKNOWLEDGED';
  if (state === 'SUBMITTED_UNCONFIRMED') return 'SUBMITTED_UNCONFIRMED';
  if (awaiting) return 'AWAITING_ANCHOR';
  if (provisional) return 'PROVISIONAL';
  if (!dueUtc) return 'PROVISIONAL';
  if (isOverdue(dueUtc, nowUtc)) return 'OVERDUE';
  if (isDueSoon(dueUtc, nowUtc, warningHours)) return 'DUE_SOON';
  return 'RUNNING';
}

export function computeObligationClock(obligation: ObligationDefinition, input: ClockInput): ClockResult {
  const warningHours = input.warningHours ?? 48;
  const submission = actualSubmission(input.submissions, obligation.id);
  if (input.profile.status === 'NOT_APPLICABLE') {
    return emptyClock(obligation, input, submission, 'NOT_APPLICABLE', 'Profile was assessed as not applicable by an attributed assessment.');
  }
  let anchor = anchorInstant(obligation, input.timestampFacts, input.submissions);
  const derivation = [`Anchor source: ${anchor.provenance}.`];
  let due: ReturnType<typeof calculateDue> = null;
  let earliest: string | null = null;
  let latest: string | null = null;
  let provisionalReason: string | null = null;
  if (obligation.id === 'DORA-INITIAL-MAJOR') {
    const awareness = latestFact(input.timestampFacts, 'DORA_ICT_AWARENESS');
    const classification = latestFact(input.timestampFacts, 'DORA_MAJOR_CLASSIFICATION');
    if (awareness?.utcInstant && classification?.utcInstant) {
      const unadjusted = computeDoraInitialOuterLimit(awareness.utcInstant, classification.utcInstant);
      due = adjustDeadline(unadjusted, obligation, input.context);
      anchor = { ...anchor, fact: classification, anchorUtc: classification.utcInstant };
      derivation.push('DORA normal-path formula: within first 24h use the earlier of classification+4h and awareness+24h; otherwise classification+4h.');
    }
  } else if (anchor.anchorUtc) {
    due = calculateDue(obligation, anchor.anchorUtc, input.context);
  } else if (anchor.rangeStart && anchor.rangeEnd && obligation.durationType !== 'WITHOUT_UNDUE_DELAY' && obligation.durationType !== 'MANUAL_ASSESSMENT' && obligation.durationType !== 'REVIEWED_BUSINESS_CALENDAR') {
    const range = deadlineRangeFromAnchorRange(anchor.rangeStart, anchor.rangeEnd, { durationType: obligation.durationType, durationValue: obligation.durationValue, specificDueAt: obligation.specificDueAt, zone: obligation.timezone });
    earliest = range.earliestDueUtc;
    latest = range.latestDueUtc;
    due = adjustDeadline(range.planningDueUtc, obligation, input.context);
    provisionalReason = 'Anchor is uncertain; earliest candidate is used for planning while the range remains visible.';
    derivation.push('Anchor uncertainty range preserved; planning uses earliest candidate and does not treat it as a confirmed legal deadline.');
  }
  const unadjustedDueUtc = due?.unadjustedDueUtc ?? earliest;
  const planningDueUtc = due ? effectivePlanningDeadline(due) : earliest;
  const awaiting = !anchor.anchorUtc && !(anchor.rangeStart && anchor.rangeEnd);
  if (awaiting) provisionalReason = 'Deadline anchor is missing, unknown or disputed; clock is indeterminate pending attributed assessment.';
  if (obligation.withoutUndueDelayIndependent) derivation.push('“Without undue delay” remains an independent obligation and is not capped or erased by any outer limit.');
  if (obligation.incompleteRules.length > 0 || obligation.verificationStatus !== 'ARTICLE_VERIFIED') provisionalReason ??= 'Legal mapping is incomplete or not article-verified; result is planning support, not a final legal conclusion.';
  const disputed = anchor.fact?.confidence === 'UNKNOWN' || input.profile.status === 'REVIEW_REQUIRED';
  const state = clockState(planningDueUtc, input.context.nowUtc, warningHours, submission, provisionalReason !== null || disputed, awaiting);
  return {
    clockId: `${input.caseId}:${obligation.id}`,
    obligationId: obligation.id,
    caseId: input.caseId,
    legalEntityId: input.legalEntityId,
    applicabilityState: input.profile.status,
    triggerEvidenceIds: [],
    anchor: anchor.provenance.startsWith('actual submission') && anchor.anchorUtc ? { fact: null, semantic: obligation.anchorSemantic, confirmed: true, disputed: false, proposedMapping: true, rationale: 'Anchored to an actual recorded external submission, not a draft.' } : anchorFromFact(anchor.fact, obligation.anchorSemantic, anchor.provenance.startsWith('actual submission')),
    originalAnchorUtc: anchor.anchorUtc,
    originalDueUtc: unadjustedDueUtc,
    unadjustedDueUtc,
    adjustedDueUtc: due?.adjustedDueUtc ?? null,
    earliestCandidateDueUtc: earliest,
    latestCandidateDueUtc: latest,
    timezone: obligation.timezone,
    durationType: obligation.durationType,
    exceptions: due?.exceptions ?? [],
    policyVersion: input.context.policyVersion,
    derivation,
    provisionalReason,
    currentState: state,
    lastCalculatedAt: input.context.nowUtc,
    actualSubmission: submission,
    reviewRequired: provisionalReason !== null || input.context.manualReviewRequired || due?.reviewRequired === true || input.profile.verificationStatus !== 'ARTICLE_VERIFIED',
  };
}

function emptyClock(obligation: ObligationDefinition, input: ClockInput, submission: SubmissionRecord | null, state: ClockState, reason: string): ClockResult {
  return {
    clockId: `${input.caseId}:${obligation.id}`,
    obligationId: obligation.id,
    caseId: input.caseId,
    legalEntityId: input.legalEntityId,
    applicabilityState: input.profile.status,
    triggerEvidenceIds: [],
    anchor: anchorFromFact(null, obligation.anchorSemantic),
    originalAnchorUtc: null,
    originalDueUtc: null,
    unadjustedDueUtc: null,
    adjustedDueUtc: null,
    earliestCandidateDueUtc: null,
    latestCandidateDueUtc: null,
    timezone: obligation.timezone,
    durationType: obligation.durationType,
    exceptions: [],
    policyVersion: input.context.policyVersion,
    derivation: [reason],
    provisionalReason: reason,
    currentState: state,
    lastCalculatedAt: input.context.nowUtc,
    actualSubmission: submission,
    reviewRequired: false,
  };
}

export function computeClocks(obligations: readonly ObligationDefinition[], input: ClockInput): readonly ClockResult[] {
  if (!input.profile.enabled || input.profile.incidentTriggerStatus === 'NOT_TRIGGERED') return [];
  return obligations.map((obligation) => computeObligationClock(obligation, input));
}
