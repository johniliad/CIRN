import type { ActionDefinition, Recommendation } from '@/domain/actionTypes';
import type { ActionState } from '@/domain/enums';
import type { ActionInstance, CaseJournalEvent, CaseSnapshot, Fact } from '@/domain/types';
import type { EvaluationResult } from '@/rules/engine';
import { guidanceForAction } from '@/navigator/guidance';

export type NavigatorStageId = 'recognize' | 'triage' | 'understand' | 'contain' | 'eradicate' | 'recover' | 'learn';
export type NavigatorWorkArea = NavigatorStageId | 'parallel';
export type NavigatorStageStatus = 'NOT_STARTED' | 'NEXT' | 'IN_PROGRESS' | 'COMPLETE' | 'BLOCKED' | 'DEFERRED' | 'NOT_APPLICABLE' | 'NEEDS_REVIEW';

export interface NavigatorStageDefinition {
  readonly id: NavigatorStageId;
  readonly title: string;
  readonly shortTitle: string;
  readonly description: string;
  readonly nistRelationship: string;
}

export const NAVIGATOR_STAGES: readonly NavigatorStageDefinition[] = [
  { id: 'recognize', title: 'Detect', shortTitle: 'Detect', description: 'Capture the event of interest, preserve the original signal and assess immediate harm. Detection remains continuous outside CIRN.', nistRelationship: 'DAIR Detect waypoint; supports DE.AE adverse-event analysis. CIRN does not itself monitor telemetry.' },
  { id: 'triage', title: 'Verify & triage', shortTitle: 'Verify/Triage', description: 'Validate the event, enrich indicators, assess initial risk, choose continue/stop/defer and prioritize resources with decision-makers.', nistRelationship: 'DAIR concurrent verify and triage waypoint; supports RS.AN investigation and RS.MA prioritization.' },
  { id: 'understand', title: 'Scope', shortTitle: 'Scope', description: 'Build the indicator inventory, hunt progressively, reconstruct the canonical attack timeline and expose visibility gaps.', nistRelationship: 'DAIR Scope activity; supports RS.AN incident analysis and magnitude estimation.' },
  { id: 'contain', title: 'Contain', shortTitle: 'Contain', description: 'Select an urgency-appropriate containment strategy, coordinate controls across planes and validate effectiveness.', nistRelationship: 'DAIR Contain activity in the iterative response actions loop; supports RS.MI mitigation.' },
  { id: 'eradicate', title: 'Eradicate', shortTitle: 'Eradicate', description: 'Investigate root cause, remove persistence and access, remediate exploited weaknesses and verify expanded scope.', nistRelationship: 'DAIR Eradicate activity in the iterative response actions loop; supports RS.MI eradication.' },
  { id: 'recover', title: 'Recover', shortTitle: 'Recover', description: 'Validate restoration assets, restore dependencies, obtain acceptance, monitor recurrence and remove containment deliberately.', nistRelationship: 'DAIR Recover activity in the iterative response actions loop; supports RC.RP recovery execution.' },
  { id: 'learn', title: 'Debrief', shortTitle: 'Debrief', description: 'Consolidate documentation and metrics, conduct after-action review, manage temporary assets and drive improvement.', nistRelationship: 'DAIR Debrief activity; supports ID.IM continuous improvement and incident documentation completion.' }
];

export const NAVIGATOR_STAGE_ORDER = Object.fromEntries(NAVIGATOR_STAGES.map((stage, index) => [stage.id, index])) as Record<NavigatorStageId, number>;

export const INCIDENT_LIFECYCLE_LABELS: Readonly<Record<string, string>> = {
  DRAFT: 'Draft',
  TRIAGE: 'Not yet declared',
  ACTIVE: 'Active',
  MONITORING: 'Monitoring',
  OPERATIONALLY_CLOSED: 'Operationally closed',
  DISMISSED: 'Dismissed',
  MERGED: 'Merged',
  ARCHIVED: 'Archived'
};

export function incidentLifecycleLabel(status: string): string {
  return INCIDENT_LIFECYCLE_LABELS[status] ?? status.replaceAll('_', ' ').toLowerCase();
}


