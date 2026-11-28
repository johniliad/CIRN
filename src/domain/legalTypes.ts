import type { ClockState, ProfileState } from '@/domain/enums';
import type { EntityBase, TimestampFact } from '@/domain/types';

export type LegalDurationType = 'ELAPSED_HOURS' | 'ELAPSED_DAYS' | 'CALENDAR_MONTHS' | 'SPECIFIC_INSTANT' | 'WITHOUT_UNDUE_DELAY' | 'REVIEWED_BUSINESS_CALENDAR' | 'MANUAL_ASSESSMENT';
export type LegalObligationKind = 'STATUTORY' | 'REGULATOR_INSTRUCTION' | 'CONTRACTUAL' | 'INTERNAL_TARGET' | 'ORGANIZATION_CONFIGURED';
export type LegalVerificationStatus = 'UNVERIFIED' | 'PARTIALLY_VERIFIED' | 'ARTICLE_VERIFIED' | 'REVIEW_REQUIRED' | 'NOT_CLAIMED';
export type LegalEntityRole = 'CONTROLLER' | 'PROCESSOR' | 'MANUFACTURER' | 'DIGITAL_PROVIDER' | 'FINANCIAL_ENTITY' | 'NIS2_ENTITY' | 'CUSTOM';

export type EntityContext = EntityBase & {
  readonly organizationId: string;
  readonly legalEntityName: string;
  readonly establishmentCountries: readonly string[];
  readonly serviceCountries: readonly string[];
  readonly sectors: readonly string[];
  readonly services: readonly string[];
  readonly regulatedRoles: readonly LegalEntityRole[];
  readonly sizeClass: 'MICRO' | 'SMALL' | 'MEDIUM' | 'LARGE' | 'UNKNOWN';
  readonly exemptionsClaimed: readonly string[];
  readonly supervisoryRelationships: readonly string[];
  readonly contracts: readonly string[];
  readonly assessorActorId: string | null;
  readonly assessedAt: string | null;
  readonly sources: readonly string[];
  readonly notes: string;
};

export type LegalProfile = EntityBase & {
  readonly profileKey: string;
  readonly name: string;
  readonly jurisdiction: string;
  readonly entityContextId: string;
  readonly status: ProfileState;
  readonly incidentTriggerStatus: 'NOT_ASSESSED' | 'POSSIBLE' | 'TRIGGERED' | 'NOT_TRIGGERED' | 'REVIEW_REQUIRED';
  readonly verificationStatus: LegalVerificationStatus;
  readonly assessorActorId: string | null;
  readonly assessedAt: string | null;
  readonly reviewAt: string | null;
  readonly sourceIds: readonly string[];
  readonly unresolvedQuestions: readonly string[];
  readonly enabled: boolean;
};

export type DeadlineAnchor = {
  readonly fact: TimestampFact | null;
  readonly semantic: string;
  readonly confirmed: boolean;
  readonly disputed: boolean;
  readonly proposedMapping: boolean;
  readonly rationale: string;
};

export type HolidayCalendar = {
  readonly id: string;
  readonly version: string;
  readonly zone: string;
  readonly holidays: readonly string[];
  readonly nonworkingWeekdays: readonly number[];
  readonly reviewedRuleIds: readonly string[];
  readonly sourceReference: string;
  readonly reviewedBy: string | null;
  readonly reviewedAt: string | null;
};

export type ObligationDefinition = {
  readonly id: string;
  readonly profileKey: string;
  readonly kind: LegalObligationKind;
  readonly name: string;
  readonly sourceReference: string;
  readonly sourceVersion: string;
  readonly verificationStatus: LegalVerificationStatus;
  readonly triggerPredicateDescription: string;
  readonly anchorSemantic: string;
  readonly durationType: LegalDurationType;
  readonly durationValue: number | null;
  readonly specificDueAt: string | null;
  readonly recipient: string;
  readonly timezone: string;
  readonly requiredFields: readonly string[];
  readonly approverRole: string | null;
  readonly holidayCalendarId: string | null;
  readonly businessDayRuleId: string | null;
  readonly organizationConfigured: boolean;
  readonly withoutUndueDelayIndependent: boolean;
  readonly incompleteRules: readonly string[];
};

export type SubmissionRecord = EntityBase & {
  readonly caseId: string;
  readonly obligationId: string;
  readonly contentVersion: string;
  readonly channel: string;
  readonly submittedAt: string | null;
  readonly sender: string | null;
  readonly recipientReference: string | null;
  readonly receiptReceivedAt: string | null;
  readonly receiptReference: string | null;
  readonly acknowledgementMeaning: 'RECEIPT_ONLY' | 'ACKNOWLEDGED' | 'UNKNOWN' | 'NOT_RECEIVED';
  readonly followUpRequired: boolean;
  readonly notes: string;
};

export type ClockRevision = EntityBase & {
  readonly caseId: string;
  readonly clockId: string;
  readonly revision: number;
  readonly actorId: string;
  readonly reason: string;
  readonly previousAnchorFactId: string | null;
  readonly newAnchorFactId: string | null;
  readonly previousDueUtc: string | null;
  readonly newDueUtc: string | null;
  readonly createdOverdueHistory: boolean;
};

export type ClockResult = {
  readonly clockId: string;
  readonly obligationId: string;
  readonly caseId: string;
  readonly legalEntityId: string;
  readonly applicabilityState: ProfileState;
  readonly triggerEvidenceIds: readonly string[];
  readonly anchor: DeadlineAnchor;
  readonly originalAnchorUtc: string | null;
  readonly originalDueUtc: string | null;
  readonly unadjustedDueUtc: string | null;
  readonly adjustedDueUtc: string | null;
  readonly earliestCandidateDueUtc: string | null;
  readonly latestCandidateDueUtc: string | null;
  readonly timezone: string;
  readonly durationType: LegalDurationType;
  readonly exceptions: readonly string[];
  readonly policyVersion: string;
  readonly derivation: readonly string[];
  readonly provisionalReason: string | null;
  readonly currentState: ClockState;
  readonly lastCalculatedAt: string;
  readonly actualSubmission: SubmissionRecord | null;
  readonly reviewRequired: boolean;
};

export type LegalAssessment = EntityBase & {
  readonly caseId: string;
  readonly profileId: string;
  readonly obligationIds: readonly string[];
  readonly assessorActorId: string;
  readonly assessedAt: string;
  readonly outcome: 'ASSESSMENT_REQUIRED' | 'POTENTIALLY_APPLICABLE' | 'APPLICABLE' | 'NOT_APPLICABLE' | 'DISPUTED';
  readonly rationale: string;
  readonly inputFactIds: readonly string[];
  readonly sourceVersions: readonly string[];
  readonly unresolvedQuestions: readonly string[];
  readonly reviewAt: string | null;
  readonly importedExternalAssessment: boolean;
};

export type CustomObligationInput = {
  readonly sourceReference: string;
  readonly applicableOrganization: string;
  readonly trigger: string;
  readonly anchor: string;
  readonly timeBasis: LegalDurationType;
  readonly durationValue?: number | null | undefined;
  readonly specificDueAt?: string | null | undefined;
  readonly recipient: string;
  readonly timezone: string;
  readonly requiredFields: readonly string[];
  readonly approver: string | null;
  readonly verificationState: LegalVerificationStatus;
};

export type ClockComputationContext = {
  readonly nowUtc: string;
  readonly holidayCalendars: readonly HolidayCalendar[];
  readonly policyVersion: string;
  readonly manualReviewRequired: boolean;
};
