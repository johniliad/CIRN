import { describe, expect, it } from 'vitest';
import type { ActionDefinition, OrganizationPolicy, RuleDefinition, SourceMapping } from '@/domain/actionTypes';
import type { Fact } from '@/domain/types';
import { evaluate, type MethodologyPack } from '@/rules/engine';
import { completeAction, deferAction, instantiateAction } from '@/rules/instances';
import { evaluatePredicate } from '@/rules/predicates';
import { evaluateSeverity } from '@/rules/severity';
import { sortRecommendations } from '@/rules/ordering';
import { FixedClock } from '@/time/clock';
import { ids, makeFact, makeSnapshot } from '../domain/fixtures';

const NOW = '2026-01-02T00:00:00.000Z';
const clock = new FixedClock(NOW);

function sourceMapping(): SourceMapping {
  return {
    sourceId: 'CIRN_DESIGN',
    sourceVersion: '1.0.0',
    articleOrSection: null,
    interpretation: 'Baseline design control for deterministic testing.',
    scope: 'CIRN baseline behavior.',
    verificationLevel: 'TOPIC_ALIGNMENT',
    verifier: 'test-fixture',
    verifiedAt: NOW,
    mappingLevel: 'TOPIC_ALIGNMENT',
    topic: 'incident-response',
  };
}

function action(id: string, overrides: Partial<ActionDefinition> = {}): ActionDefinition {
  return {
    id,
    version: '1.0.0',
    title: `Action ${id}`,
    phase: 'DETECTION',
    scenarios: ['BASELINE'],
    ownerRole: 'INCIDENT_COMMANDER',
    urgency: 'HIGH',
    recommendationStrength: 'STRONGLY_RECOMMENDED',
    obligationBasis: ['CIRN_DESIGN'],
    legalApplicability: 'UNASSESSED',
    workflowGate: 'NONE',
    executionRisk: 'LOW',
    predicate: { op: 'exists', path: 'facts.unused' },
    unknownBehavior: 'ASK',
    dependencies: [],
    questions: [`Assessment question for ${id}`],
    steps: ['Assess scope.', 'Perform the controlled action.', 'Record output.'],
    completionChecks: ['Required output is recorded.'],
    evidenceKinds: ['STRUCTURED_ASSESSMENT'],
    sourceMappings: [sourceMapping()],
    supersedes: [],
    ...overrides,
  };
}

function rule(ruleId: string, actionId: string, path: string, value: string | number | boolean | null = true): RuleDefinition {
  return {
    id: ruleId,
    actionDefinitionId: actionId,
    predicate: { op: 'eq', path, value },
    unknownBehavior: 'ASK',
    priorityClass: 'NORMAL',
    resultTemplate: `${ruleId} matched the incident facts.`,
    sourceMappings: [sourceMapping()],
    fixtureId: ruleId,
  };
}

const BASELINE: readonly [string, string][] = [
  ['R-SAFE-01', 'facts.safetyConsequenceCredible'],
  ['R-EVID-01', 'facts.relevantEvidenceIdentified'],
  ['R-EVID-02', 'facts.relevantLogsNearExpiry'],
  ['R-PRIV-01', 'facts.personalDataExposureCredible'],
  ['R-REG-01', 'facts.possibleSignificantIncident'],
  ['R-BC-01', 'facts.criticalServiceAffected'],
  ['R-ID-01', 'facts.controlPlaneCompromised'],
  ['R-SCOPE-01', 'facts.confirmedNewAffectedService'],
  ['R-CONT-01', 'facts.containmentActionRecorded'],
  ['R-REC-01', 'facts.recoveryRequested'],
  ['R-REC-02', 'facts.postRestoreCompromiseFound'],
  ['R-CLOSE-01', 'facts.closureRequested'],
  ['R-PIR-01', 'facts.operationalClosureRecorded'],
  ['R-HOLD-01', 'facts.activeHoldIntersectsEvidenceScope'],
  ['R-OFF-01', 'facts.sessionLossRisk'],
  ['R-CLOCK-01', 'facts.deadlineAnchorMissingOrDisputed'],
  ['R-UPDATE-01', 'facts.newMethodologyAvailable'],
];

