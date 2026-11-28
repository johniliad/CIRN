import { describe, expect, it } from 'vitest';
import { actionDefinitionSchema, legalProfileSchema, parseAction, parseCase, predicateSchema, timestampFactSchema } from '@/domain/schemas';
import { entityBase, ids, makeIncident, makeTimestampFact, provenance } from './fixtures';

function validAction() {
  return {
    id: 'D01',
    version: '1.0.0',
    title: 'Record initial signal faithfully',
    phase: 'DETECTION',
    scenarios: ['GENERAL'],
    ownerRole: 'ANALYST',
    urgency: 'HIGH',
    recommendationStrength: 'STRONGLY_RECOMMENDED',
    obligationBasis: ['CIRN_DESIGN'],
    legalApplicability: 'UNASSESSED',
    workflowGate: 'NONE',
    executionRisk: 'LOW',
    predicate: { op: 'known', path: 'facts.initialSignal' },
    unknownBehavior: 'ASK',
    dependencies: ['C03', { actionDefinitionId: 'C02', satisfyingStates: ['COMPLETED', 'NOT_APPLICABLE'] }],
    questions: ['What was originally observed?'],
    steps: ['Record the source and observed time without rewriting it.'],
    completionChecks: ['Original observation, source and times are recorded.'],
    evidenceKinds: ['OBSERVATION_REFERENCE'],
    sourceMappings: [{
      sourceId: 'S01',
      sourceVersion: '1.0.0',
      articleOrSection: null,
      interpretation: 'Baseline operational recordkeeping design.',
      scope: 'All incidents.',
      verificationLevel: 'TOPIC_ALIGNMENT',
      verifier: 'specification',
      verifiedAt: '2026-11-28T00:00:00.000Z',
      mappingLevel: 'TOPIC_ALIGNMENT',
      topic: 'initial reporting'
    }],
    supersedes: []
  };
}

function validLegalProfile() {
  return {
    ...entityBase(ids.pack),
    profileKey: 'NIS2_GENERAL',
    name: 'NIS2 general profile',
    jurisdiction: 'EU',
    entityContextId: ids.case,
    status: 'REVIEW_REQUIRED',
    incidentTriggerStatus: 'NOT_ASSESSED',
    verificationStatus: 'UNVERIFIED',
    assessorActorId: null,
    assessedAt: null,
    reviewAt: null,
    sourceIds: ['S10'],
    unresolvedQuestions: ['Article-level consolidated text requires legal review.'],
    enabled: true
  };
}

describe('domain schemas', () => {
  it('parses a valid incident case', () => {
    const incident = parseCase(makeIncident());
    expect(incident.id).toBe(ids.case);
    expect(incident.phases).toHaveLength(9);
  });

  it('rejects malformed case enum values', () => {
    const input = { ...makeIncident(), status: 'CLOSED_FOREVER' };
    expect(() => parseCase(input)).toThrow();
  });

  it('parses a valid action definition', () => {
    const action = parseAction(validAction());
    expect(action.id).toBe('D01');
    expect(action.predicate.op).toBe('known');
  });

  it('rejects unknown predicate operators', () => {
    expect(predicateSchema.safeParse({ op: 'jump', path: 'facts.x' }).success).toBe(false);
    const action = validAction();
    const input = { ...action, predicate: { op: 'jump', path: 'facts.x' } };
    expect(() => parseAction(input)).toThrow();
  });

  it('rejects unknown keys in executable action packs', () => {
    const input = { ...validAction(), script: 'alert(1)' };
    expect(actionDefinitionSchema.safeParse(input).success).toBe(false);
  });

  it('rejects extra keys inside predicate nodes', () => {
    expect(predicateSchema.safeParse({ op: 'known', path: 'facts.x', script: true }).success).toBe(false);
  });

  it('rejects oversized strings', () => {
    const input = { ...validAction(), title: 'x'.repeat(501) };
    expect(actionDefinitionSchema.safeParse(input).success).toBe(false);
  });

  it('rejects array values beyond schema bounds', () => {
    const input = { ...validAction(), questions: Array.from({ length: 101 }, () => 'question') };
    expect(actionDefinitionSchema.safeParse(input).success).toBe(false);
  });

  it('rejects a timestamp fact missing its original zone', () => {
    const input = { ...makeTimestampFact(), zone: '' };
    expect(timestampFactSchema.safeParse(input).success).toBe(false);
  });

  it('preserves unverified legal-profile status instead of upgrading it', () => {
    const parsed = legalProfileSchema.parse(validLegalProfile());
    expect(parsed.verificationStatus).toBe('UNVERIFIED');
    expect(parsed.status).toBe('REVIEW_REQUIRED');
    expect(parsed.unresolvedQuestions).toContain('Article-level consolidated text requires legal review.');
  });

  it('rejects legal profiles with malformed enabled state', () => {
    const input = { ...validLegalProfile(), enabled: 'yes' };
    expect(legalProfileSchema.safeParse(input).success).toBe(false);
  });

  it('keeps provenance strict', () => {
    const input = { ...makeIncident(), provenance: { ...provenance(), unexpected: true } };
    expect(() => parseCase(input)).toThrow();
  });
});

describe('canonical persistence primitives', () => {
  it('rejects non-UTC or ambiguous stored instants', () => {
    const withOffset = { ...makeIncident(), createdAt: '2026-01-01T02:00:00+02:00' };
    const withoutTime = { ...makeIncident(), createdAt: '2026-01-01' };
    expect(() => parseCase(withOffset)).toThrow();
    expect(() => parseCase(withoutTime)).toThrow();
  });

  it('rejects UUID versions outside the approved v4/v7 identifier contract', () => {
    const v1 = { ...makeIncident(), id: '33333333-3333-1333-8333-333333333333' };
    const nil = { ...makeIncident(), id: '00000000-0000-0000-0000-000000000000' };
    expect(() => parseCase(v1)).toThrow();
    expect(() => parseCase(nil)).toThrow();
  });
});
