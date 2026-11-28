import { z } from 'zod';
import { JOURNAL_EVENT_TYPES } from '@/domain/enums';
import {
  actorSchema,
  boundedLongArraySchema,
  boundedShortArraySchema,
  caseStatusSchema,
  confidenceSchema,
  decisionKindSchema,
  entityBaseShape,
  factStateSchema,
  factValueSchema,
  idArraySchema,
  idSchema,
  instantSchema,
  longTextSchema,
  nullableInstantSchema,
  optionalLongTextSchema,
  optionalShortTextSchema,
  phaseSchema,
  phaseStateSchema,
  serviceTrackStateSchema,
  severitySchema,
  shortTextSchema,
  timestampFactSchema,
  versionSchema,
  zoneSchema
} from '@/domain/schemaPrimitives';

export { actorSchema, timestampFactSchema };

export const factSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  key: shortTextSchema,
  value: factValueSchema,
  unit: optionalShortTextSchema,
  status: factStateSchema,
  scopeId: idSchema.nullable(),
  observation: longTextSchema,
  source: shortTextSchema,
  evidenceIds: idArraySchema,
  confidence: confidenceSchema,
  observedAt: nullableInstantSchema,
  recordedAt: instantSchema,
  authorActorId: idSchema,
  expiresAt: nullableInstantSchema,
  recheckAt: nullableInstantSchema,
  revision: z.number().int().min(0).max(1_000_000),
  supersededByFactId: idSchema.nullable()
}).strict();

export const phaseProgressSchema = z.object({
  phase: phaseSchema,
  state: phaseStateSchema,
  reason: longTextSchema,
  updatedAt: instantSchema,
  completionInvalidatedByEventId: idSchema.nullable()
}).strict();

export const incidentCaseSchema = z.object({
  ...entityBaseShape,
  organizationId: idSchema.nullable(),
  title: shortTextSchema,
  status: caseStatusSchema,
  primaryFocus: phaseSchema,
  phases: z.array(phaseProgressSchema).min(1).max(20),
  severityRecommendation: severitySchema.nullable(),
  severityAccepted: severitySchema.nullable(),
  severityOverrideReason: optionalLongTextSchema,
  severityOverrideDecisionId: idSchema.nullable(),
  workingTypes: boundedShortArraySchema,
  shortObservation: longTextSchema,
  reporterActorId: idSchema,
  provisionalLeadActorId: idSchema.nullable(),
  observedTimestampId: idSchema,
  declaredAt: nullableInstantSchema,
  declarationDecisionId: idSchema.nullable(),
  operationallyClosedAt: nullableInstantSchema,
  archivedAt: nullableInstantSchema,
  mergedIntoCaseId: idSchema.nullable(),
  revision: z.number().int().min(0).max(1_000_000),
  packId: idSchema,
  packVersion: versionSchema
}).strict();

export const serviceTrackSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  serviceName: shortTextSchema,
  serviceReference: optionalShortTextSchema,
  criticality: z.enum(['CRITICAL', 'HIGH', 'NORMAL', 'LOW', 'UNKNOWN']),
  state: serviceTrackStateSchema,
  containmentPosition: longTextSchema,
  restorationBasis: longTextSchema,
  identityTrustAssessment: longTextSchema,
  functionalCheckResult: longTextSchema,
  securityControlCheckResult: longTextSchema,
  reconciliationResult: longTextSchema,
  monitoringOwnerActorId: idSchema.nullable(),
  technicalAcceptanceDecisionId: idSchema.nullable(),
  businessAcceptanceDecisionId: idSchema.nullable(),
  residualRisk: longTextSchema,
  rollbackPlan: longTextSchema,
  escalationTriggers: boundedLongArraySchema
}).strict();