const RECOGNIZE_ACTIONS = new Set(['D01', 'D05']);
const TRIAGE_ACTIONS = new Set(['D02', 'D03', 'D04', 'D07', 'D08', 'D10', 'D11', 'D12', 'D14', 'X01']);
const UNDERSTAND_ACTIONS = new Set(['D06', 'D09', 'D13', 'D15']);
const TERMINAL_ACTION_STATES = new Set<ActionState>(['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED']);
const ACTIVE_ACTION_STATES = new Set<ActionState>(['PROPOSED', 'READY', 'IN_PROGRESS']);
const STAGE_STATUSES = new Set<NavigatorStageStatus>(['NOT_STARTED', 'NEXT', 'IN_PROGRESS', 'COMPLETE', 'BLOCKED', 'DEFERRED', 'NOT_APPLICABLE', 'NEEDS_REVIEW']);

export const FACT_LABELS: Readonly<Record<string, string>> = {
  safetyConsequenceCredible: 'Safety consequence is credible',
  possibleSignificantIncident: 'Potentially significant incident',
  leadAssigned: 'Incident lead assigned',
  criticalServiceAffected: 'Critical service affected',
  relevantEvidenceIdentified: 'Relevant evidence identified',
  relevantLogsNearExpiry: 'Relevant logs or volatile data near expiry',
  personalDataExposureCredible: 'Personal-data exposure credible',
  controlPlaneCompromised: 'Identity or control-plane compromise suspected',
  deadlineAnchorMissingOrDisputed: 'Reporting deadline anchor missing or disputed',
  confirmedNewAffectedService: 'New affected service confirmed',
  activeHoldIntersectsEvidenceScope: 'Legal or evidence hold affects response scope',
  containmentActionRecorded: 'Containment action recorded',
  recoveryRequested: 'Recovery requested',
  postRestoreCompromiseFound: 'Compromise found after restoration',
  closureRequested: 'Closure requested',
  operationalClosureRecorded: 'Operational closure recorded',
  sessionLossRisk: 'Session-loss risk present',
  newMethodologyAvailable: 'New methodology available'
};

export const CORE_FACT_QUESTIONS = [
  { key: 'safetyConsequenceCredible', label: 'Could anyone be physically harmed or is safety-critical service affected?' },
  { key: 'possibleSignificantIncident', label: 'Could this be a significant security incident?' },
  { key: 'leadAssigned', label: 'Is an incident lead or coordinator assigned?' },
  { key: 'criticalServiceAffected', label: 'Is a critical service affected?' },
  { key: 'relevantEvidenceIdentified', label: 'Has relevant evidence been identified?' },
  { key: 'relevantLogsNearExpiry', label: 'Could relevant logs or volatile evidence expire soon?' },
  { key: 'personalDataExposureCredible', label: 'Is personal-data exposure credible?' },
  { key: 'controlPlaneCompromised', label: 'Is identity, administration or control-plane compromise suspected?' },
  { key: 'confirmedNewAffectedService', label: 'Has another affected service been confirmed?' },
  { key: 'containmentActionRecorded', label: 'Has a containment action already been performed?' },
  { key: 'recoveryRequested', label: 'Has service recovery been requested or started?' },
  { key: 'closureRequested', label: 'Is the team ready to consider closure?' }
] as const;

const ACTION_FACT_INPUTS: Readonly<Record<string, readonly string[]>> = {
  D02: ['safetyConsequenceCredible', 'criticalServiceAffected'],
  D03: ['leadAssigned'],
  D08: ['possibleSignificantIncident'],
  D09: ['relevantEvidenceIdentified', 'relevantLogsNearExpiry'],
  D12: ['criticalServiceAffected'],
  C01: ['containmentActionRecorded'],
  C04: ['controlPlaneCompromised'],
  V01: ['recoveryRequested'],
  L01: ['closureRequested'],
  X03: ['personalDataExposureCredible'],
  X05: ['confirmedNewAffectedService']
};

export function actionFactInputKeys(actionDefinitionId: string | null | undefined): readonly string[] {
  if (!actionDefinitionId) return [];
  const coreKeys = new Set<string>(CORE_FACT_QUESTIONS.map((question) => question.key));
  return (ACTION_FACT_INPUTS[actionDefinitionId] ?? []).filter((key) => coreKeys.has(key));
}

