import type {
  CaseMode,
  CaseStatus,
  ConfidenceLevel,
  DecisionKind,
  FactState,
  JournalEventType,
  Phase,
  PhaseState,
  ServiceTrackState,
  Severity,
  TimestampPrecision,
  ActionState
} from '@/domain/enums';
import type { EntityContext, LegalProfile, SubmissionRecord } from '@/domain/legalTypes';

export type ProvenanceAttribution = 'SELF_ASSERTED' | 'SERVER_AUTHENTICATED' | 'IMPORTED' | 'SYSTEM_DERIVED';

export type Provenance = {
  readonly recordedByActorId: string;
  readonly attribution: ProvenanceAttribution;
  readonly sourceSystem: string;
  readonly methodologyPackId: string | null;
  readonly methodologyPackVersion: string | null;
  readonly importedFromEventId: string | null;
};

export type EntityBase = {
  readonly id: string;
  readonly schemaVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly caseMode: CaseMode;
  readonly provenance: Provenance;
};

export type Role = 'INCIDENT_COMMANDER' | 'DEPUTY_COMMANDER' | 'TECHNICAL_LEAD' | 'ANALYST' | 'EVIDENCE_CUSTODIAN' | 'SYSTEM_OWNER' | 'BUSINESS_OWNER' | 'IDENTITY_LEAD' | 'NETWORK_LEAD' | 'CLOUD_LEAD' | 'LEGAL' | 'PRIVACY_LEAD' | 'REGULATORY_OWNER' | 'COMMUNICATIONS' | 'CONTINUITY_LEAD' | 'EXECUTIVE_APPROVER' | 'SUPPLIER_LIAISON' | 'SCRIBE' | 'REVIEWER' | 'OBSERVER';

export type Actor = EntityBase & {
  readonly displayName: string;
  readonly roles: readonly Role[];
  readonly organizationId: string | null;
  readonly contactReference: string | null;
  readonly active: boolean;
};

export type TimestampFact = EntityBase & {
  readonly caseId: string | null;
  readonly kind: string;
  readonly utcInstant: string | null;
  readonly originalInput: string;
  readonly zone: string;
  readonly precision: TimestampPrecision;
  readonly confidence: ConfidenceLevel;
  readonly rangeStartUtc: string | null;
  readonly rangeEndUtc: string | null;
  readonly actorId: string;
  readonly rationale: string;
  readonly revision: number;
};

export type FactValue = string | number | boolean | null;

export type Fact = EntityBase & {
  readonly caseId: string;
  readonly key: string;
  readonly value: FactValue;
  readonly unit: string | null;
  readonly status: FactState;
  readonly scopeId: string | null;
  readonly observation: string;
  readonly source: string;
  readonly evidenceIds: readonly string[];
  readonly confidence: ConfidenceLevel;
  readonly observedAt: string | null;
  readonly recordedAt: string;
  readonly authorActorId: string;
  readonly expiresAt: string | null;
  readonly recheckAt: string | null;
  readonly revision: number;
  readonly supersededByFactId: string | null;
};

export type ServiceTrack = EntityBase & {
  readonly caseId: string;
  readonly serviceName: string;
  readonly serviceReference: string | null;
  readonly criticality: 'CRITICAL' | 'HIGH' | 'NORMAL' | 'LOW' | 'UNKNOWN';
  readonly state: ServiceTrackState;
  readonly containmentPosition: string;
  readonly restorationBasis: string;
  readonly identityTrustAssessment: string;
  readonly functionalCheckResult: string;
  readonly securityControlCheckResult: string;
  readonly reconciliationResult: string;
  readonly monitoringOwnerActorId: string | null;
  readonly technicalAcceptanceDecisionId: string | null;
  readonly businessAcceptanceDecisionId: string | null;
  readonly residualRisk: string;
  readonly rollbackPlan: string;
  readonly escalationTriggers: readonly string[];
};

export type Decision = EntityBase & {
  readonly caseId: string;
  readonly kind: DecisionKind;
  readonly title: string;
  readonly ownerActorId: string;
  readonly approverActorId: string | null;
  readonly approvalBasis: 'DELEGATED_AUTHORITY' | 'EXECUTIVE_APPROVAL' | 'EMERGENCY_DEVIATION' | 'SELF_ASSERTED_LOCAL' | 'NOT_APPROVED';
  readonly scopeId: string | null;
  readonly decisionAt: string;
  readonly rationale: string;
  readonly optionsConsidered: readonly string[];
  readonly expectedImpact: string;
  readonly risks: readonly string[];
  readonly supportingEvidenceIds: readonly string[];
  readonly reviewAt: string | null;
  readonly emergencyDeviation: boolean;
  readonly deviationAction: string | null;
  readonly deviationUrgentReason: string | null;
  readonly deviationEvidenceImpact: string | null;
  readonly deviationCompensatingRecords: readonly string[];
  readonly deviationReviewDeadline: string | null;
};