export const decisionSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  kind: decisionKindSchema,
  title: shortTextSchema,
  ownerActorId: idSchema,
  approverActorId: idSchema.nullable(),
  approvalBasis: z.enum(['DELEGATED_AUTHORITY', 'EXECUTIVE_APPROVAL', 'EMERGENCY_DEVIATION', 'SELF_ASSERTED_LOCAL', 'NOT_APPROVED']),
  scopeId: idSchema.nullable(),
  decisionAt: instantSchema,
  rationale: longTextSchema,
  optionsConsidered: boundedLongArraySchema,
  expectedImpact: longTextSchema,
  risks: boundedLongArraySchema,
  supportingEvidenceIds: idArraySchema,
  reviewAt: nullableInstantSchema,
  emergencyDeviation: z.boolean(),
  deviationAction: optionalLongTextSchema,
  deviationUrgentReason: optionalLongTextSchema,
  deviationEvidenceImpact: optionalLongTextSchema,
  deviationCompensatingRecords: boundedLongArraySchema,
  deviationReviewDeadline: nullableInstantSchema
}).strict();

export const evidenceSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  title: shortTextSchema,
  description: longTextSchema,
  classes: z.array(z.enum(['INCIDENT_MATERIAL', 'INVESTIGATIVE_MATERIAL', 'ACTION_PROOF', 'DECISION_BASIS', 'COMMUNICATION_RECORD', 'SUBMISSION_RECORD', 'REGULATORY_ASSESSMENT'])).min(1).max(10),
  scopeId: idSchema.nullable(),
  source: shortTextSchema,
  sourceSystemOwner: shortTextSchema,
  originalOrWorkingCopy: z.enum(['ORIGINAL_REFERENCE', 'WORKING_COPY', 'DERIVATIVE', 'UNKNOWN']),
  collectorActorId: idSchema,
  collectionMethod: longTextSchema,
  authorityPurpose: longTextSchema,
  observedAt: nullableInstantSchema,
  collectedAt: nullableInstantSchema,
  recordedAt: instantSchema,
  timezone: zoneSchema,
  externalLocationReference: longTextSchema,
  sensitivity: z.enum(['LOW', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED', 'UNKNOWN']),
  accessRestrictions: boundedShortArraySchema,
  custodyOwnerActorId: idSchema,
  preservationStatus: z.enum(['NOT_REQUESTED', 'REQUESTED', 'CONFIRMED_EXTERNALLY', 'INDEPENDENTLY_VERIFIED', 'FAILED', 'UNKNOWN']),
  sizeBytes: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable(),
  mimeType: optionalShortTextSchema,
  hashAlgorithm: optionalShortTextSchema,
  hashDigest: optionalShortTextSchema,
  hashStatus: z.enum(['NOT_COMPUTED', 'COMPUTED', 'VERIFIED', 'MISMATCH', 'UNKNOWN']),
  volatileDataRisk: z.boolean(),
  expectedExpiryAt: nullableInstantSchema,
  acquisitionLimitations: boundedLongArraySchema,
  relatedActionIds: boundedShortArraySchema,
  relatedDecisionIds: idArraySchema,
  parentEvidenceId: idSchema.nullable()
}).strict();

export const custodyEventSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  evidenceId: idSchema,
  eventType: z.enum(['REGISTERED', 'TRANSFERRED', 'ACCESSED', 'VERIFIED', 'COPIED', 'EXPORTED', 'DISPOSAL_REVIEWED', 'DISPOSITION_RECORDED', 'CORRECTED']),
  fromCustodianActorId: idSchema.nullable(),
  toCustodianActorId: idSchema.nullable(),
  transferAt: instantSchema,
  purpose: longTextSchema,
  locationReference: longTextSchema,
  sealReference: optionalShortTextSchema,
  hashVerificationStatus: z.enum(['NOT_COMPUTED', 'MATCHED', 'MISMATCH', 'NOT_APPLICABLE', 'UNKNOWN']),
  actorId: idSchema,
  acknowledgment: longTextSchema,
  correctsCustodyEventId: idSchema.nullable()
}).strict();

