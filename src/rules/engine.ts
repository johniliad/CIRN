import type { ActionDefinition, ActionDependencyRequirement, OrganizationPolicy, Recommendation, RuleDefinition } from '@/domain/actionTypes';
import type { ActionState } from '@/domain/enums';
import type { CaseSnapshot } from '@/domain/types';
import type { ClockResult, ObligationDefinition } from '@/domain/legalTypes';
import { computeClocks } from '@/legal/clocks';
import type { Clock } from '@/time/clock';
import { actionOccurrenceKey } from '@/rules/instances';
import { sortRecommendations } from '@/rules/ordering';
import { evaluatePredicate } from '@/rules/predicates';
import { evaluateSeverity, type SeverityRuleResult } from '@/rules/severity';

export interface MethodologyPack {
  readonly id: string;
  readonly version: string;
  readonly actions: readonly ActionDefinition[];
  readonly rules: readonly RuleDefinition[];
  readonly legalObligations?: readonly ObligationDefinition[] | undefined;
}

export interface AssessmentQuestion {
  readonly id: string;
  readonly ruleId: string;
  readonly actionDefinitionId: string;
  readonly prompt: string;
  readonly factPaths: readonly string[];
}

export interface EvaluationBlocker {
  readonly id: string;
  readonly ruleId: string;
  readonly actionDefinitionId: string | null;
  readonly reason: string;
  readonly factPaths: readonly string[];
}

export interface CandidateClassification {
  readonly kind: 'SEVERITY' | 'LEGAL_APPLICABILITY' | 'INCIDENT_TYPE';
  readonly value: string;
  readonly confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  readonly ruleId: string;
}

export interface EvaluationResult {
  readonly recommendations: readonly Recommendation[];
  readonly topRecommendations: readonly Recommendation[];
  readonly questions: readonly AssessmentQuestion[];
  readonly blockers: readonly EvaluationBlocker[];
  readonly candidateClassifications: readonly CandidateClassification[];
  readonly clocks: readonly ClockResult[];
  readonly explanations: readonly Recommendation['explanation'][];
  readonly severity: SeverityRuleResult;
  readonly inputVersions: { readonly packId: string; readonly packVersion: string; readonly policyVersion: string | null; readonly caseRevision: number };
}

function dependencyRequirement(dependency: string | ActionDependencyRequirement): ActionDependencyRequirement {
  return typeof dependency === 'string' ? { actionDefinitionId: dependency, satisfyingStates: ['COMPLETED'] } : dependency;
}

function dependencyStates(action: ActionDefinition, snapshot: CaseSnapshot): Readonly<Record<string, ActionState>> {
  return Object.fromEntries(action.dependencies.map((dependency) => {
    const requirement = dependencyRequirement(dependency);
    const instance = snapshot.actionInstances.find((candidate) => candidate.actionDefinitionId === requirement.actionDefinitionId);
    return [requirement.actionDefinitionId, instance?.state ?? 'PROPOSED'];
  }));
}

function blockedDependencies(action: ActionDefinition, snapshot: CaseSnapshot): readonly ActionDependencyRequirement[] {
  return action.dependencies.map(dependencyRequirement).filter((requirement) => {
    const states = snapshot.actionInstances.filter((candidate) => candidate.actionDefinitionId === requirement.actionDefinitionId).map((candidate) => candidate.state);
    return !states.some((state) => requirement.satisfyingStates.includes(state));
  });
}

function dependencyDepth(action: ActionDefinition, actions: ReadonlyMap<string, ActionDefinition>, seen = new Set<string>()): number {
  if (seen.has(action.id)) return 0;
  const nextSeen = new Set(seen).add(action.id);
  if (action.dependencies.length === 0) return 0;
  return 1 + Math.max(...action.dependencies.map((dependency) => {
    const required = actions.get(dependencyRequirement(dependency).actionDefinitionId);
    return required ? dependencyDepth(required, actions, nextSeen) : 0;
  }));
}

function occurrenceFor(caseId: string, action: ActionDefinition, scopeId: string): string {
  return actionOccurrenceKey(caseId, action.id, scopeId, 'default', action.version);
}

