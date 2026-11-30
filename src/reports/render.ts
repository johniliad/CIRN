import type { CaseSnapshot } from '@/domain/types';
import type { ActionDefinition } from '@/domain/actionTypes';
import { buildNavigatorModel, factPresentation, incidentLifecycleLabel, type NavigatorModel, type TimelineEntry } from '@/navigator/model';
import type { EvaluationResult } from '@/rules/engine';
import { watermarkTrainingReport } from '@/training/exercise';

function list(lines: readonly string[], empty = 'None recorded.'): string {
  return lines.length ? lines.map((line) => `- ${line}`).join('\n') : `- ${empty}`;
}

function singleLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function humanFactKey(key: string): string {
  const text = key.replaceAll(/([a-z])([A-Z])/g, '$1 $2').replaceAll(/[._-]+/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function actionLine(item: NavigatorModel['actions'][number]): string {
  const result = item.instance?.completionResult ?? '';
  const lines = result.split('\n').filter(Boolean);
  const uncertainty = lines.find((line) => line.startsWith('Explicit uncertainty at completion:'));
  const details = lines.slice(1).filter((line) => !line.startsWith('Explicit uncertainty at completion:'));
  return `${item.title} — ${item.statusLabel}${lines[0] ? `; ${lines[0]}` : ''}${details.length ? `; ${details.join('; ')}` : ''}${uncertainty ? `; ${uncertainty}` : ''}`;
}

export function renderMarkdownReport(
  snapshot: CaseSnapshot,
  evaluation: EvaluationResult | null = null,
  navigatorModel: NavigatorModel | null = null,
  actions: readonly ActionDefinition[] = [],
  timeline: readonly TimelineEntry[] = []
): string {
  const incident = snapshot.incident;
  const model = navigatorModel ?? buildNavigatorModel(snapshot, evaluation, actions);
  const active = model.activeActions.filter((item) => item.state !== 'BLOCKED');
  const recovery = snapshot.serviceTracks.map((track) => `${track.serviceName}: ${track.state.replaceAll('_', ' ').toLowerCase()}`);
  const operationalFacts = snapshot.facts.filter((fact) => fact.status !== 'SUPERSEDED' && /^(scope\.|impact\.|responder\.)/u.test(fact.key)).map((fact) => `${humanFactKey(fact.key)}: ${String(fact.value ?? 'unknown')}`);
  const followUps = snapshot.facts.filter((fact) => fact.status !== 'SUPERSEDED' && fact.key.startsWith('followup.action.')).map((fact) => fact.observation);
  const handover = snapshot.facts.filter((fact) => fact.status !== 'SUPERSEDED' && fact.key.startsWith('handover.')).map((fact) => fact.observation);
  const decisions = snapshot.decisions.map((decision) => `${decision.kind.replaceAll('_', ' ').toLowerCase()}: ${decision.title} — ${decision.rationale}`);
  const clocks = (evaluation?.clocks ?? []).map((clock) => `${clock.obligationId}: ${clock.currentState.replaceAll('_', ' ').toLowerCase()}${clock.unadjustedDueUtc ? `; due ${clock.unadjustedDueUtc}` : ''}${clock.provisionalReason ? `; provisional — ${clock.provisionalReason}` : ''}`);
  const communications = snapshot.communications.map((item) => `${item.audience}: ${item.purpose} — ${item.deliveryStatus.replaceAll('_', ' ').toLowerCase()}`);
  const blockers = model.blockedActions.map((item) => `${item.title}: ${item.instance?.deferredReason ?? 'blocked'}`);
  const report = `# CIRN status report: ${incident.title}

Generated at: ${new Date().toISOString()}
Session-only source: this report was generated from data present in the current browser tab session. CIRN did not transmit it externally.

## Incident overview

- Incident: ${incident.title}
- Activation state: ${incidentLifecycleLabel(model.incidentStatus)}
- Working type(s): ${incident.workingTypes.join(', ').replaceAll('_', ' ').toLowerCase()}
- Severity: ${String(model.severity).toLowerCase()} (${model.severityConfidence.toLowerCase()} confidence)
- Current response position: ${model.currentStage.title}
- Current stage status: ${model.currentStageStatus.replaceAll('_', ' ').toLowerCase()}

## Executive situation

${incident.shortObservation}

Open work: ${model.openCount}; blocked: ${model.blockedCount}; needs review: ${model.needsReviewCount}; completed: ${model.completedActions.length}.

## What has been completed

${list(model.completedActions.map(actionLine), 'No completed response actions recorded yet.')}

## What is in progress

${list(active.map(actionLine), 'No active response actions recorded.')}

## What comes next

${model.nextBestAction ? `- ${model.nextBestAction.title} — ${model.nextBestAction.urgency.toLowerCase()} priority. ${model.nextBestAction.why}` : '- No deterministic next action is currently outstanding. Review the situation and record new information.'}
${list(model.outstandingActions.filter((item) => item !== model.nextBestAction).slice(0, 5).map((item) => `Other outstanding: ${item.title} — ${item.statusLabel}`), 'No additional outstanding deterministic actions.')}

## Response journey status

${list(model.stages.map((stage) => `${stage.definition.title}: ${stage.status.replaceAll('_', ' ').toLowerCase()}${stage.explicit ? ' (explicitly set)' : ''}`), 'No response stage status available.')}

## Known impact and facts

${list(model.knownFacts.map((fact) => factPresentation(fact)), 'No confirmed facts recorded yet.')}

## Scope, impact and responder operation

${list(operationalFacts, 'No structured impact, scope or responder-operation facts recorded yet.')}

## Suspected impact

${list(model.suspectedFacts.map((fact) => factPresentation(fact)), 'No suspected facts recorded yet.')}

## Unknowns / open questions

${list(model.unknownFacts.map((fact) => factPresentation(fact)), 'No explicit unknowns recorded yet.')}

## Containment / eradication / recovery status

- Containment: ${model.stages.find((stage) => stage.definition.id === 'contain')?.status.replaceAll('_', ' ').toLowerCase() ?? 'not started'}
- Eradication: ${model.stages.find((stage) => stage.definition.id === 'eradicate')?.status.replaceAll('_', ' ').toLowerCase() ?? 'not started'}
- Recovery: ${model.stages.find((stage) => stage.definition.id === 'recover')?.status.replaceAll('_', ' ').toLowerCase() ?? 'not started'}
${list(recovery, 'No service recovery tracks recorded.')}

## Notifications / escalations

${list(communications, 'No stakeholder communications recorded yet.')}

## Regulatory clocks / deadlines

${list(clocks, 'No active regulatory clocks assessed.')}

## Accountable decisions

${list(decisions, 'No decisions recorded yet.')}

## Follow-up required

${list(followUps, 'No explicit action follow-up markers recorded.')}

## Handover / continuity notes

${list(handover, 'No handover notes recorded yet.')}

## Blockers

${list(blockers, 'No blockers recorded.')}

## Timeline

${list(timeline.map((entry) => `${entry.at} — ${entry.title}${entry.detail ? `: ${singleLine(entry.detail)}` : ''}`), 'No timeline entries available beyond the current session snapshot.')}

## Evidence / references

${list(snapshot.evidence.map((item) => `${item.title}: ${item.externalLocationReference} (${item.preservationStatus.replaceAll('_', ' ').toLowerCase()})`), 'No evidence references recorded yet.')}

## Corrective actions / lessons

${list(snapshot.correctiveActions.map((item) => `${item.causeFinding}: ${item.plannedControlChange}`), 'No corrective actions recorded yet.')}
`;
  return incident.caseMode === 'TRAINING' ? watermarkTrainingReport(report) : report;
}