function baselinePack(): MethodologyPack {
  const actions = BASELINE.map(([ruleId]) => action(`ACT-${ruleId}`, {
    urgency: ruleId === 'R-SAFE-01' ? 'IMMEDIATE' : 'HIGH',
    executionRisk: ruleId === 'R-SAFE-01' ? 'SAFETY' : ruleId.startsWith('R-EVID') ? 'EVIDENCE_LOSS' : 'LOW',
  }));
  actions.push(action('ACT-R-LEAD-01', { ownerRole: 'INCIDENT_COMMANDER' }));
  const rules = BASELINE.map(([ruleId, path]) => rule(ruleId, `ACT-${ruleId}`, path));
  rules.push(rule('R-LEAD-01', 'ACT-R-LEAD-01', 'facts.leadAssigned', false));
  return { id: 'baseline-pack', version: '1.0.0', actions, rules };
}

function factId(index: number): string {
  const suffix = index.toString(16).padStart(12, '0');
  return `60000000-0000-4000-8000-${suffix}`;
}

function booleanFact(index: number, key: string, value: boolean): Fact {
  return makeFact({ id: factId(index), key, value });
}

describe('deterministic recommendation engine', () => {
  it('activates every required baseline fixture rule when its explicit fact is present', () => {
    const facts = BASELINE.map(([, path], index) => booleanFact(index + 1, path.slice('facts.'.length), true));
    facts.push(booleanFact(100, 'leadAssigned', false));
    const result = evaluate(makeSnapshot({ facts }), baselinePack(), undefined, clock);
    const ruleIds = result.recommendations.map((item) => item.explanation.ruleId);
    expect(ruleIds).toEqual(expect.arrayContaining([...BASELINE.map(([ruleId]) => ruleId), 'R-LEAD-01']));
    expect(ruleIds).toHaveLength(18);
    expect(result.topRecommendations).toHaveLength(7);
    expect(result.topRecommendations[0]?.explanation.ruleId).toBe('R-SAFE-01');
  });

  it('returns identical output for identical inputs and does not mutate the snapshot', () => {
    const snapshot = makeSnapshot({ facts: [booleanFact(1, 'safetyConsequenceCredible', true)] });
    const before = structuredClone(snapshot);
    const first = evaluate(snapshot, baselinePack(), undefined, clock);
    const second = evaluate(snapshot, baselinePack(), undefined, clock);
    expect(first).toEqual(second);
    expect(snapshot).toEqual(before);
  });

  it('keeps unknown distinct from false and creates assessment questions without hiding the proposal', () => {
    const result = evaluate(makeSnapshot(), baselinePack(), undefined, clock);
    const privacy = result.recommendations.find((item) => item.explanation.ruleId === 'R-PRIV-01');
    expect(privacy).toBeDefined();
    expect(privacy?.explanation.unknownPaths).toEqual(['facts.personalDataExposureCredible']);
    expect(result.questions.some((question) => question.ruleId === 'R-PRIV-01')).toBe(true);
    expect(privacy?.whyNow).toContain('UNKNOWN');
    expect(privacy?.whyNow).not.toContain('FALSE');
  });

  it('does not silently treat a suspected answer as confirmed truth', () => {
    const suspected = { ...booleanFact(1, 'safetyConsequenceCredible', true), status: 'ASSERTED' as const, confidence: 'LOW' as const };
    const result = evaluate(makeSnapshot({ facts: [suspected] }), baselinePack(), undefined, clock);
    const safety = result.recommendations.find((item) => item.explanation.ruleId === 'R-SAFE-01');
    expect(safety?.explanation.unknownPaths).toEqual(['facts.safetyConsequenceCredible']);
    expect(result.questions.some((question) => question.ruleId === 'R-SAFE-01')).toBe(true);
  });

  it('does not propose a rule when its fact is explicitly false', () => {
    const result = evaluate(makeSnapshot({ facts: [booleanFact(1, 'safetyConsequenceCredible', false)] }), baselinePack(), undefined, clock);
    expect(result.recommendations.some((item) => item.explanation.ruleId === 'R-SAFE-01')).toBe(false);
  });

  it('marks dependency-blocked proposals without silently satisfying dependencies', () => {
    const dependent = action('ACT-DEPENDENT', {
      dependencies: [{ actionDefinitionId: 'ACT-ROOT', satisfyingStates: ['COMPLETED', 'WAIVED'] }],
    });
    const pack: MethodologyPack = {
      id: 'dependency-pack',
      version: '1.0.0',
      actions: [dependent, action('ACT-ROOT')],
      rules: [
        { ...rule('R-DEPENDENT', 'ACT-DEPENDENT', 'facts.recoveryRequested'), priorityClass: 'GATE_BLOCKER' },
        { ...rule('R-ROOT', 'ACT-ROOT', 'facts.neverTrue'), priorityClass: 'NORMAL' },
      ],
    };
    const result = evaluate(makeSnapshot({ facts: [booleanFact(1, 'recoveryRequested', true)] }), pack, undefined, clock);
    const dependentResult = result.recommendations.find((item) => item.actionDefinition.id === 'ACT-DEPENDENT');
    expect(dependentResult?.state).toBe('BLOCKED');
    expect(result.blockers.some((blocker) => blocker.id.includes('dep:ACT-ROOT'))).toBe(true);
  });

  it('retains and explains stale nonterminal instances instead of deleting them', () => {
    const pack = baselinePack();
    const definition = pack.actions.find((item) => item.id === 'ACT-R-CONT-01');
    expect(definition).toBeDefined();
    const instance = instantiateAction(definition as ActionDefinition, ids.case, 'default', NOW, ids.case);
    const snapshot = makeSnapshot({ facts: [booleanFact(1, 'containmentActionRecorded', false)], actionInstances: [instance] });
    const result = evaluate(snapshot, pack, undefined, clock);
    const retained = result.recommendations.find((item) => item.explanation.ruleId === 'R-CONT-01');
    expect(retained?.staleReason).toContain('no longer matches');
  });

  it('sorts safety first, then due legal/evidence risk, then high urgency and keeps deterministic ties', () => {
    const facts = BASELINE.map(([, path], index) => booleanFact(index + 1, path.slice('facts.'.length), true));
    const result = evaluate(makeSnapshot({ facts }), baselinePack(), undefined, clock);
    const sorted = sortRecommendations(result.recommendations, NOW);
    expect(sorted[0]?.explanation.ruleId).toBe('R-SAFE-01');
    expect(sorted.slice(1, 3).map((item) => item.explanation.ruleId)).toEqual(['R-EVID-01', 'R-EVID-02']);
    expect(new Set(sorted.map((item) => item.id)).size).toBe(sorted.length);
    expect(sortRecommendations(sorted, NOW)).toEqual(sorted);
  });
});