export function evaluate(caseSnapshot: CaseSnapshot, methodologyPack: MethodologyPack, organizationPolicy: OrganizationPolicy | undefined, clock: Clock): EvaluationResult {
  const actions = new Map(methodologyPack.actions.map((action) => [action.id, action]));
  const enabledProfiles = new Set(organizationPolicy?.enabledProfileIds ?? []);
  const nowUtc = clock.now();
  const recommendations: Recommendation[] = [];
  const questions: AssessmentQuestion[] = [];
  const blockers: EvaluationBlocker[] = [];
  const scopeId = caseSnapshot.incident.id;
  methodologyPack.rules.forEach((rule, ruleIndex) => {
    const action = actions.get(rule.actionDefinitionId);
    if (!action) {
      blockers.push({ id: `${rule.id}:missing-action`, ruleId: rule.id, actionDefinitionId: rule.actionDefinitionId, reason: 'Rule references an action definition missing from the pinned methodology pack.', factPaths: [] });
      return;
    }
    const evaluation = evaluatePredicate(rule.predicate, { snapshot: caseSnapshot, clock, enabledProfiles });
    const occurrenceKey = occurrenceFor(caseSnapshot.incident.id, action, scopeId);
    const existing = caseSnapshot.actionInstances.find((candidate) => candidate.occurrenceKey === occurrenceKey);
    const missingDependencies = blockedDependencies(action, caseSnapshot);
    const dependencyStateMap = dependencyStates(action, caseSnapshot);
    const unknownAsk = evaluation.truth === 'UNKNOWN' && rule.unknownBehavior === 'ASK';
    const unknownBlock = evaluation.truth === 'UNKNOWN' && rule.unknownBehavior === 'BLOCK';
    if (unknownAsk) {
      for (const [index, prompt] of action.questions.entries()) {
        questions.push({ id: `${rule.id}:q${index}`, ruleId: rule.id, actionDefinitionId: action.id, prompt, factPaths: evaluation.unknownPaths });
      }
    }
    if (unknownBlock) {
      blockers.push({ id: `${rule.id}:unknown`, ruleId: rule.id, actionDefinitionId: action.id, reason: 'Required facts are unknown and this rule blocks recommendation until assessed.', factPaths: evaluation.unknownPaths });
      return;
    }
    const shouldPropose = evaluation.truth === 'TRUE' || evaluation.truth === 'UNKNOWN' && (rule.unknownBehavior === 'ASK' || rule.unknownBehavior === 'ASSUME_UNKNOWN');
    const staleExisting = existing && !['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED'].includes(existing.state) && evaluation.truth === 'FALSE';
    if (!shouldPropose && !staleExisting) return;
    const state: ActionState = existing?.state ?? (missingDependencies.length > 0 ? 'BLOCKED' : 'PROPOSED');
    const explanation = {
      ruleId: rule.id,
      matchedPredicate: rule.predicate,
      matchedFactIds: evaluation.factIds,
      unknownPaths: evaluation.truth === 'UNKNOWN' ? evaluation.unknownPaths : [],
      dependencyStates: dependencyStateMap,
      sourceMappings: action.sourceMappings,
      methodologyPackId: methodologyPack.id,
      methodologyPackVersion: methodologyPack.version,
      text: `${action.title} was evaluated by rule ${rule.id}; result is ${evaluation.truth}. Unknown is not treated as false.`,
    };
    const recommendation: Recommendation = {
      id: `${caseSnapshot.incident.id}:${rule.id}:${scopeId}:${methodologyPack.version}`,
      actionDefinition: action,
      caseId: caseSnapshot.incident.id,
      scopeId,
      occurrenceKey,
      state,
      ownerRole: action.ownerRole,
      urgency: action.urgency,
      recommendationStrength: action.recommendationStrength,
      obligationBasis: action.obligationBasis,
      legalApplicability: action.legalApplicability,
      workflowGate: action.workflowGate,
      executionRisk: action.executionRisk,
      rulePriorityClass: rule.priorityClass,
      dueAt: null,
      dependencyDepth: dependencyDepth(action, actions),
      createdSequence: existing ? caseSnapshot.actionInstances.indexOf(existing) : caseSnapshot.actionInstances.length + ruleIndex,
      whyNow: `${rule.resultTemplate} Predicate result: ${evaluation.truth}.`,
      affectedScope: scopeId === caseSnapshot.incident.id ? 'Whole incident scope' : `Scope ${scopeId}`,
      preconditions: missingDependencies.map((dependency) => `Requires ${dependency.actionDefinitionId} in ${dependency.satisfyingStates.join(' or ')}.`),
      completionProof: action.completionChecks,
      exceptionPath: action.workflowGate === 'EMERGENCY_EXCEPTION_ALLOWED' ? 'Record an authorized emergency-deviation decision with later review.' : 'Record a scope-specific waiver or not-applicable decision through authorized policy.',
      explanation,
      evidenceRequirements: action.evidenceKinds,
      pinnedByActorId: null,
      staleReason: staleExisting ? 'Rule no longer matches current facts; retained instance requires review rather than deletion.' : null,
    };
    recommendations.push(recommendation);
    for (const dependency of missingDependencies) {
      blockers.push({ id: `${rule.id}:dep:${dependency.actionDefinitionId}`, ruleId: rule.id, actionDefinitionId: action.id, reason: `Dependency ${dependency.actionDefinitionId} is not in an explicitly satisfying state.`, factPaths: [] });
    }
  });
  const sorted = sortRecommendations(recommendations, nowUtc);
  const severity = evaluateSeverity(caseSnapshot, organizationPolicy);
  const clocks = (caseSnapshot.legalProfiles ?? []).flatMap((profile) => computeClocks((methodologyPack.legalObligations ?? []).filter((obligation) => obligation.profileKey === profile.profileKey), {
    caseId: caseSnapshot.incident.id,
    legalEntityId: profile.entityContextId,
    profile,
    timestampFacts: caseSnapshot.timestampFacts,
    submissions: caseSnapshot.submissions,
    context: { nowUtc, holidayCalendars: [], policyVersion: organizationPolicy?.severityPolicyVersion ?? 'unconfigured', manualReviewRequired: false },
  }));
  return {
    recommendations: sorted,
    topRecommendations: sorted.slice(0, 7),
    questions,
    blockers,
    candidateClassifications: [{ kind: 'SEVERITY', value: severity.severity, confidence: severity.unknownInputs.length > 0 ? 'LOW' : 'MEDIUM', ruleId: severity.matchedRuleIds[0] ?? 'SEV-DEFAULT-UNCERTAIN' }],
    clocks,
    explanations: sorted.map((item) => item.explanation),
    severity,
    inputVersions: {
      packId: methodologyPack.id,
      packVersion: methodologyPack.version,
      policyVersion: organizationPolicy?.version ?? null,
      caseRevision: caseSnapshot.incident.revision,
    },
  };
}
