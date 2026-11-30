import type { ActionDefinition, Predicate, RuleDefinition, RulePriorityClass, UnknownBehavior } from '@/domain/actionTypes';
import { parseAction } from '@/domain/schemas';
import type { MethodologyPack } from '@/rules/engine';
import manifestJson from '@/packs/manifest.json';
import preparation from '@/packs/actions/preparation.json';
import detection from '@/packs/actions/detection.json';
import containment from '@/packs/actions/containment.json';
import eradication from '@/packs/actions/eradication.json';
import recovery from '@/packs/actions/recovery.json';
import remediation from '@/packs/actions/remediation.json';
import closure from '@/packs/actions/closure.json';
import review from '@/packs/actions/review.json';
import evidence from '@/packs/actions/evidence.json';
import crosscut from '@/packs/actions/crosscut.json';
import ransomware from '@/packs/scenarios/ransomware.json';
import phishing from '@/packs/scenarios/phishing.json';
import personalData from '@/packs/scenarios/personal-data.json';
import ddos from '@/packs/scenarios/ddos.json';
import endpoint from '@/packs/scenarios/endpoint.json';
import cloud from '@/packs/scenarios/cloud.json';
import supplier from '@/packs/scenarios/supplier.json';
import insider from '@/packs/scenarios/insider.json';
import { assertPackReady, type PackManifest } from '@/packs/manifest';
import { loadObligationDefinitions } from '@/legal/packs';

const actionFiles = [preparation, detection, containment, eradication, recovery, remediation, closure, review, evidence, crosscut];
const scenarioFiles = [ransomware, phishing, personalData, ddos, endpoint, cloud, supplier, insider];

function actionsFromFiles(): ActionDefinition[] {
  const actions = [
    ...actionFiles.flatMap((file) => file.actions),
    ...scenarioFiles.flatMap((file) => file.actions),
  ];
  return actions.map((action) => parseAction(action));
}

function genericRules(actions: readonly ActionDefinition[]): RuleDefinition[] {
  return actions.map((action) => ({
    id: `RULE-${action.id}`,
    actionDefinitionId: action.id,
    predicate: action.predicate,
    unknownBehavior: 'ASSUME_FALSE',
    priorityClass: action.executionRisk === 'SAFETY' ? 'SAFETY' : action.executionRisk === 'EVIDENCE_LOSS' ? 'LEGAL_OR_EVIDENCE_URGENT' : action.executionRisk === 'PRIVILEGE_CHANGE' ? 'CONTROL_TRUST' : action.workflowGate === 'REQUIRED_FOR_TRANSITION' ? 'GATE_BLOCKER' : 'NORMAL',
    resultTemplate: `${action.title} is requested for the current incident scope.`,
    sourceMappings: action.sourceMappings,
    fixtureId: `ACTION-${action.id}`,
  }));
}

function actionInState(actionDefinitionId: string, state: 'COMPLETED' | 'WAIVED' | 'NOT_APPLICABLE' | 'CANCELLED'): Predicate {
  return { op: 'actionState', actionDefinitionId, scopeId: null, state };
}

function actionNotFinished(actionDefinitionId: string): Predicate {
  return {
    op: 'not',
    operand: {
      op: 'any',
      operands: [
        actionInState(actionDefinitionId, 'COMPLETED'),
        actionInState(actionDefinitionId, 'WAIVED'),
        actionInState(actionDefinitionId, 'NOT_APPLICABLE'),
        actionInState(actionDefinitionId, 'CANCELLED')
      ]
    }
  };
}

type BaselineRuleSpec = readonly [string, string, Predicate, UnknownBehavior, RulePriorityClass];