export type FactAnswer = 'true' | 'false' | 'unknown' | 'suspected';

export interface NavigatorActionItem {
  readonly key: string;
  readonly actionDefinitionId: string;
  readonly title: string;
  readonly stage: NavigatorWorkArea;
  readonly state: ActionState;
  readonly statusLabel: string;
  readonly urgency: Recommendation['urgency'];
  readonly ownerRole: string;
  readonly why: string;
  readonly expectedOutcome: string;
  readonly steps: readonly string[];
  readonly completionProof: readonly string[];
  readonly cautions: readonly string[];
  readonly preconditions: readonly string[];
  readonly evidenceRequirements: readonly string[];
  readonly instance: ActionInstance | null;
  readonly recommendation: Recommendation | null;
  readonly staleReason: string | null;
}

export interface NavigatorStageView {
  readonly definition: NavigatorStageDefinition;
  readonly status: NavigatorStageStatus;
  readonly explicit: boolean;
  readonly openCount: number;
  readonly completedCount: number;
  readonly blockedCount: number;
}

export interface ParallelWorkItem {
  readonly id: string;
  readonly title: string;
  readonly status: string;
  readonly detail: string;
  readonly attention: boolean;
}

export interface FactBucketItem {
  readonly key: string;
  readonly label: string;
  readonly detail: string;
  readonly confidence: string;
  readonly value: unknown;
  readonly scopeId: string | null;
}

export interface TimelineEntry {
  readonly id: string;
  readonly at: string;
  readonly title: string;
  readonly detail: string;
  readonly kind: string;
}

export interface NavigatorModel {
  readonly currentStage: NavigatorStageDefinition;
  readonly currentStageStatus: NavigatorStageStatus;
  readonly stages: readonly NavigatorStageView[];
  readonly nextBestAction: NavigatorActionItem | null;
  readonly currentAction: NavigatorActionItem | null;
  readonly actions: readonly NavigatorActionItem[];
  readonly outstandingActions: readonly NavigatorActionItem[];
  readonly completedActions: readonly NavigatorActionItem[];
  readonly activeActions: readonly NavigatorActionItem[];
  readonly blockedActions: readonly NavigatorActionItem[];
  readonly parallelWork: readonly ParallelWorkItem[];
  readonly knownFacts: readonly FactBucketItem[];
  readonly suspectedFacts: readonly FactBucketItem[];
  readonly unknownFacts: readonly FactBucketItem[];
  readonly severity: string;
  readonly severityConfidence: string;
  readonly incidentStatus: string;
  readonly openCount: number;
  readonly blockedCount: number;
  readonly needsReviewCount: number;
}

function latestFacts(snapshot: CaseSnapshot): readonly Fact[] {
  const byKey = new Map<string, Fact>();
  for (const fact of snapshot.facts.filter((candidate) => candidate.status !== 'SUPERSEDED')) byKey.set(`${fact.scopeId ?? 'global'}:${fact.key}`, fact);
  return [...byKey.values()];
}

export function latestFact(snapshot: CaseSnapshot, key: string): Fact | null {
  return latestFacts(snapshot).filter((fact) => fact.key === key).toSorted((left, right) => (left.scopeId === null ? 0 : 1) - (right.scopeId === null ? 0 : 1) || right.revision - left.revision || right.recordedAt.localeCompare(left.recordedAt))[0] ?? null;
}

export function factPresentation(fact: Pick<FactBucketItem, 'label' | 'value'>): string {
  if (fact.value === false) return `No / ruled out — ${fact.label}`;
  if (fact.value === true) return `Yes — ${fact.label}`;
  if (fact.value !== null && fact.value !== undefined) return `${String(fact.value)} — ${fact.label}`;
  return fact.label;
}

export function factLabel(key: string): string {
  return FACT_LABELS[key] ?? key.replaceAll(/([a-z])([A-Z])/g, '$1 $2').replaceAll(/[._-]+/g, ' ');
}

