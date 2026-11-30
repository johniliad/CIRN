import type { Phase, PhaseState, ActionState } from '@/domain/enums';
import type { ActionInstance, EvidenceRecord, FactValue, Role } from '@/domain/types';

export type { ActionInstance } from '@/domain/types';

export type RecommendationStrength = 'REQUIRED_BY_POLICY' | 'STRONGLY_RECOMMENDED' | 'CONTEXTUAL' | 'OPTIONAL';
export type ObligationBasis = 'LAW' | 'REGULATOR_INSTRUCTION' | 'OFFICIAL_GUIDANCE' | 'STANDARD_GUIDANCE' | 'ORGANIZATION_POLICY' | 'CONTRACT' | 'CIRN_DESIGN' | 'PRACTITIONER_GUIDANCE';
export type ExecutionRisk = 'LOW' | 'BUSINESS_DISRUPTION' | 'EVIDENCE_LOSS' | 'SAFETY' | 'PRIVILEGE_CHANGE';
export type Urgency = 'IMMEDIATE' | 'HIGH' | 'NORMAL' | 'LOW';
export type LegalApplicability = 'UNASSESSED' | 'POSSIBLE' | 'CONFIRMED' | 'NOT_APPLICABLE' | 'DISPUTED';
export type WorkflowGate = 'NONE' | 'REQUIRED_FOR_TRANSITION' | 'EMERGENCY_EXCEPTION_ALLOWED';
export type UnknownBehavior = 'ASK' | 'BLOCK' | 'ASSUME_UNKNOWN' | 'ASSUME_FALSE';
export type VerificationLevel = 'TOPIC_ALIGNMENT' | 'CLAUSE_VERIFIED' | 'PENDING';
export type EvidenceKind = 'OBSERVATION_REFERENCE' | 'EXTERNAL_REPOSITORY_REFERENCE' | 'DECISION_RECORD' | 'COMMUNICATION_RECORD' | 'SUBMISSION_RECEIPT' | 'TEST_RESULT' | 'CUSTODY_RECORD' | 'STRUCTURED_ASSESSMENT';

export type SourceMapping = {
  readonly sourceId: string;
  readonly sourceVersion: string | null;
  readonly articleOrSection: string | null;
  readonly interpretation: string;
  readonly scope: string;
  readonly verificationLevel: VerificationLevel;
  readonly verifier: string | null;
  readonly verifiedAt: string | null;
  readonly mappingLevel: VerificationLevel;
  readonly topic: string | null;
};

export type Predicate =
  | { readonly op: 'all'; readonly operands: readonly Predicate[] }
  | { readonly op: 'any'; readonly operands: readonly Predicate[] }
  | { readonly op: 'not'; readonly operand: Predicate }
  | { readonly op: 'eq'; readonly path: string; readonly value: FactValue }
  | { readonly op: 'neq'; readonly path: string; readonly value: FactValue }
  | { readonly op: 'gt'; readonly path: string; readonly value: number }
  | { readonly op: 'gte'; readonly path: string; readonly value: number }
  | { readonly op: 'lt'; readonly path: string; readonly value: number }
  | { readonly op: 'lte'; readonly path: string; readonly value: number }
  | { readonly op: 'in'; readonly path: string; readonly values: readonly FactValue[] }
  | { readonly op: 'exists'; readonly path: string }
  | { readonly op: 'known'; readonly path: string }
  | { readonly op: 'elapsedGte'; readonly path: string; readonly hours: number }
  | { readonly op: 'actionState'; readonly actionDefinitionId: string; readonly scopeId: string | null; readonly state: ActionState }
  | { readonly op: 'phaseState'; readonly phase: Phase; readonly state: PhaseState }
  | { readonly op: 'profileEnabled'; readonly profileId: string };

export type ActionDependencyRequirement = {
  readonly actionDefinitionId: string;
  readonly satisfyingStates: readonly ActionState[];
};

export type ActionDependency = string | ActionDependencyRequirement;

