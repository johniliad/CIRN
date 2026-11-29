import type { CaseSnapshot } from '@/domain/types';
import type { ActionDefinition } from '@/domain/actionTypes';
import { buildNavigatorModel, type NavigatorModel, type TimelineEntry } from '@/navigator/model';
import type { EvaluationResult } from '@/rules/engine';
import { watermarkTrainingReport } from '@/training/exercise';

function list(lines: readonly string[], empty = 'None recorded.'): string {
  return lines.length ? lines.map((line) => `- ${line}`).join('\n') : `- ${empty}`;
}

function actionLine(item: NavigatorModel['actions'][number]): string {
  return `${item.title} — ${item.statusLabel}${item.instance?.completionResult ? `; ${item.instance.completionResult.split('\n')[0]}` : ''}`;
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
  const communications = snapshot.communications.map((item) => `${item.audience}: ${item.purpose} — ${item.deliveryStatus.replaceAll('_', ' ').toLowerCase()}`);
  const blockers = model.blockedActions.map((item) => `${item.title}: ${item.instance?.deferredReason ?? 'blocked'}`);
  const report = `# CIRN status report: ${incident.title}

Generated at: ${new Date().toISOString()}
Session-only source: this report was generated from data present in the current browser tab session. CIRN did not transmit it externally.

## Incident overview

- Incident: ${incident.title}
- Status: ${model.incidentStatus.toLowerCase()}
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

## Known impact and facts

${list(model.knownFacts.map((fact) => fact.label), 'No confirmed facts recorded yet.')}

## Suspected impact

${list(model.suspectedFacts.map((fact) => fact.label), 'No suspected facts recorded yet.')}

## Unknowns / open questions

${list(model.unknownFacts.map((fact) => fact.label), 'No explicit unknowns recorded yet.')}

## Containment / eradication / recovery status

- Containment: ${model.stages.find((stage) => stage.definition.id === 'contain')?.status.replaceAll('_', ' ').toLowerCase() ?? 'not started'}
- Eradication: ${model.stages.find((stage) => stage.definition.id === 'eradicate')?.status.replaceAll('_', ' ').toLowerCase() ?? 'not started'}
- Recovery: ${model.stages.find((stage) => stage.definition.id === 'recover')?.status.replaceAll('_', ' ').toLowerCase() ?? 'not started'}
${list(recovery, 'No service recovery tracks recorded.')}

## Notifications / escalations

${list(communications, 'No stakeholder communications recorded yet.')}

## Blockers

${list(blockers, 'No blockers recorded.')}

## Timeline

${list(timeline.map((entry) => `${entry.at} — ${entry.title}`), 'No timeline entries available beyond the current session snapshot.')}

## Evidence / references

${list(snapshot.evidence.map((item) => `${item.title}: ${item.externalLocationReference} (${item.preservationStatus.replaceAll('_', ' ').toLowerCase()})`), 'No evidence references recorded yet.')}

## Corrective actions / lessons

${list(snapshot.correctiveActions.map((item) => `${item.causeFinding}: ${item.plannedControlChange}`), 'No corrective actions recorded yet.')}
`;
  return incident.caseMode === 'TRAINING' ? watermarkTrainingReport(report) : report;
}
