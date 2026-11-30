import type { ActionInstance, CaseSnapshot, EvidenceRecord, Fact } from '@/domain/types';
import type { ActionDefinition } from '@/domain/actionTypes';
import { registerEvidence } from '@/evidence/custody';
import type { NavigatorActionItem } from '@/navigator/model';
import { instantiateAction } from '@/rules/instances';
import type { ActionUpdateInput } from '@/ui/components/ActionCard';
import { appendEntity, entityBase } from '@/ui/journal';

export function actionResultText(input: ActionUpdateInput): string {
  return [
    input.outcome,
    input.note ? `Note: ${input.note}` : '',
    input.evidenceReference ? `Reference: ${input.evidenceReference}` : '',
    input.performedBy ? `Performed by: ${input.performedBy}` : '',
    input.followUpRequired ? 'Follow-up required: yes' : '',
    input.explicitUncertainties?.length ? `Explicit uncertainty at completion: ${input.explicitUncertainties.join('; ')}.` : ''
  ].filter(Boolean).join('\n');
}

function validateUpdate(input: ActionUpdateInput, ownerActorId: string): void {
  if (input.state === 'NOT_APPLICABLE' && !input.note.trim()) {
    throw new Error('Not-applicable recording requires a scope-specific reason in the note.');
  }
  if (input.state === 'WAIVED' && !input.note.trim()) {
    throw new Error('A waiver requires an authorized basis and scope-specific rationale.');
  }
  if (input.state === 'BLOCKED' && !input.blockedReason.trim()) {
    throw new Error('A blocked action requires a reason.');
  }
  if (input.state === 'DEFERRED') {
    if (!input.note.trim()) throw new Error('Deferral requires a reason.');
    if (!input.reviewAt) throw new Error('Deferral requires a review time.');
    if (!input.deferRisk.trim()) throw new Error('Deferral requires a short risk-acceptance note.');
    if (!ownerActorId) throw new Error('Deferral requires an accountable owner.');
  }
  if (input.state === 'REVALIDATION_REQUIRED' && !input.note.trim()) {
    throw new Error('Revalidation requires a short reason.');
  }
}

function evidenceForUpdate(snapshot: CaseSnapshot, item: NavigatorActionItem, input: ActionUpdateInput, now: string): EvidenceRecord | null {
  if (!input.evidenceReference.trim()) return null;
  const actor = snapshot.actors[0];
  if (!actor) throw new Error('No local actor is available for evidence attribution.');
  return registerEvidence({
    caseId: snapshot.incident.id,
    title: `Action proof — ${item.title}`,
    description: input.note.trim() || `Structured result reference recorded for ${item.title}.`,
    classes: ['ACTION_PROOF'],
    scopeId: item.instance?.scopeId ?? snapshot.incident.id,
    source: input.performedBy.trim() || 'CIRN operator',
    sourceSystemOwner: 'Not yet recorded',
    originalOrWorkingCopy: 'UNKNOWN',
    collectionMethod: 'Operator-recorded external reference',
    authorityPurpose: 'Incident response action proof',
    observedAt: input.performedAt,
    collectedAt: input.performedAt,
    timezone: 'UTC',
    externalLocationReference: input.evidenceReference.trim(),
    sensitivity: 'UNKNOWN',
    accessRestrictions: [],
    preservationStatus: 'UNKNOWN',
    sizeBytes: null,
    mimeType: null,
    hashAlgorithm: null,
    hashDigest: null,
    hashStatus: 'NOT_COMPUTED',
    volatileDataRisk: false,
    expectedExpiryAt: null,
    acquisitionLimitations: ['Preservation and evidentiary integrity remain externally owned and are not inferred by CIRN.'],
    relatedActionIds: [item.instance?.id ?? item.actionDefinitionId],
    relatedDecisionIds: [],
    parentEvidenceId: null
  }, actor, now);
}

function deterministicInstance(snapshot: CaseSnapshot, item: NavigatorActionItem, definition: ActionDefinition | null, now: string): ActionInstance {
  if (item.instance) return item.instance;
  const existing = snapshot.actionInstances.find((candidate) => candidate.actionDefinitionId === item.actionDefinitionId && candidate.scopeId === (item.recommendation?.scopeId ?? snapshot.incident.id));
  if (existing) return existing;
  if (!definition) throw new Error('No action definition is available to instantiate.');
  return instantiateAction(definition, item.recommendation?.scopeId ?? snapshot.incident.id, 'default', now, snapshot.incident.id, snapshot.incident.caseMode);
}