export type ActionDefinition = {
  readonly id: string;
  readonly version: string;
  readonly title: string;
  readonly phase: Phase;
  readonly scenarios: readonly string[];
  readonly ownerRole: Role;
  readonly urgency: Urgency;
  readonly recommendationStrength: RecommendationStrength;
  readonly obligationBasis: readonly ObligationBasis[];
  readonly legalApplicability: LegalApplicability;
  readonly workflowGate: WorkflowGate;
  readonly executionRisk: ExecutionRisk;
  readonly predicate: Predicate;
  readonly unknownBehavior: UnknownBehavior;
  readonly dependencies: readonly ActionDependency[];
  readonly questions: readonly string[];
  readonly steps: readonly string[];
  readonly completionChecks: readonly string[];
  readonly evidenceKinds: readonly EvidenceKind[];
  readonly sourceMappings: readonly SourceMapping[];
  readonly supersedes: readonly string[];
};

export type Explanation = {
  readonly ruleId: string;
  readonly matchedPredicate: Predicate;
  readonly matchedFactIds: readonly string[];
  readonly unknownPaths: readonly string[];
  readonly dependencyStates: Readonly<Record<string, ActionState>>;
  readonly sourceMappings: readonly SourceMapping[];
  readonly methodologyPackId: string;
  readonly methodologyPackVersion: string;
  readonly text: string;
};

export type Recommendation = {
  readonly id: string;
  readonly actionDefinition: ActionDefinition;
  readonly caseId: string;
  readonly scopeId: string;
  readonly occurrenceKey: string;
  readonly state: ActionState;
  readonly ownerRole: Role;
  readonly urgency: Urgency;
  readonly recommendationStrength: RecommendationStrength;
  readonly obligationBasis: readonly ObligationBasis[];
  readonly legalApplicability: LegalApplicability;
  readonly workflowGate: WorkflowGate;
  readonly executionRisk: ExecutionRisk;
  readonly rulePriorityClass: RulePriorityClass;
  readonly dueAt: string | null;
  readonly dependencyDepth: number;
  readonly createdSequence: number;
  readonly whyNow: string;
  readonly affectedScope: string;
  readonly preconditions: readonly string[];
  readonly completionProof: readonly string[];
  readonly exceptionPath: string;
  readonly explanation: Explanation;
  readonly evidenceRequirements: readonly EvidenceKind[];
  readonly pinnedByActorId: string | null;
  readonly staleReason: string | null;
};

export type OrganizationPolicy = {
  readonly id: string;
  readonly version: string;
  readonly severityPolicyVersion: string;
  readonly reviewBusinessDayCalendarId: string | null;
  readonly internalReviewTargetBusinessDays: number | null;
  readonly authorityLimits: readonly string[];
  readonly enabledProfileIds: readonly string[];
};

export type RulePriorityClass = 'SAFETY' | 'LEGAL_OR_EVIDENCE_URGENT' | 'CONTROL_TRUST' | 'CRITICAL_QUESTION' | 'GATE_BLOCKER' | 'NORMAL';

export type RuleDefinition = {
  readonly id: string;
  readonly actionDefinitionId: string;
  readonly predicate: Predicate;
  readonly unknownBehavior: UnknownBehavior;
  readonly priorityClass: RulePriorityClass;
  readonly resultTemplate: string;
  readonly sourceMappings: readonly SourceMapping[];
  readonly fixtureId: string;
};

export type PredicateEvaluation = {
  readonly truth: 'TRUE' | 'FALSE' | 'UNKNOWN';
  readonly factIds: readonly string[];
  readonly unknownPaths: readonly string[];
};

export type RecommendationTemplate = {
  readonly rule: RuleDefinition;
  readonly action: ActionDefinition;
  readonly evaluation: PredicateEvaluation;
};

export type ActionCompletionInput = {
  readonly result: string;
  readonly actorId: string;
  readonly completedAt: string;
  readonly evidenceIds: readonly string[];
  readonly decisionId: string | null;
  readonly checksConfirmed: readonly string[];
};

export type ActionDependencyResult = {
  readonly dependencyActionDefinitionId: string;
  readonly satisfyingStates: readonly ActionState[];
  readonly currentState: ActionState | null;
  readonly satisfied: boolean;
};

export type ActionEvaluationStatus = {
  readonly instance: ActionInstance;
  readonly dependencyResults: readonly ActionDependencyResult[];
  readonly evidenceRecords: readonly EvidenceRecord[];
  readonly eligible: boolean;
  readonly stale: boolean;
  readonly reasons: readonly string[];
};