export type EvidenceClass = 'INCIDENT_MATERIAL' | 'INVESTIGATIVE_MATERIAL' | 'ACTION_PROOF' | 'DECISION_BASIS' | 'COMMUNICATION_RECORD' | 'SUBMISSION_RECORD' | 'REGULATORY_ASSESSMENT';

export type PreservationStatus = 'NOT_REQUESTED' | 'REQUESTED' | 'CONFIRMED_EXTERNALLY' | 'INDEPENDENTLY_VERIFIED' | 'FAILED' | 'UNKNOWN';

export type EvidenceRecord = EntityBase & {
  readonly caseId: string;
  readonly title: string;
  readonly description: string;
  readonly classes: readonly EvidenceClass[];
  readonly scopeId: string | null;
  readonly source: string;
  readonly sourceSystemOwner: string;
  readonly originalOrWorkingCopy: 'ORIGINAL_REFERENCE' | 'WORKING_COPY' | 'DERIVATIVE' | 'UNKNOWN';
  readonly collectorActorId: string;
  readonly collectionMethod: string;
  readonly authorityPurpose: string;
  readonly observedAt: string | null;
  readonly collectedAt: string | null;
  readonly recordedAt: string;
  readonly timezone: string;
  readonly externalLocationReference: string;
  readonly sensitivity: 'LOW' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED' | 'UNKNOWN';
  readonly accessRestrictions: readonly string[];
  readonly custodyOwnerActorId: string;
  readonly preservationStatus: PreservationStatus;
  readonly sizeBytes: number | null;
  readonly mimeType: string | null;
  readonly hashAlgorithm: string | null;
  readonly hashDigest: string | null;
  readonly hashStatus: 'NOT_COMPUTED' | 'COMPUTED' | 'VERIFIED' | 'MISMATCH' | 'UNKNOWN';
  readonly volatileDataRisk: boolean;
  readonly expectedExpiryAt: string | null;
  readonly acquisitionLimitations: readonly string[];
  readonly relatedActionIds: readonly string[];
  readonly relatedDecisionIds: readonly string[];
  readonly parentEvidenceId: string | null;
};

export type CustodyEventType = 'REGISTERED' | 'TRANSFERRED' | 'ACCESSED' | 'VERIFIED' | 'COPIED' | 'EXPORTED' | 'DISPOSAL_REVIEWED' | 'DISPOSITION_RECORDED' | 'CORRECTED';

export type CustodyEvent = EntityBase & {
  readonly caseId: string;
  readonly evidenceId: string;
  readonly eventType: CustodyEventType;
  readonly fromCustodianActorId: string | null;
  readonly toCustodianActorId: string | null;
  readonly transferAt: string;
  readonly purpose: string;
  readonly locationReference: string;
  readonly sealReference: string | null;
  readonly hashVerificationStatus: 'NOT_COMPUTED' | 'MATCHED' | 'MISMATCH' | 'NOT_APPLICABLE' | 'UNKNOWN';
  readonly actorId: string;
  readonly acknowledgment: string;
  readonly correctsCustodyEventId: string | null;
};

export type LegalHold = EntityBase & {
  readonly caseId: string;
  readonly scope: string;
  readonly reason: string;
  readonly issuer: string;
  readonly authority: string;
  readonly effectiveAt: string;
  readonly custodianNoticeAt: string | null;
  readonly releaseAuthority: string;
  readonly releasedAt: string | null;
  readonly reviewEvents: readonly string[];
  readonly active: boolean;
};

export type Communication = EntityBase & {
  readonly caseId: string;
  readonly audience: string;
  readonly purpose: string;
  readonly sensitivityLabel: string;
  readonly ownerActorId: string;
  readonly factualContent: string;
  readonly uncertainties: readonly string[];
  readonly approvalDecisionId: string | null;
  readonly internalTargetAt: string | null;
  readonly externalObligationId: string | null;
  readonly channel: string;
  readonly draftVersion: string;
  readonly sentAt: string | null;
  readonly sender: string | null;
  readonly recipientReference: string | null;
  readonly deliveryStatus: 'DRAFT' | 'APPROVED' | 'SENT_UNCONFIRMED' | 'ACKNOWLEDGED' | 'FAILED' | 'NOT_APPLICABLE';
};