export async function recordActionUpdate(snapshot: CaseSnapshot, item: NavigatorActionItem, input: ActionUpdateInput, definitions: readonly ActionDefinition[]): Promise<CaseSnapshot> {
  const now = new Date().toISOString();
  const base = entityBase(snapshot, now);
  validateUpdate(input, base.actor.id);
  const definition = item.recommendation?.actionDefinition ?? definitions.find((action) => action.id === item.actionDefinitionId) ?? null;
  const source = deterministicInstance(snapshot, item, definition, now);
  const evidence = evidenceForUpdate(snapshot, item, input, now);
  const performedAt = input.performedAt ?? now;
  const result = actionResultText(input);
  const blockedText = input.blockedReason ? `${input.blockedReason}${input.note ? `: ${input.note}` : ''}` : input.note || null;
  let nextInstance: ActionInstance = {
    ...source,
    state: input.state,
    ownerActorId: base.actor.id,
    startedAt: ['READY', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED'].includes(input.state) ? source.startedAt ?? performedAt : source.startedAt,
    completedAt: input.state === 'COMPLETED' ? performedAt : null,
    completionResult: input.state === 'COMPLETED' || input.state === 'IN_PROGRESS' || input.state === 'BLOCKED' ? result || source.completionResult : source.completionResult,
    completionEvidenceIds: evidence ? [...new Set([...source.completionEvidenceIds, evidence.id])] : source.completionEvidenceIds,
    completionDecisionId: source.completionDecisionId,
    deferredReason: input.state === 'BLOCKED' || input.state === 'DEFERRED' ? blockedText : null,
    deferredReviewAt: input.state === 'DEFERRED' ? input.reviewAt : null,
    revalidationReason: input.state === 'REVALIDATION_REQUIRED' ? input.note || input.outcome : null,
    updatedAt: now
  };
  if (input.state === 'DEFERRED') {
    nextInstance = {
      ...nextInstance,
      deferredReason: `${input.note.trim()}\nRisk acceptance: ${input.deferRisk.trim()}`
    };
  }
  let next = snapshot;
  if (evidence) {
    next = await appendEntity(next, { eventType: 'EVIDENCE_REGISTERED', key: 'evidence', entity: evidence });
  }
  if (input.state === 'WAIVED') {
    const decisionBase = entityBase(next, now);
    const waiverDecision = {
      id: decisionBase.id,
      schemaVersion: 1,
      createdAt: now,
      updatedAt: now,
      caseMode: next.incident.caseMode,
      provenance: decisionBase.provenance,
      caseId: next.incident.id,
      kind: 'OTHER' as const,
      title: `Waive action — ${item.title}`,
      ownerActorId: decisionBase.actor.id,
      approverActorId: decisionBase.actor.id,
      approvalBasis: 'SELF_ASSERTED_LOCAL' as const,
      scopeId: nextInstance.scopeId,
      decisionAt: now,
      rationale: input.note.trim(),
      optionsConsidered: [],
      expectedImpact: 'The action is explicitly waived for the recorded scope rather than silently omitted.',
      risks: [input.deferRisk.trim() || 'Residual risk is accepted locally and must be reviewed by the organization.'],
      supportingEvidenceIds: evidence ? [evidence.id] : [],
      reviewAt: input.reviewAt,
      emergencyDeviation: false,
      deviationAction: null,
      deviationUrgentReason: null,
      deviationEvidenceImpact: null,
      deviationCompensatingRecords: [],
      deviationReviewDeadline: null
    };
    next = await appendEntity(next, { eventType: 'DECISION_RECORDED', key: 'decision', entity: waiverDecision });
    nextInstance = { ...nextInstance, waiverDecisionId: waiverDecision.id };
  }
  next = await appendEntity(next, { eventType: 'ACTION_INSTANCE_UPSERTED', key: 'actionInstance', entity: nextInstance });
  if (input.followUpRequired) {
    const followNow = new Date().toISOString();
    const followBase = entityBase(next, followNow);
    const fact: Fact = {
      id: followBase.id, schemaVersion: 1, createdAt: followNow, updatedAt: followNow, caseMode: next.incident.caseMode, provenance: followBase.provenance,
      caseId: next.incident.id, key: `followup.action.${item.actionDefinitionId}`, value: true, unit: null, status: 'ASSERTED', scopeId: nextInstance.scopeId,
      observation: `Follow-up is required after ${item.title}: ${input.note || input.outcome}.`, source: 'CIRN operator', evidenceIds: evidence ? [evidence.id] : [], confidence: 'MEDIUM',
      observedAt: performedAt, recordedAt: followNow, authorActorId: followBase.actor.id, expiresAt: null, recheckAt: input.reviewAt, revision: 1, supersededByFactId: null
    };
    next = await appendEntity(next, { eventType: 'FACT_RECORDED', key: 'fact', entity: fact });
  }
  return next;
}
