import { PHASES } from '@/domain/enums';
import type {
  Actor,
  CaseJournalEvent,
  CaseSnapshot,
  CorrectiveAction,
  Decision,
  EvidenceRecord,
  Fact,
  IncidentCase,
  LegalHold,
  ServiceTrack,
  TimestampFact
} from '@/domain/types';

export const ids = {
  actor: '11111111-1111-4111-8111-111111111111',
  reporter: '22222222-2222-4222-8222-222222222222',
  case: '33333333-3333-4333-8333-333333333333',
  timestamp: '44444444-4444-4444-8444-444444444444',
  fact: '55555555-5555-4555-8555-555555555555',
  service: '66666666-6666-4666-8666-666666666666',
  decision: '77777777-7777-4777-8777-777777777777',
  declarationDecision: '12121212-1212-4212-8212-121212121212',
  evidence: '88888888-8888-4888-8888-888888888888',
  hold: '99999999-9999-4999-8999-999999999999',
  corrective: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  pack: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  event: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
} as const;

export function provenance() {
  return {
    recordedByActorId: ids.actor,
    attribution: 'SELF_ASSERTED' as const,
    sourceSystem: 'CIRN_TEST',
    methodologyPackId: ids.pack,
    methodologyPackVersion: '1.0.0',
    importedFromEventId: null
  };
}

export function entityBase(id: string) {
  return {
    id,
    schemaVersion: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    caseMode: 'LIVE' as const,
    provenance: provenance()
  };
}

export function makeActor(): Actor {
  return {
    ...entityBase(ids.actor),
    displayName: 'Test Responder',
    roles: ['INCIDENT_COMMANDER', 'ANALYST'],
    organizationId: null,
    contactReference: null,
    active: true
  };
}

export function makeTimestampFact(): TimestampFact {
  return {
    ...entityBase(ids.timestamp),
    caseId: ids.case,
    kind: 'FIRST_OBSERVABLE_SIGNAL',
    utcInstant: '2026-01-01T00:00:00.000Z',
    originalInput: '2026-01-01T02:00:00+02:00',
    zone: 'Europe/Athens',
    precision: 'MINUTE',
    confidence: 'HIGH',
    rangeStartUtc: null,
    rangeEndUtc: null,
    actorId: ids.actor,
    rationale: 'Initial synthetic test observation.',
    revision: 1
  };
}

export function makeIncident(): IncidentCase {
  return {
    ...entityBase(ids.case),
    organizationId: null,
    title: 'Synthetic incident',
    status: 'TRIAGE',
    primaryFocus: 'DETECTION',
    phases: PHASES.map((phase) => ({
      phase,
      state: phase === 'DETECTION' ? 'ACTIVE' as const : 'NOT_STARTED' as const,
      reason: 'Initial test state.',
      updatedAt: '2026-01-01T00:00:00.000Z',
      completionInvalidatedByEventId: null
    })),
    severityRecommendation: null,
    severityAccepted: null,
    severityOverrideReason: null,
    severityOverrideDecisionId: null,
    workingTypes: ['UNKNOWN'],
    shortObservation: 'Synthetic test observation.',
    reporterActorId: ids.reporter,
    provisionalLeadActorId: ids.actor,
    observedTimestampId: ids.timestamp,
    declaredAt: null,
    declarationDecisionId: null,
    operationallyClosedAt: null,
    archivedAt: null,
    mergedIntoCaseId: null,
    revision: 1,
    packId: ids.pack,
    packVersion: '1.0.0'
  };
}

export function makeFact(overrides: Partial<Fact> = {}): Fact {
  return {
    ...entityBase(ids.fact),
    caseId: ids.case,
    key: 'containmentPerformed',
    value: true,
    unit: null,
    status: 'CONFIRMED',
    scopeId: null,
    observation: 'Synthetic containment observation.',
    source: 'Synthetic source',
    evidenceIds: [],
    confidence: 'HIGH',
    observedAt: '2026-01-01T01:00:00.000Z',
    recordedAt: '2026-01-01T01:01:00.000Z',
    authorActorId: ids.actor,
    expiresAt: null,
    recheckAt: null,
    revision: 1,
    supersededByFactId: null,
    ...overrides
  };
}

export function makeServiceTrack(overrides: Partial<ServiceTrack> = {}): ServiceTrack {
  return {
    ...entityBase(ids.service),
    caseId: ids.case,
    serviceName: 'Email',
    serviceReference: null,
    criticality: 'CRITICAL',
    state: 'IDENTIFIED',
    containmentPosition: 'Not yet contained.',
    restorationBasis: 'Not yet assessed.',
    identityTrustAssessment: 'Unknown.',
    functionalCheckResult: 'Not tested.',
    securityControlCheckResult: 'Not tested.',
    reconciliationResult: 'Not assessed.',
    monitoringOwnerActorId: null,
    technicalAcceptanceDecisionId: null,
    businessAcceptanceDecisionId: null,
    residualRisk: 'Unknown.',
    rollbackPlan: 'Not defined.',
    escalationTriggers: [],
    ...overrides
  };
}