describe('predicate evaluation and severity policy', () => {
  it('supports comparison, membership, elapsed and profile operators through the closed AST', () => {
    const facts = [
      makeFact({ id: factId(201), key: 'affectedUsers', value: 12 }),
      makeFact({ id: factId(202), key: 'incidentType', value: 'RANSOMWARE' }),
      makeFact({ id: factId(203), key: 'awarenessAt', value: '2026-01-01T00:00:00.000Z' }),
    ];
    const snapshot = makeSnapshot({ facts });
    const context = { snapshot, clock, enabledProfiles: new Set(['nis2']) };
    expect(evaluatePredicate({ op: 'gte', path: 'facts.affectedUsers', value: 12 }, context).truth).toBe('TRUE');
    expect(evaluatePredicate({ op: 'in', path: 'facts.incidentType', values: ['RANSOMWARE', 'PHISHING'] }, context).truth).toBe('TRUE');
    expect(evaluatePredicate({ op: 'elapsedGte', path: 'facts.awarenessAt', hours: 24 }, context).truth).toBe('TRUE');
    expect(evaluatePredicate({ op: 'profileEnabled', profileId: 'nis2' }, context).truth).toBe('TRUE');
    expect(evaluatePredicate({ op: 'lt', path: 'facts.missingNumber', value: 3 }, context).truth).toBe('UNKNOWN');
  });

  it('implements three-valued all/any/not behavior with exact provenance paths', () => {
    const snapshot = makeSnapshot({ facts: [booleanFact(1, 'containmentPerformed', true)] });
    const context = { snapshot, clock, enabledProfiles: new Set<string>() };
    const result = evaluatePredicate({
      op: 'all',
      operands: [
        { op: 'eq', path: 'facts.containmentPerformed', value: true },
        { op: 'not', operand: { op: 'known', path: 'facts.scopeComplete' } },
      ],
    }, context);
    expect(result.truth).toBe('UNKNOWN');
    expect(result.unknownPaths).toEqual(['facts.scopeComplete']);
  });

  it('rejects unauthorized predicate paths before resolution', () => {
    const snapshot = makeSnapshot();
    expect(() => evaluatePredicate({ op: 'exists', path: 'case.title' }, { snapshot, clock, enabledProfiles: new Set() })).toThrow('Unauthorized fact path');
  });

  it('applies severity precedence CRITICAL before HIGH and keeps unknown inputs explicit', () => {
    const snapshot = makeSnapshot({
      facts: [
        booleanFact(1, 'controlPlaneCompromised', true),
        booleanFact(2, 'sensitiveDataExposureConfirmed', true),
      ],
    });
    const policy: OrganizationPolicy = {
      id: 'policy', version: '1.0.0', severityPolicyVersion: 'sev-1', reviewBusinessDayCalendarId: null,
      internalReviewTargetBusinessDays: null, authorityLimits: [], enabledProfileIds: [],
    };
    const result = evaluateSeverity(snapshot, policy);
    expect(result.severity).toBe('CRITICAL');
    expect(result.matchedRuleIds).toEqual(['SEV-CRITICAL']);
    expect(result.policyVersion).toBe('sev-1');
    expect(result.unknownInputs.length).toBeGreaterThan(0);
  });

  it('uses MEDIUM when critical impact remains unknown and never silently converts it to LOW', () => {
    const result = evaluateSeverity(makeSnapshot({ facts: [booleanFact(1, 'credibleIncidentDetected', true)] }), undefined);
    expect(result.severity).toBe('MEDIUM');
    expect(result.unknownInputs).toContain('safetyConsequenceCredible');
  });
});