export function actionWorkArea(action: Pick<ActionDefinition, 'id' | 'phase'>): NavigatorWorkArea {
  if (RECOGNIZE_ACTIONS.has(action.id)) return 'recognize';
  if (TRIAGE_ACTIONS.has(action.id)) return 'triage';
  if (UNDERSTAND_ACTIONS.has(action.id) || action.id.startsWith('H')) return 'understand';
  if (action.id.startsWith('C')) return 'contain';
  if (action.id.startsWith('E')) return 'eradicate';
  if (action.id.startsWith('V')) return 'recover';
  if (/^[MJL]/.test(action.id)) return 'learn';
  if (action.id.startsWith('X') || action.phase === 'EVIDENCE_RETENTION') return action.id.startsWith('H') ? 'understand' : 'parallel';
  if (action.phase === 'CONTAINMENT') return 'contain';
  if (action.phase === 'ERADICATION') return 'eradicate';
  if (action.phase === 'RECOVERY') return 'recover';
  if (action.phase === 'REMEDIATION' || action.phase === 'CLOSURE' || action.phase === 'POST_INCIDENT_REVIEW') return 'learn';
  if (action.phase === 'DETECTION') return 'triage';
  return 'parallel';
}

export function actionStatusLabel(state: ActionState): string {
  return {
    PROPOSED: 'Not started',
    READY: 'Ready',
    IN_PROGRESS: 'In progress',
    BLOCKED: 'Blocked',
    COMPLETED: 'Complete',
    DEFERRED: 'Deferred',
    NOT_APPLICABLE: 'Not applicable',
    WAIVED: 'Waived',
    CANCELLED: 'Cancelled',
    REVALIDATION_REQUIRED: 'Needs review'
  }[state];
}

function explicitStageStatus(snapshot: CaseSnapshot, stage: NavigatorStageId): NavigatorStageStatus | null {
  const fact = latestFact(snapshot, `navigator.stage.${stage}.status`);
  return fact && typeof fact.value === 'string' && STAGE_STATUSES.has(fact.value as NavigatorStageStatus) ? fact.value as NavigatorStageStatus : null;
}

function uniqueRecommendations(evaluation: EvaluationResult | null): readonly Recommendation[] {
  const seen = new Set<string>();
  return (evaluation?.recommendations ?? []).filter((item) => {
    if (seen.has(item.occurrenceKey)) return false;
    seen.add(item.occurrenceKey);
    return true;
  });
}

function humanRecommendationWhy(recommendation: Recommendation): string {
  const action = recommendation.actionDefinition;
  const reasons: string[] = [];
  if (action.executionRisk === 'SAFETY') reasons.push('This can affect human safety or essential continuity, so it must be assessed before lower-priority work.');
  else if (action.executionRisk === 'EVIDENCE_LOSS') reasons.push('Relevant evidence or observations may expire or change; acting now preserves later investigation and reporting options.');
  else if (action.executionRisk === 'BUSINESS_DISRUPTION') reasons.push('This can affect service continuity, so the response decision should be deliberate and authorized.');
  else if (action.executionRisk === 'PRIVILEGE_CHANGE') reasons.push('This affects trusted access or control planes, so it must be controlled and validated.');
  else reasons.push('This is currently relevant to the incident and remains outstanding.');

  if (recommendation.preconditions.length > 0) {
    reasons.push('It is waiting on earlier work; the dependency is shown below rather than being hidden.');
  } else if (recommendation.explanation.unknownPaths.length > 0) {
    reasons.push('CIRN is not treating unknown information as “no”; confirm, rule out or explicitly mark it unknown.');
  }
  return reasons.join(' ');
}

