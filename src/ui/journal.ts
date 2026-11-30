import { newId } from '@/app/ids';
import { hashJournalEvent } from '@/crypto/hash';
import type { CaseJournalEvent, CaseSnapshot } from '@/domain/types';
import { makeCaseService } from '@/services/caseService';
import { loadBundledPack } from '@/packs';
import { loadLocalJournalEvents } from '@/storage/cases';

export type EntityPayload = {
  readonly eventType: CaseJournalEvent['eventType'];
  readonly key: 'incidentDetails' | 'actor' | 'serviceTrack' | 'decision' | 'fact' | 'evidence' | 'custodyEvent' | 'legalHold' | 'communication' | 'correctiveAction' | 'actionInstance' | 'assessment' | 'entityContext' | 'legalProfile' | 'submission' | 'timestampFact';
  readonly entity: unknown;
};

export async function appendPayloadEvent(snapshot: CaseSnapshot, input: { readonly eventType: CaseJournalEvent['eventType']; readonly payload: Readonly<Record<string, unknown>>; readonly occurredAt?: string }): Promise<CaseSnapshot> {
  const now = new Date().toISOString();
  const actor = snapshot.actors[0];
  if (!actor) throw new Error('No local actor is available for journal attribution.');
  const journal = await loadLocalJournalEvents(snapshot.incident.id);
  const previous = journal.at(-1) ?? null;
  const unsigned: CaseJournalEvent = {
    id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: actor.provenance,
    caseId: snapshot.incident.id, sequence: journal.length, previousEventId: previous?.id ?? null, previousHash: previous?.hash ?? 'GENESIS', hash: '',
    eventType: input.eventType, actorId: actor.id, occurredAt: input.occurredAt ?? now, recordedAt: now, supersedesEventId: null,
    payload: input.payload
  };
  const event = { ...unsigned, hash: await hashJournalEvent(unsigned.previousHash, unsigned) };
  return makeCaseService(loadBundledPack()).append(snapshot.incident.id, event, snapshot.incident.revision);
}

export async function appendEntity(snapshot: CaseSnapshot, input: EntityPayload): Promise<CaseSnapshot> {
  return appendPayloadEvent(snapshot, { eventType: input.eventType, payload: { [input.key]: input.entity } });
}

export function entityBase(snapshot: CaseSnapshot, now = new Date().toISOString()) {
  const actor = snapshot.actors[0];
  if (!actor) throw new Error('No local actor is available for attribution.');
  return { id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: actor.provenance, caseId: snapshot.incident.id, actor };
}