describe('action instances', () => {
  it('creates deterministic occurrence keys and instance IDs for deduplication', () => {
    const definition = action('ACT-DEDUP');
    const first = instantiateAction(definition, ids.case, 'default', NOW, ids.case);
    const second = instantiateAction(definition, ids.case, 'default', NOW, ids.case);
    expect(first.id).toBe(second.id);
    expect(first.occurrenceKey).toBe(second.occurrenceKey);
    expect(first.occurrenceKey).toContain('ACT-DEDUP');
  });

  it('requires attributed structured completion and rejects duplicate evidence references', () => {
    const definition = action('ACT-COMPLETE');
    const instance = instantiateAction(definition, ids.case, 'default', NOW, ids.case);
    expect(() => completeAction(instance, [ids.evidence, ids.evidence], ids.actor, NOW, 'Completed with evidence.', null, definition)).toThrow('must not duplicate');
    const completed = completeAction(instance, [ids.evidence], ids.actor, NOW, 'Completed with evidence.', null, definition);
    expect(completed.state).toBe('COMPLETED');
    expect(completed.completedAt).toBe(NOW);
  });

  it('requires reason owner review date and risk for deferral', () => {
    const instance = instantiateAction(action('ACT-DEFER'), ids.case, 'default', NOW, ids.case);
    expect(() => deferAction(instance, '', ids.actor, '2026-01-05T00:00:00.000Z', 'Accepted residual risk', NOW)).toThrow('requires reason');
    const deferred = deferAction(instance, 'Waiting for maintenance window.', ids.actor, '2026-01-05T00:00:00.000Z', 'Accepted residual risk', NOW);
    expect(deferred.state).toBe('DEFERRED');
    expect(deferred.deferredReviewAt).toBe('2026-01-05T00:00:00.000Z');
  });
});