function itemFromRecommendation(snapshot: CaseSnapshot, recommendation: Recommendation): NavigatorActionItem {
  const instance = snapshot.actionInstances.find((candidate) => candidate.occurrenceKey === recommendation.occurrenceKey) ?? null;
  const state = instance?.state ?? recommendation.state;
  return {
    key: recommendation.occurrenceKey,
    actionDefinitionId: recommendation.actionDefinition.id,
    title: recommendation.actionDefinition.title,
    stage: actionWorkArea(recommendation.actionDefinition),
    state,
    statusLabel: actionStatusLabel(state),
    urgency: recommendation.urgency,
    ownerRole: recommendation.ownerRole,
    why: humanRecommendationWhy(recommendation),
    expectedOutcome: recommendation.completionProof[0] ?? recommendation.actionDefinition.completionChecks[0] ?? 'A recorded operational result.',
    steps: guidanceForAction(recommendation.actionDefinition).steps,
    completionProof: guidanceForAction(recommendation.actionDefinition).completionProof,
    cautions: guidanceForAction(recommendation.actionDefinition).cautions,
    preconditions: recommendation.preconditions,
    evidenceRequirements: recommendation.evidenceRequirements,
    instance,
    recommendation,
    staleReason: recommendation.staleReason
  };
}

function itemFromInstance(snapshot: CaseSnapshot, instance: ActionInstance, actions: readonly ActionDefinition[]): NavigatorActionItem {
  const definition = actions.find((action) => action.id === instance.actionDefinitionId);
  return {
    key: instance.occurrenceKey,
    actionDefinitionId: instance.actionDefinitionId,
    title: definition?.title ?? instance.actionDefinitionId,
    stage: definition ? actionWorkArea(definition) : 'parallel',
    state: instance.state,
    statusLabel: actionStatusLabel(instance.state),
    urgency: definition?.urgency ?? 'NORMAL',
    ownerRole: definition?.ownerRole ?? 'INCIDENT_COMMANDER',
    why: definition ? `Recorded instance of ${definition.title}.` : 'Recorded action instance.',
    expectedOutcome: instance.completionResult ?? definition?.completionChecks[0] ?? 'A recorded operational result.',
    steps: definition ? guidanceForAction(definition).steps : [],
    completionProof: definition ? guidanceForAction(definition).completionProof : [],
    cautions: definition ? guidanceForAction(definition).cautions : [],
    preconditions: [],
    evidenceRequirements: definition?.evidenceKinds ?? [],
    instance,
    recommendation: null,
    staleReason: instance.state === 'REVALIDATION_REQUIRED' ? instance.revalidationReason : null
  };
}

function stageView(snapshot: CaseSnapshot, definition: NavigatorStageDefinition, items: readonly NavigatorActionItem[], nextBest: NavigatorActionItem | null): NavigatorStageView {
  const stageItems = items.filter((item) => item.stage === definition.id);
  const explicit = explicitStageStatus(snapshot, definition.id);
  const openCount = stageItems.filter((item) => !TERMINAL_ACTION_STATES.has(item.state) && item.state !== 'DEFERRED').length;
  const completedCount = stageItems.filter((item) => item.state === 'COMPLETED').length;
  const blockedCount = stageItems.filter((item) => item.instance !== null && item.state === 'BLOCKED').length;
  const touched = stageItems.filter((item) => item.instance !== null);
  let derived: NavigatorStageStatus = 'NOT_STARTED';
  if (touched.some((item) => item.state === 'REVALIDATION_REQUIRED')) derived = 'NEEDS_REVIEW';
  else if (blockedCount > 0) derived = 'BLOCKED';
  else if (touched.some((item) => item.state === 'IN_PROGRESS' || item.state === 'READY')) derived = 'IN_PROGRESS';
  else if (completedCount > 0) derived = 'IN_PROGRESS';
  else if (nextBest?.stage === definition.id && stageItems.some((item) => item.recommendation !== null && item.state !== 'BLOCKED' && !TERMINAL_ACTION_STATES.has(item.state) && item.state !== 'DEFERRED')) derived = 'NEXT';
  return { definition, status: explicit ?? derived, explicit: explicit !== null, openCount, completedCount, blockedCount };
}