export const legalHoldSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  scope: longTextSchema,
  reason: longTextSchema,
  issuer: shortTextSchema,
  authority: longTextSchema,
  effectiveAt: instantSchema,
  custodianNoticeAt: nullableInstantSchema,
  releaseAuthority: shortTextSchema,
  releasedAt: nullableInstantSchema,
  reviewEvents: boundedLongArraySchema,
  active: z.boolean()
}).strict();

export const communicationSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  audience: shortTextSchema,
  purpose: longTextSchema,
  sensitivityLabel: shortTextSchema,
  ownerActorId: idSchema,
  factualContent: longTextSchema,
  uncertainties: boundedLongArraySchema,
  approvalDecisionId: idSchema.nullable(),
  internalTargetAt: nullableInstantSchema,
  externalObligationId: idSchema.nullable(),
  channel: shortTextSchema,
  draftVersion: versionSchema,
  sentAt: nullableInstantSchema,
  sender: optionalShortTextSchema,
  recipientReference: optionalShortTextSchema,
  deliveryStatus: z.enum(['DRAFT', 'APPROVED', 'SENT_UNCONFIRMED', 'ACKNOWLEDGED', 'FAILED', 'NOT_APPLICABLE'])
}).strict();

export const correctiveActionSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  causeFinding: longTextSchema,
  ownerActorId: idSchema,
  accountableSponsorActorId: idSchema,
  priority: z.enum(['IMMEDIATE', 'HIGH', 'NORMAL', 'LOW']),
  dueAt: instantSchema,
  plannedControlChange: longTextSchema,
  resources: longTextSchema,
  acceptanceMeasure: longTextSchema,
  reviewerActorId: idSchema.nullable(),
  evidenceIds: idArraySchema,
  state: z.enum(['PROPOSED', 'ACCEPTED', 'IN_PROGRESS', 'IMPLEMENTED', 'EFFECTIVENESS_VERIFIED', 'EFFECTIVENESS_FAILED', 'RISK_ACCEPTED', 'CANCELLED']),
  implementedAt: nullableInstantSchema,
  effectivenessVerifiedAt: nullableInstantSchema,
  riskAcceptanceExpiresAt: nullableInstantSchema,
  reopenedFromActionId: idSchema.nullable()
}).strict();

export const actionInstanceSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  actionDefinitionId: shortTextSchema,
  scopeId: idSchema,
  occurrenceKey: shortTextSchema,
  packVersion: versionSchema,
  state: z.enum(['PROPOSED', 'READY', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED', 'DEFERRED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED', 'REVALIDATION_REQUIRED']),
  ownerActorId: idSchema.nullable(),
  proposedAt: instantSchema,
  startedAt: nullableInstantSchema,
  completedAt: nullableInstantSchema,
  completionResult: optionalLongTextSchema,
  completionEvidenceIds: idArraySchema,
  completionDecisionId: idSchema.nullable(),
  deferredReason: optionalLongTextSchema,
  deferredReviewAt: nullableInstantSchema,
  waiverDecisionId: idSchema.nullable(),
  revalidationReason: optionalLongTextSchema
}).strict();

export const assessmentResultSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  kind: shortTextSchema,
  subjectId: idSchema.nullable(),
  outcome: longTextSchema,
  unknowns: boundedLongArraySchema,
  inputFactIds: idArraySchema,
  assessorActorId: idSchema,
  assessedAt: instantSchema,
  reviewAt: nullableInstantSchema,
  methodologyPackVersion: versionSchema
}).strict();

export const journalEventSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema,
  sequence: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  previousEventId: idSchema.nullable(),
  previousHash: z.string().trim().max(256),
  hash: z.string().trim().min(1).max(256),
  eventType: z.enum(JOURNAL_EVENT_TYPES),
  actorId: idSchema,
  occurredAt: instantSchema,
  recordedAt: instantSchema,
  supersedesEventId: idSchema.nullable(),
  payload: z.record(z.string(), z.unknown())
}).strict();