const BASELINE_RULES: readonly BaselineRuleSpec[] = [
  ['R-SAFE-01', 'D02', actionNotFinished('D02'), 'ASSUME_FALSE', 'SAFETY'],
  ['R-EVID-01', 'D09', actionNotFinished('D09'), 'ASSUME_FALSE', 'LEGAL_OR_EVIDENCE_URGENT'],
  ['R-LEAD-01', 'D03', actionNotFinished('D03'), 'ASSUME_FALSE', 'CRITICAL_QUESTION'],
  ['R-REG-01', 'D08', actionNotFinished('D08'), 'ASSUME_FALSE', 'CRITICAL_QUESTION'],
  ['R-CONT-01', 'C01', { op: 'any', operands: [
    { op: 'eq', path: 'facts.possibleSignificantIncident', value: true },
    { op: 'eq', path: 'facts.containmentActionRecorded', value: true },
    { op: 'actionState', actionDefinitionId: 'D08', scopeId: null, state: 'COMPLETED' }
  ] }, 'ASSUME_FALSE', 'CONTROL_TRUST'],
  ['R-CONT-02', 'C02', { op: 'all', operands: [
    { op: 'actionState', actionDefinitionId: 'C01', scopeId: null, state: 'COMPLETED' },
    actionNotFinished('C02')
  ] }, 'ASSUME_FALSE', 'CONTROL_TRUST'],
  ['R-CONT-03', 'C03', { op: 'all', operands: [
    { op: 'actionState', actionDefinitionId: 'C01', scopeId: null, state: 'COMPLETED' },
    actionNotFinished('C03')
  ] }, 'ASSUME_FALSE', 'CONTROL_TRUST'],
  ['R-CONT-04', 'C04', { op: 'eq', path: 'facts.controlPlaneCompromised', value: true }, 'ASSUME_FALSE', 'CONTROL_TRUST'],
  ['R-BC-01', 'D12', actionNotFinished('D12'), 'ASSUME_FALSE', 'CRITICAL_QUESTION'],
  ['R-SCOPE-01', 'D06', actionNotFinished('D06'), 'ASSUME_FALSE', 'CRITICAL_QUESTION'],
  ['R-PRIV-01', 'D10', actionNotFinished('D10'), 'ASSUME_FALSE', 'NORMAL'],
  ['R-ID-01', 'D15', actionNotFinished('D15'), 'ASSUME_FALSE', 'NORMAL'],
  ['R-EVID-02', 'D09', { op: 'eq', path: 'facts.relevantLogsNearExpiry', value: true }, 'ASSUME_FALSE', 'LEGAL_OR_EVIDENCE_URGENT'],
  ['R-REC-01', 'V01', { op: 'eq', path: 'facts.recoveryRequested', value: true }, 'ASSUME_FALSE', 'NORMAL'],
  ['R-REC-02', 'E06', { op: 'eq', path: 'facts.postRestoreCompromiseFound', value: true }, 'ASSUME_FALSE', 'CONTROL_TRUST'],
  ['R-CLOSE-01', 'L01', { op: 'eq', path: 'facts.closureRequested', value: true }, 'ASSUME_FALSE', 'NORMAL'],
  ['R-PIR-01', 'J01', { op: 'eq', path: 'facts.operationalClosureRecorded', value: true }, 'ASSUME_FALSE', 'NORMAL'],
  ['R-HOLD-01', 'H05', { op: 'eq', path: 'facts.activeHoldIntersectsEvidenceScope', value: true }, 'ASSUME_FALSE', 'LEGAL_OR_EVIDENCE_URGENT'],
  ['R-OFF-01', 'X07', { op: 'eq', path: 'facts.sessionLossRisk', value: true }, 'ASSUME_FALSE', 'NORMAL'],
  ['R-CLOCK-01', 'X03', { op: 'eq', path: 'facts.deadlineAnchorMissingOrDisputed', value: true }, 'ASSUME_FALSE', 'LEGAL_OR_EVIDENCE_URGENT'],
  ['R-LOOP-01', 'X05', { op: 'any', operands: [
    { op: 'eq', path: 'facts.confirmedNewAffectedService', value: true },
    { op: 'eq', path: 'facts.postRestoreCompromiseFound', value: true }
  ] }, 'ASSUME_FALSE', 'CRITICAL_QUESTION'],
  ['R-UPDATE-01', 'X05', { op: 'eq', path: 'facts.newMethodologyAvailable', value: true }, 'ASSUME_FALSE', 'NORMAL']
]

function baselineRules(actions: readonly ActionDefinition[]): RuleDefinition[] {
  const byId = new Map(actions.map((action) => [action.id, action]));
  return BASELINE_RULES.map(([ruleId, actionId, predicate, unknownBehavior, priorityClass]) => {
    const action = byId.get(actionId);
    if (!action) throw new Error(`Baseline rule ${ruleId} references missing action ${actionId}.`);
    return {
      id: ruleId,
      actionDefinitionId: actionId,
      predicate,
      unknownBehavior,
      priorityClass,
      resultTemplate: `${ruleId} requires ${action.title}.`,
      sourceMappings: action.sourceMappings,
      fixtureId: ruleId,
    } as RuleDefinition;
  });
}

export function loadBundledPack(): MethodologyPack {
  const actions = actionsFromFiles();
  assertPackReady(manifestJson as PackManifest, actions);
  return {
    id: manifestJson.id,
    version: manifestJson.version,
    actions,
    rules: [...genericRules(actions), ...baselineRules(actions)],
    legalObligations: loadObligationDefinitions(),
  };
}

export const bundledPackManifest = manifestJson as PackManifest;