function inferCurrentStage(snapshot: CaseSnapshot, items: readonly NavigatorActionItem[], nextBest: NavigatorActionItem | null): NavigatorStageDefinition {
  const attentionStates = new Set<ActionState>(['IN_PROGRESS', 'READY', 'BLOCKED', 'REVALIDATION_REQUIRED']);
  const activeStage = [...NAVIGATOR_STAGES].reverse().find((stage) => (
    items.some((item) => item.stage === stage.id && item.instance !== null && attentionStates.has(item.state))
    || ['IN_PROGRESS', 'BLOCKED', 'NEEDS_REVIEW'].includes(explicitStageStatus(snapshot, stage.id) ?? '')
  ));
  let inferred: NavigatorStageId = activeStage?.id ?? (nextBest && nextBest.stage !== 'parallel' ? nextBest.stage : 'recognize');
  if (!activeStage && !nextBest) {
    if (snapshot.correctiveActions.length > 0 || snapshot.decisions.some((decision) => decision.kind === 'CLOSURE')) inferred = 'learn';
    else if (snapshot.serviceTracks.some((track) => ['RECOVERY_IN_PROGRESS', 'MONITORING', 'ACCEPTED', 'HANDED_OVER'].includes(track.state))) inferred = 'recover';
    else if (snapshot.decisions.some((decision) => decision.kind === 'CONTAINMENT_AUTHORIZATION')) inferred = 'contain';
    else if (snapshot.evidence.length > 0) inferred = 'understand';
  }
  return NAVIGATOR_STAGES.find((stage) => stage.id === inferred) ?? NAVIGATOR_STAGES[0]!;
}

function factBucket(snapshot: CaseSnapshot): Pick<NavigatorModel, 'knownFacts' | 'suspectedFacts' | 'unknownFacts'> {
  const items = latestFacts(snapshot)
    .filter((fact) => !fact.key.startsWith('navigator.stage.'))
    .map((fact) => ({ key: fact.key, label: factLabel(fact.key), detail: fact.observation, confidence: fact.confidence, status: fact.status, value: fact.value, scopeId: fact.scopeId }));
  return {
    knownFacts: items.filter((fact) => fact.status === 'CONFIRMED' || fact.status === 'REFUTED').map(({ status: _status, ...fact }) => fact),
    suspectedFacts: items.filter((fact) => fact.status === 'ASSERTED' || fact.status === 'DISPUTED' || fact.confidence === 'LOW').map(({ status: _status, ...fact }) => fact),
    unknownFacts: items.filter((fact) => fact.status === 'UNKNOWN' || fact.value === null).map(({ status: _status, ...fact }) => fact)
  };
}

