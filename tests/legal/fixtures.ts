import type { EntityContext, LegalProfile, SubmissionRecord, ClockComputationContext } from '@/domain/legalTypes';
import type { TimestampFact } from '@/domain/types';

export const legalIds = {
  actor: '11111111-1111-4111-8111-111111111111',
  organization: '22222222-2222-4222-8222-222222222222',
  entity: '33333333-3333-4333-8333-333333333333',
  profile: '44444444-4444-4444-8444-444444444444',
  timestamp: '55555555-5555-4555-8555-555555555555',
  submission: '66666666-6666-4666-8666-666666666666',
} as const;

export function base(id: string) {
  return {
    id,
    schemaVersion: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    caseMode: 'LIVE' as const,
    provenance: {
      recordedByActorId: legalIds.actor,
      attribution: 'SELF_ASSERTED' as const,
      sourceSystem: 'CIRN_LEGAL_TEST',
      methodologyPackId: null,
      methodologyPackVersion: null,
      importedFromEventId: null,
    },
  };
}

export function entityContext(roles: EntityContext['regulatedRoles'], overrides: Partial<EntityContext> = {}): EntityContext {
  return {
    ...base(legalIds.entity),
    organizationId: legalIds.organization,
    legalEntityName: 'Synthetic Legal Entity',
    establishmentCountries: ['GR'],
    serviceCountries: ['GR'],
    sectors: ['digital services'],
    services: ['cloud'],
    regulatedRoles: roles,
    sizeClass: 'LARGE',
    exemptionsClaimed: [],
    supervisoryRelationships: [],
    contracts: [],
    assessorActorId: legalIds.actor,
    assessedAt: '2026-01-01T00:00:00.000Z',
    sources: ['S10'],
    notes: 'Synthetic assessment context.',
    ...overrides,
  };
}

export function legalProfile(overrides: Partial<LegalProfile> = {}): LegalProfile {
  return {
    ...base(legalIds.profile),
    profileKey: 'NIS2',
    name: 'NIS2 baseline reporting',
    jurisdiction: 'EU',
    entityContextId: legalIds.entity,
    status: 'POTENTIALLY_APPLICABLE',
    incidentTriggerStatus: 'TRIGGERED',
    verificationStatus: 'PARTIALLY_VERIFIED',
    assessorActorId: legalIds.actor,
    assessedAt: '2026-01-01T00:00:00.000Z',
    reviewAt: null,
    sourceIds: ['S10'],
    unresolvedQuestions: [],
    enabled: true,
    ...overrides,
  };
}

export function timestampFact(kind: string, utcInstant: string | null, revision = 1, overrides: Partial<TimestampFact> = {}): TimestampFact {
  return {
    ...base(legalIds.timestamp),
    caseId: null,
    kind,
    utcInstant,
    originalInput: utcInstant ?? 'unknown',
    zone: 'UTC',
    precision: utcInstant ? 'MINUTE' : 'UNKNOWN',
    confidence: utcInstant ? 'HIGH' : 'UNKNOWN',
    rangeStartUtc: null,
    rangeEndUtc: null,
    actorId: legalIds.actor,
    rationale: 'Synthetic attributed legal-test timestamp.',
    revision,
    ...overrides,
  };
}

export function submission(obligationId: string, submittedAt: string | null, idSuffix = '1'): SubmissionRecord {
  const id = `${legalIds.submission.slice(0, -1)}${idSuffix}`;
  return {
    ...base(id),
    caseId: '77777777-7777-4777-8777-777777777777',
    obligationId,
    contentVersion: '1',
    channel: 'verified portal',
    submittedAt,
    sender: submittedAt ? 'regulatory owner' : null,
    recipientReference: submittedAt ? 'authority reference' : null,
    receiptReceivedAt: null,
    receiptReference: null,
    acknowledgementMeaning: 'NOT_RECEIVED',
    followUpRequired: false,
    notes: 'Synthetic submission record.',
  };
}

export function clockContext(nowUtc = '2026-01-02T00:00:00.000Z'): ClockComputationContext {
  return { nowUtc, holidayCalendars: [], policyVersion: 'legal-test-1', manualReviewRequired: false };
}
