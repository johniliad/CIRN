import type { ActionDefinition } from '@/domain/actionTypes';
import type { ActionState } from '@/domain/enums';
import type { ActionInstance, CaseJournalEvent } from '@/domain/types';
import { actionInstanceSchema, journalEventSchema } from '@/domain/schemas';
import { deterministicUuidV4, sha1Hex } from '@/rules/deterministicId';
import { Temporal } from '@js-temporal/polyfill';

const SYSTEM_ACTOR_ID = '00000000-0000-4000-8000-000000000001';
const TERMINAL: ReadonlySet<ActionState> = new Set(['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED']);
const SCHEMA_VERSION = 1;

function provenance(actorId = SYSTEM_ACTOR_ID) {
  return { recordedByActorId: actorId, attribution: 'SYSTEM_DERIVED' as const, sourceSystem: 'cirn-rule-core', methodologyPackId: null, methodologyPackVersion: null, importedFromEventId: null };
}

function base(nowUtc: string, caseMode: 'LIVE' | 'TRAINING' | 'EXERCISE', actorId?: string) {
  return { schemaVersion: SCHEMA_VERSION, createdAt: nowUtc, updatedAt: nowUtc, caseMode, provenance: provenance(actorId) };
}

export function actionOccurrenceKey(caseId: string, actionDefinitionId: string, scopeId: string, occurrenceKey: string, packVersion: string): string {
  return [caseId, actionDefinitionId, scopeId, occurrenceKey, packVersion].join(':');
}

export function instantiateAction(definition: ActionDefinition, scopeId: string, occurrenceKey: string, nowUtc: string, caseId: string, caseMode: 'LIVE' | 'TRAINING' | 'EXERCISE' = 'LIVE'): ActionInstance {
  const key = actionOccurrenceKey(caseId, definition.id, scopeId, occurrenceKey, definition.version);
  return actionInstanceSchema.parse({
    id: deterministicUuidV4(`action-instance:${key}`),
    ...base(nowUtc, caseMode),
    caseId,
    actionDefinitionId: definition.id,
    scopeId,
    occurrenceKey: key,
    packVersion: definition.version,
    state: 'PROPOSED',
    ownerActorId: null,
    proposedAt: nowUtc,
    startedAt: null,
    completedAt: null,
    completionResult: null,
    completionEvidenceIds: [],
    completionDecisionId: null,
    deferredReason: null,
    deferredReviewAt: null,
    waiverDecisionId: null,
    revalidationReason: null,
  });
}

function replace(instance: ActionInstance, patch: Partial<ActionInstance>): ActionInstance {
  return actionInstanceSchema.parse({ ...instance, ...patch, updatedAt: patch.updatedAt ?? instance.updatedAt });
}

export function completeAction(instance: ActionInstance, evidenceIds: string[], actorId: string, nowUtc: string, completionResult: string, decisionId: string | null = null, definition?: ActionDefinition): ActionInstance {
  if (TERMINAL.has(instance.state)) throw new Error(`Cannot complete terminal action ${instance.id}.`);
  if (!completionResult.trim()) throw new Error('Completion requires a structured completion result.');
  if (new Set(evidenceIds).size !== evidenceIds.length) throw new Error('Completion evidence identifiers must not duplicate.');
  if (definition && definition.evidenceKinds.length > 0 && evidenceIds.length === 0) throw new Error(`Action ${definition.id} requires completion evidence.`);
  return replace(instance, { state: 'COMPLETED', ownerActorId: actorId, completedAt: nowUtc, completionResult, completionEvidenceIds: [...evidenceIds], completionDecisionId: decisionId, updatedAt: nowUtc });
}

export function deferAction(instance: ActionInstance, reason: string, owner: string, until: string, risk: string, nowUtc: string): ActionInstance {
  if (!reason.trim() || !owner.trim() || !risk.trim()) throw new Error('Deferral requires reason, owner and risk acceptance.');
  Temporal.Instant.from(until);
  return replace(instance, { state: 'DEFERRED', deferredReason: `${reason}\nRisk acceptance: ${risk}`, ownerActorId: owner, deferredReviewAt: until, updatedAt: nowUtc });
}

export interface TransitionJournalContext {
  readonly caseId: string;
  readonly sequence: number;
  readonly previousEventId: string | null;
  readonly previousHash: string;
  readonly actorId: string;
  readonly rationale: string;
}

export function recordActionTransition(instance: ActionInstance, state: ActionState, nowUtc: string, context?: TransitionJournalContext): { readonly instance: ActionInstance; readonly journalEvent?: CaseJournalEvent | undefined } {
  if (TERMINAL.has(instance.state) && state !== 'REVALIDATION_REQUIRED') throw new Error(`Cannot transition terminal action ${instance.id} without correction/revalidation.`);
  const next = replace(instance, { state, updatedAt: nowUtc });
  if (!context) return { instance: next };
  const payload = { actionInstance: next, rationale: context.rationale };
  const unsigned = { caseId: context.caseId, sequence: context.sequence, eventType: 'ACTION_INSTANCE_UPSERTED', occurredAt: nowUtc, recordedAt: nowUtc, actorId: context.actorId, payload };
  const hash = sha1Hex([...new TextEncoder().encode(JSON.stringify(unsigned))]);
  const journalEvent = journalEventSchema.parse({ id: deterministicUuidV4(`journal:${context.caseId}:${context.sequence}:${hash}`), ...base(nowUtc, next.caseMode, context.actorId), previousEventId: context.previousEventId, previousHash: context.previousHash, supersedesEventId: null, ...unsigned, hash });
  return { instance: next, journalEvent };
}