export type CorrectiveAction = EntityBase & {
  readonly caseId: string;
  readonly causeFinding: string;
  readonly ownerActorId: string;
  readonly accountableSponsorActorId: string;
  readonly priority: 'IMMEDIATE' | 'HIGH' | 'NORMAL' | 'LOW';
  readonly dueAt: string;
  readonly plannedControlChange: string;
  readonly resources: string;
  readonly acceptanceMeasure: string;
  readonly reviewerActorId: string | null;
  readonly evidenceIds: readonly string[];
  readonly state: 'PROPOSED' | 'ACCEPTED' | 'IN_PROGRESS' | 'IMPLEMENTED' | 'EFFECTIVENESS_VERIFIED' | 'EFFECTIVENESS_FAILED' | 'RISK_ACCEPTED' | 'CANCELLED';
  readonly implementedAt: string | null;
  readonly effectivenessVerifiedAt: string | null;
  readonly riskAcceptanceExpiresAt: string | null;
  readonly reopenedFromActionId: string | null;
};

export type ActionInstance = EntityBase & {
  readonly caseId: string;
  readonly actionDefinitionId: string;
  readonly scopeId: string;
  readonly occurrenceKey: string;
  readonly packVersion: string;
  readonly state: ActionState;
  readonly ownerActorId: string | null;
  readonly proposedAt: string;
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  readonly completionResult: string | null;
  readonly completionEvidenceIds: readonly string[];
  readonly completionDecisionId: string | null;
  readonly deferredReason: string | null;
  readonly deferredReviewAt: string | null;
  readonly waiverDecisionId: string | null;
  readonly revalidationReason: string | null;
};

export type PhaseProgress = {
  readonly phase: Phase;
  readonly state: PhaseState;
  readonly reason: string;
  readonly updatedAt: string;
  readonly completionInvalidatedByEventId: string | null;
};

export type IncidentCase = EntityBase & {
  readonly organizationId: string | null;
  readonly title: string;
  readonly status: CaseStatus;
  readonly primaryFocus: Phase;
  readonly phases: readonly PhaseProgress[];
  readonly severityRecommendation: Severity | null;
  readonly severityAccepted: Severity | null;
  readonly severityOverrideReason: string | null;
  readonly severityOverrideDecisionId: string | null;
  readonly workingTypes: readonly string[];
  readonly shortObservation: string;
  readonly reporterActorId: string;
  readonly provisionalLeadActorId: string | null;
  readonly observedTimestampId: string;
  readonly declaredAt: string | null;
  readonly declarationDecisionId: string | null;
  readonly operationallyClosedAt: string | null;
  readonly archivedAt: string | null;
  readonly mergedIntoCaseId: string | null;
  readonly revision: number;
  readonly packId: string;
  readonly packVersion: string;
};

export type AssessmentResult = EntityBase & {
  readonly caseId: string;
  readonly kind: string;
  readonly subjectId: string | null;
  readonly outcome: string;
  readonly unknowns: readonly string[];
  readonly inputFactIds: readonly string[];
  readonly assessorActorId: string;
  readonly assessedAt: string;
  readonly reviewAt: string | null;
  readonly methodologyPackVersion: string;
};

export type CaseSnapshot = {
  readonly schemaVersion: number;
  readonly incident: IncidentCase;
  readonly actors: readonly Actor[];
  readonly timestampFacts: readonly TimestampFact[];
  readonly facts: readonly Fact[];
  readonly serviceTracks: readonly ServiceTrack[];
  readonly decisions: readonly Decision[];
  readonly evidence: readonly EvidenceRecord[];
  readonly custodyEvents: readonly CustodyEvent[];
  readonly legalHolds: readonly LegalHold[];
  readonly communications: readonly Communication[];
  readonly correctiveActions: readonly CorrectiveAction[];
  readonly actionInstances: readonly ActionInstance[];
  readonly assessments: readonly AssessmentResult[];
  readonly entityContexts: readonly EntityContext[];
  readonly legalProfiles: readonly LegalProfile[];
  readonly submissions: readonly SubmissionRecord[];
};

export type CaseJournalEventType = JournalEventType;

export type CaseJournalEvent = EntityBase & {
  readonly caseId: string;
  readonly sequence: number;
  readonly previousEventId: string | null;
  readonly previousHash: string;
  readonly hash: string;
  readonly eventType: CaseJournalEventType;
  readonly actorId: string;
  readonly occurredAt: string;
  readonly recordedAt: string;
  readonly supersedesEventId: string | null;
  readonly payload: Readonly<Record<string, unknown>>;
};