function parallelWork(snapshot: CaseSnapshot, evaluation: EvaluationResult | null): readonly ParallelWorkItem[] {
  const volatileEvidence = snapshot.evidence.filter((item) => item.volatileDataRisk && item.preservationStatus !== 'INDEPENDENTLY_VERIFIED').length;
  const draftCommunications = snapshot.communications.filter((item) => item.deliveryStatus === 'DRAFT').length;
  const openServices = snapshot.serviceTracks.filter((track) => !['ACCEPTED', 'HANDED_OVER', 'NOT_APPLICABLE'].includes(track.state)).length;
  const dueClocks = (evaluation?.clocks ?? []).filter((clock) => ['DUE_SOON', 'OVERDUE'].includes(clock.currentState)).length;
  const handoverFacts = snapshot.facts.filter((fact) => fact.status !== 'SUPERSEDED' && fact.key.startsWith('handover.'));
  const supplierActive = snapshot.facts.some((fact) => fact.status !== 'SUPERSEDED' && fact.key === 'scenario.sup.active' && fact.value === true);
  const wellbeing = snapshot.facts.find((fact) => fact.status !== 'SUPERSEDED' && fact.key === 'responder.wellbeing');
  const bcImpact = snapshot.facts.find((fact) => fact.status !== 'SUPERSEDED' && fact.key === 'criticalServiceAffected' && fact.value === true);
  return [
    { id: 'evidence', title: 'Evidence preservation', status: snapshot.evidence.length === 0 ? 'Not started' : volatileEvidence > 0 ? 'Needs attention' : 'In progress', detail: snapshot.evidence.length === 0 ? 'No evidence references recorded.' : `${snapshot.evidence.length} reference${snapshot.evidence.length === 1 ? '' : 's'}; ${volatileEvidence} volatile item${volatileEvidence === 1 ? '' : 's'} need verification.`, attention: volatileEvidence > 0 },
    { id: 'communication', title: 'Stakeholder communication', status: snapshot.communications.length === 0 ? 'Not started' : draftCommunications > 0 ? 'Drafting' : 'Recorded', detail: snapshot.communications.length === 0 ? 'No stakeholder updates recorded.' : `${snapshot.communications.length} communication${snapshot.communications.length === 1 ? '' : 's'}; ${draftCommunications} draft${draftCommunications === 1 ? '' : 's'}.`, attention: draftCommunications > 0 },
    { id: 'recovery', title: 'Service recovery', status: snapshot.serviceTracks.length === 0 ? 'Not started' : openServices > 0 ? 'In progress' : 'Accepted', detail: snapshot.serviceTracks.length === 0 ? 'No services tracked.' : `${snapshot.serviceTracks.length} service${snapshot.serviceTracks.length === 1 ? '' : 's'} tracked; ${openServices} not yet accepted.`, attention: openServices > 0 },
    { id: 'legal', title: 'Regulatory assessment', status: (evaluation?.clocks.length ?? 0) === 0 ? 'Not assessed' : dueClocks > 0 ? 'Attention needed' : 'Tracked', detail: (evaluation?.clocks.length ?? 0) === 0 ? 'No active regulatory clock assessment.' : `${evaluation?.clocks.length ?? 0} clock${(evaluation?.clocks.length ?? 0) === 1 ? '' : 's'} tracked; ${dueClocks} due soon or overdue.`, attention: dueClocks > 0 },
    { id: 'supplier', title: 'Supplier / third party', status: supplierActive ? 'Active coordination needed' : 'Not indicated', detail: supplierActive ? 'A supplier incident type is active; preserve supplier notices, establish contacts and record independent status evidence.' : 'No supplier scenario currently active.', attention: supplierActive },
    { id: 'continuity', title: 'Business continuity', status: bcImpact ? 'Critical service affected' : 'Not indicated', detail: bcImpact ? 'Critical service impact is confirmed or suspected; align response with continuity ownership, workarounds and recovery priorities.' : 'No critical-service continuity impact currently recorded.', attention: Boolean(bcImpact) },
    { id: 'handover', title: 'Team / shift handover', status: handoverFacts.length ? 'Recorded' : 'Not recorded', detail: handoverFacts.length ? `${handoverFacts.length} handover/briefing fact${handoverFacts.length === 1 ? '' : 's'} recorded.` : 'No current handover or next-briefing note.', attention: handoverFacts.length === 0 && snapshot.actionInstances.length > 2 },
    { id: 'wellbeing', title: 'Responder wellbeing / staffing', status: wellbeing ? 'Noted' : 'Not assessed', detail: wellbeing ? String(wellbeing.observation) : 'No fatigue, rotation, staffing or coverage note recorded.', attention: !wellbeing && snapshot.actionInstances.length > 4 }
  ];
}

export function buildNavigatorModel(snapshot: CaseSnapshot, evaluation: EvaluationResult | null, actions: readonly ActionDefinition[]): NavigatorModel {
  const recommendationItems = uniqueRecommendations(evaluation).map((item) => itemFromRecommendation(snapshot, item));
  const byOccurrence = new Map<string, NavigatorActionItem>();
  for (const item of recommendationItems) byOccurrence.set(item.key, item);
  for (const instance of snapshot.actionInstances) {
    if (!byOccurrence.has(instance.occurrenceKey)) byOccurrence.set(instance.occurrenceKey, itemFromInstance(snapshot, instance, actions));
  }
  const items = [...byOccurrence.values()];
  const outstanding = items.filter((item) => item.recommendation !== null && !TERMINAL_ACTION_STATES.has(item.state) && !['DEFERRED', 'BLOCKED'].includes(item.state));
  const nextBest = outstanding[0] ?? null;
  const completed = items.filter((item) => item.state === 'COMPLETED');
  const active = items.filter((item) => item.instance !== null && ACTIVE_ACTION_STATES.has(item.state));
  const blocked = items.filter((item) => item.instance !== null && item.state === 'BLOCKED');
  const stages = NAVIGATOR_STAGES.map((stage) => stageView(snapshot, stage, items, nextBest));
  const currentStage = inferCurrentStage(snapshot, items, nextBest);
  const currentStageView = stages.find((stage) => stage.definition.id === currentStage.id);
  const facts = factBucket(snapshot);
  const currentAction = items
    .filter((item) => item.instance !== null && item.state === 'IN_PROGRESS')
    .toSorted((left, right) => (right.instance?.updatedAt ?? '').localeCompare(left.instance?.updatedAt ?? ''))[0] ?? null;
  return {
    currentStage,
    currentStageStatus: currentStageView?.status ?? 'NOT_STARTED',
    stages,
    nextBestAction: nextBest,
    currentAction,
    actions: items,
    outstandingActions: outstanding,
    completedActions: completed,
    activeActions: active,
    blockedActions: blocked,
    parallelWork: parallelWork(snapshot, evaluation),
    ...facts,
    severity: snapshot.incident.severityAccepted ?? evaluation?.severity.severity ?? 'Not yet assessed',
    severityConfidence: evaluation?.candidateClassifications.find((item) => item.kind === 'SEVERITY')?.confidence ?? 'UNKNOWN',
    incidentStatus: snapshot.incident.status,
    openCount: outstanding.length,
    blockedCount: blocked.length,
    needsReviewCount: items.filter((item) => item.state === 'REVALIDATION_REQUIRED').length
  };
}

