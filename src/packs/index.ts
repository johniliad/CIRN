import type { ActionDefinition, RuleDefinition } from '@/domain/actionTypes';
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

const BASELINE_RULES: readonly [string, string, string, boolean][] = [
  ['R-SAFE-01', 'D02', 'facts.safetyConsequenceCredible', true],
  ['R-LEAD-01', 'D03', 'facts.leadAssigned', false],
  ['R-EVID-01', 'D09', 'facts.relevantEvidenceIdentified', true],
  ['R-EVID-02', 'D09', 'facts.relevantLogsNearExpiry', true],
  ['R-PRIV-01', 'D10', 'facts.personalDataExposureCredible', true],
  ['R-REG-01', 'D05', 'facts.possibleSignificantIncident', true],
  ['R-BC-01', 'D12', 'facts.criticalServiceAffected', true],
  ['R-ID-01', 'D15', 'facts.controlPlaneCompromised', true],
  ['R-SCOPE-01', 'D06', 'facts.confirmedNewAffectedService', true],
  ['R-CONT-01', 'C07', 'facts.containmentActionRecorded', true],
  ['R-REC-01', 'V01', 'facts.recoveryRequested', true],
  ['R-REC-02', 'E06', 'facts.postRestoreCompromiseFound', true],
  ['R-CLOSE-01', 'L01', 'facts.closureRequested', true],
  ['R-PIR-01', 'J01', 'facts.operationalClosureRecorded', true],
  ['R-HOLD-01', 'H05', 'facts.activeHoldIntersectsEvidenceScope', true],
  ['R-OFF-01', 'X07', 'facts.sessionLossRisk', true],
  ['R-CLOCK-01', 'D05', 'facts.deadlineAnchorMissingOrDisputed', true],
  ['R-UPDATE-01', 'X05', 'facts.newMethodologyAvailable', true],
];

function baselineRules(actions: readonly ActionDefinition[]): RuleDefinition[] {
  const byId = new Map(actions.map((action) => [action.id, action]));
  return BASELINE_RULES.map(([ruleId, actionId, path, value]) => {
    const action = byId.get(actionId);
    if (!action) throw new Error(`Baseline rule ${ruleId} references missing action ${actionId}.`);
    return {
      id: ruleId,
      actionDefinitionId: actionId,
      predicate: { op: 'eq', path, value },
      unknownBehavior: 'ASK',
      priorityClass: ruleId === 'R-SAFE-01' ? 'SAFETY' : ruleId.startsWith('R-EVID') || ruleId === 'R-CLOCK-01' ? 'LEGAL_OR_EVIDENCE_URGENT' : ruleId === 'R-ID-01' ? 'CONTROL_TRUST' : ruleId === 'R-BC-01' || ruleId === 'R-SCOPE-01' ? 'CRITICAL_QUESTION' : 'NORMAL',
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