export function makeDecision(overrides: Partial<Decision> = {}): Decision {
  return {
    ...entityBase(ids.decision),
    caseId: ids.case,
    kind: 'CLOSURE',
    title: 'Closure decision',
    ownerActorId: ids.actor,
    approverActorId: ids.actor,
    approvalBasis: 'DELEGATED_AUTHORITY',
    scopeId: null,
    decisionAt: '2026-01-01T01:00:00.000Z',
    rationale: 'Synthetic accountable decision.',
    optionsConsidered: ['Close with monitoring'],
    expectedImpact: 'Controlled closure.',
    risks: ['Residual uncertainty'],
    supportingEvidenceIds: [],
    reviewAt: null,
    emergencyDeviation: false,
    deviationAction: null,
    deviationUrgentReason: null,
    deviationEvidenceImpact: null,
    deviationCompensatingRecords: [],
    deviationReviewDeadline: null,
    ...overrides
  };
}

export function makeEvidence(overrides: Partial<EvidenceRecord> = {}): EvidenceRecord {
  return {
    ...entityBase(ids.evidence),
    caseId: ids.case,
    title: 'Synthetic log reference',
    description: 'External repository reference.',
    classes: ['INCIDENT_MATERIAL'],
    scopeId: null,
    source: 'Synthetic source',
    sourceSystemOwner: 'Synthetic owner',
    originalOrWorkingCopy: 'ORIGINAL_REFERENCE',
    collectorActorId: ids.actor,
    collectionMethod: 'External preservation request.',
    authorityPurpose: 'Incident investigation.',
    observedAt: null,
    collectedAt: null,
    recordedAt: '2026-01-01T01:00:00.000Z',
    timezone: 'UTC',
    externalLocationReference: 'external-repository://item/1',
    sensitivity: 'INTERNAL',
    accessRestrictions: [],
    custodyOwnerActorId: ids.actor,
    preservationStatus: 'CONFIRMED_EXTERNALLY',
    sizeBytes: null,
    mimeType: null,
    hashAlgorithm: null,
    hashDigest: null,
    hashStatus: 'NOT_COMPUTED',
    volatileDataRisk: false,
    expectedExpiryAt: null,
    acquisitionLimitations: [],
    relatedActionIds: [],
    relatedDecisionIds: [],
    parentEvidenceId: null,
    ...overrides
  };
}

export function makeLegalHold(overrides: Partial<LegalHold> = {}): LegalHold {
  return {
    ...entityBase(ids.hold),
    caseId: ids.case,
    scope: 'Synthetic evidence scope',
    reason: 'Synthetic legal review',
    issuer: 'Legal',
    authority: 'Internal legal authority',
    effectiveAt: '2026-01-01T01:00:00.000Z',
    custodianNoticeAt: '2026-01-01T01:05:00.000Z',
    releaseAuthority: 'Legal',
    releasedAt: null,
    reviewEvents: [],
    active: true,
    ...overrides
  };
}

export function makeCorrectiveAction(overrides: Partial<CorrectiveAction> = {}): CorrectiveAction {
  return {
    ...entityBase(ids.corrective),
    caseId: ids.case,
    causeFinding: 'Synthetic cause',
    ownerActorId: ids.actor,
    accountableSponsorActorId: ids.actor,
    priority: 'NORMAL',
    dueAt: '2026-02-01T00:00:00.000Z',
    plannedControlChange: 'Synthetic improvement',
    resources: 'Assigned team',
    acceptanceMeasure: 'Effectiveness test passes',
    reviewerActorId: ids.actor,
    evidenceIds: [],
    state: 'IMPLEMENTED',
    implementedAt: '2026-01-02T00:00:00.000Z',
    effectivenessVerifiedAt: null,
    riskAcceptanceExpiresAt: null,
    reopenedFromActionId: null,
    ...overrides
  };
}

export function makeSnapshot(overrides: Partial<CaseSnapshot> = {}): CaseSnapshot {
  return {
    schemaVersion: 1,
    incident: makeIncident(),
    actors: [makeActor()],
    timestampFacts: [makeTimestampFact()],
    facts: [],
    serviceTracks: [],
    decisions: [],
    evidence: [],
    custodyEvents: [],
    legalHolds: [],
    communications: [],
    correctiveActions: [],
    actionInstances: [],
    assessments: [],
    entityContexts: [],
    legalProfiles: [],
    submissions: [],
    ...overrides
  };
}

export function makeJournalEvent(sequence: number, overrides: Partial<CaseJournalEvent> = {}): CaseJournalEvent {
  return {
    ...entityBase(sequence === 0 ? ids.event : `${ids.event.slice(0, -1)}${sequence % 10}`),
    caseId: ids.case,
    sequence,
    previousEventId: sequence === 0 ? null : ids.event,
    previousHash: sequence === 0 ? '' : `hash-${sequence - 1}`,
    hash: `hash-${sequence}`,
    eventType: 'CASE_CREATED',
    actorId: ids.actor,
    occurredAt: '2026-01-01T00:00:00.000Z',
    recordedAt: '2026-01-01T00:00:00.000Z',
    supersedesEventId: null,
    payload: {},
    ...overrides
  };
}