function payloadEntity(event: CaseJournalEvent, key: string): Record<string, unknown> | null {
  const value = event.payload[key];
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export function buildTimeline(snapshot: CaseSnapshot, events: readonly CaseJournalEvent[], actions: readonly ActionDefinition[]): readonly TimelineEntry[] {
  const entries: TimelineEntry[] = [{
    id: `created:${snapshot.incident.id}`,
    at: snapshot.incident.createdAt,
    title: 'Incident workspace started',
    detail: snapshot.incident.shortObservation,
    kind: 'incident'
  }];
  for (const event of events) {
    if (event.eventType === 'CASE_CREATED') continue;
    let title: string;
    let detail: string;
    if (event.eventType === 'ACTION_INSTANCE_UPSERTED') {
      const entity = payloadEntity(event, 'actionInstance');
      const actionId = String(entity?.actionDefinitionId ?? '');
      const state = String(entity?.state ?? 'updated');
      title = `${actions.find((action) => action.id === actionId)?.title ?? actionId}: ${actionStatusLabel(state as ActionState)}`;
      detail = String(entity?.completionResult ?? entity?.deferredReason ?? entity?.revalidationReason ?? '');
    } else if (event.eventType === 'FACT_RECORDED' || event.eventType === 'FACT_CORRECTED') {
      const entity = payloadEntity(event, 'fact');
      title = `Assessment updated: ${factLabel(String(entity?.key ?? 'unknown'))}`;
      detail = String(entity?.observation ?? '');
    } else if (event.eventType === 'DECISION_RECORDED') {
      const entity = payloadEntity(event, 'decision');
      title = `Decision recorded: ${String(entity?.title ?? 'untitled')}`;
      detail = String(entity?.rationale ?? '');
    } else if (event.eventType === 'EVIDENCE_REGISTERED') {
      const entity = payloadEntity(event, 'evidence');
      title = `Evidence registered: ${String(entity?.title ?? 'untitled')}`;
      detail = String(entity?.externalLocationReference ?? '');
    } else if (event.eventType === 'COMMUNICATION_UPSERTED') {
      const entity = payloadEntity(event, 'communication');
      title = `Communication: ${String(entity?.audience ?? 'stakeholders')}`;
      detail = String(entity?.purpose ?? '');
    } else if (event.eventType === 'SERVICE_TRACK_UPSERTED') {
      const entity = payloadEntity(event, 'serviceTrack');
      title = `Service recovery: ${String(entity?.serviceName ?? 'service')}`;
      detail = String(entity?.state ?? '').replaceAll('_', ' ');
    } else if (event.eventType === 'CORRECTIVE_ACTION_UPSERTED') {
      const entity = payloadEntity(event, 'correctiveAction');
      title = 'Improvement action recorded';
      detail = String(entity?.causeFinding ?? '');
    } else {
      continue;
    }
    entries.push({ id: event.id, at: event.occurredAt, title, detail, kind: event.eventType });
  }
  return entries.sort((left, right) => left.at.localeCompare(right.at));
}
