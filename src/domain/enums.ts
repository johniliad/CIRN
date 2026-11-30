export const PHASES = [
  'PREPARATION',
  'DETECTION',
  'CONTAINMENT',
  'ERADICATION',
  'RECOVERY',
  'REMEDIATION',
  'CLOSURE',
  'POST_INCIDENT_REVIEW',
  'EVIDENCE_RETENTION'
] as const;

export const PHASE_STATES = [
  'NOT_STARTED',
  'ACTIVE',
  'BLOCKED',
  'COMPLETE',
  'NOT_APPLICABLE'
] as const;

export const CASE_STATUSES = [
  'DRAFT',
  'TRIAGE',
  'ACTIVE',
  'MONITORING',
  'OPERATIONALLY_CLOSED',
  'ARCHIVED',
  'DISMISSED',
  'MERGED'
] as const;

export const ACTION_STATES = [
  'PROPOSED',
  'READY',
  'IN_PROGRESS',
  'BLOCKED',
  'COMPLETED',
  'DEFERRED',
  'NOT_APPLICABLE',
  'WAIVED',
  'CANCELLED',
  'REVALIDATION_REQUIRED'
] as const;

export const FACT_STATES = [
  'UNKNOWN',
  'ASSERTED',
  'CONFIRMED',
  'DISPUTED',
  'REFUTED',
  'SUPERSEDED'
] as const;

export const PROFILE_STATES = [
  'NOT_ASSESSED',
  'POTENTIALLY_APPLICABLE',
  'APPLICABLE',
  'NOT_APPLICABLE',
  'REVIEW_REQUIRED'
] as const;

export const CLOCK_STATES = [
  'AWAITING_ANCHOR',
  'PROVISIONAL',
  'RUNNING',
  'DUE_SOON',
  'OVERDUE',
  'SUBMITTED_UNCONFIRMED',
  'ACKNOWLEDGED',
  'NOT_APPLICABLE',
  'SUPERSEDED'
] as const;


export const TIMESTAMP_PRECISIONS = [
  'INSTANT',
  'MINUTE',
  'HOUR',
  'DAY',
  'RANGE',
  'UNKNOWN'
] as const;

export const CONFIDENCE_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'UNKNOWN'] as const;

export const SERVICE_TRACK_STATES = [
  'IDENTIFIED',
  'CONTAINMENT_PLANNED',
  'CONTAINED',
  'ERADICATION_IN_PROGRESS',
  'RECOVERY_IN_PROGRESS',
  'MONITORING',
  'ACCEPTED',
  'HANDED_OVER',
  'NOT_APPLICABLE'
] as const;

export const CASE_MODES = ['LIVE', 'TRAINING'] as const;

export const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;

export const DECISION_KINDS = [
  'DECLARATION',
  'DISMISSAL',
  'MERGE',
  'REOPEN',
  'CLOSURE',
  'SEVERITY_OVERRIDE',
  'RECOVERY_ACCEPTANCE',
  'RISK_ACCEPTANCE',
  'EMERGENCY_DEVIATION',
  'CONTAINMENT_AUTHORIZATION',
  'COMMUNICATION_APPROVAL',
  'RETENTION_OR_DISPOSITION',
  'OTHER'
] as const;

export const JOURNAL_EVENT_TYPES = [
  'CASE_CREATED',
  'ACTOR_UPSERTED',
  'TIMESTAMP_FACT_RECORDED',
  'TIMESTAMP_FACT_CORRECTED',
  'FACT_RECORDED',
  'FACT_CORRECTED',
  'PHASE_STATE_CHANGED',
  'CASE_STATUS_CHANGED',
  'INCIDENT_DETAILS_UPSERTED',
  'SERVICE_TRACK_UPSERTED',
  'DECISION_RECORDED',
  'EVIDENCE_REGISTERED',
  'CUSTODY_EVENT_RECORDED',
  'LEGAL_HOLD_RECORDED',
  'COMMUNICATION_UPSERTED',
  'CORRECTIVE_ACTION_UPSERTED',
  'ACTION_INSTANCE_UPSERTED',
  'ASSESSMENT_RECORDED',
  'ENTITY_CONTEXT_UPSERTED',
  'LEGAL_PROFILE_UPSERTED',
  'SUBMISSION_UPSERTED',
  'CLOSURE_RECORDED',
  'REOPEN_RECORDED'
] as const;

export type Phase = (typeof PHASES)[number];
export type PhaseState = (typeof PHASE_STATES)[number];
export type CaseStatus = (typeof CASE_STATUSES)[number];
export type ActionState = (typeof ACTION_STATES)[number];
export type FactState = (typeof FACT_STATES)[number];
export type ProfileState = (typeof PROFILE_STATES)[number];
export type ClockState = (typeof CLOCK_STATES)[number];
export type TimestampPrecision = (typeof TIMESTAMP_PRECISIONS)[number];
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];
export type ServiceTrackState = (typeof SERVICE_TRACK_STATES)[number];
export type CaseMode = (typeof CASE_MODES)[number];
export type JournalEventType = (typeof JOURNAL_EVENT_TYPES)[number];
export type Severity = (typeof SEVERITIES)[number];
export type DecisionKind = (typeof DECISION_KINDS)[number];
