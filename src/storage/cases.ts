import { SCHEMA_VERSION } from '@/app/constants';
import { CirnError } from '@/app/errors';
import { newId } from '@/app/ids';
import { canonicalJson, hashJournalEvent } from '@/crypto/hash';
import { utf8, utf8Decode } from '@/crypto/bytes';
import { decryptRecord, encryptRecord } from '@/crypto/records';
import { applyCaseEvent } from '@/domain/journal';
import type { Actor, CaseJournalEvent, CaseSnapshot, IncidentCase, TimestampFact } from '@/domain/types';
import { PHASES } from '@/domain/enums';
import { openCirnDb } from '@/storage/db';
import { vaultIdForKey } from '@/storage/vault';

export interface NewCaseInput {
  readonly title: string;
  readonly shortObservation: string;
  readonly reporterActor: Actor;
  readonly observedTimestampFact: TimestampFact;
  readonly nowUtc: string;
  readonly organizationId?: string | null;
  readonly packId?: string;
  readonly packVersion?: string;
}

export function buildInitialCase(input: NewCaseInput, caseId = newId()): CaseSnapshot {
  const actor = input.reporterActor;
  const base = { schemaVersion: SCHEMA_VERSION, createdAt: input.nowUtc, updatedAt: input.nowUtc, caseMode: actor.caseMode, provenance: actor.provenance };
  const incident: IncidentCase = {
    ...base,
    id: caseId,
    organizationId: input.organizationId ?? actor.organizationId,
    title: input.title,
    status: 'TRIAGE',
    primaryFocus: 'DETECTION',
    phases: PHASES.map((phase) => ({ phase, state: phase === 'DETECTION' ? 'ACTIVE' : 'NOT_STARTED', reason: 'Case created.', updatedAt: input.nowUtc, completionInvalidatedByEventId: null })),
    severityRecommendation: null,
    severityAccepted: null,
    severityOverrideReason: null,
    severityOverrideDecisionId: null,
    workingTypes: ['UNKNOWN'],
    shortObservation: input.shortObservation,
    reporterActorId: actor.id,
    provisionalLeadActorId: actor.id,
    observedTimestampId: input.observedTimestampFact.id,
    declaredAt: null,
    declarationDecisionId: null,
    operationallyClosedAt: null,
    archivedAt: null,
    mergedIntoCaseId: null,
    revision: 0,
    packId: input.packId ?? 'core-methodology',
    packVersion: input.packVersion ?? '1.0.0'
  };
  return { schemaVersion: SCHEMA_VERSION, incident, actors: [actor], timestampFacts: [{ ...input.observedTimestampFact, caseId }], facts: [], serviceTracks: [], decisions: [], evidence: [], custodyEvents: [], legalHolds: [], communications: [], correctiveActions: [], actionInstances: [], assessments: [], entityContexts: [], legalProfiles: [], submissions: [] };
}

async function encodeAndEncrypt(key: CryptoKey, caseId: string, kind: string, snapshot: CaseSnapshot) {
  const vaultId = vaultIdForKey(key);
  if (!vaultId) throw new CirnError('VAULT_LOCKED');
  return encryptRecord(key, vaultId, `case:${caseId}:${kind}`, SCHEMA_VERSION, utf8(canonicalJson(snapshot)));
}

async function creationEvent(snapshot: CaseSnapshot): Promise<CaseJournalEvent> {
  const provisional: CaseJournalEvent = {
    ...snapshot.incident,
    id: newId(),
    caseId: snapshot.incident.id,
    sequence: 0,
    previousEventId: null,
    previousHash: 'GENESIS',
    hash: '',
    eventType: 'CASE_CREATED',
    actorId: snapshot.incident.reporterActorId,
    occurredAt: snapshot.incident.createdAt,
    recordedAt: snapshot.incident.createdAt,
    supersedesEventId: null,
    payload: { title: snapshot.incident.title }
  };
  return { ...provisional, hash: await hashJournalEvent(provisional.previousHash, provisional) };
}

export async function createLocalCase(input: NewCaseInput, key: CryptoKey): Promise<CaseSnapshot> {
  const snapshot = buildInitialCase(input);
  const event = await creationEvent(snapshot);
  const db = await openCirnDb();
  const record = await encodeAndEncrypt(key, snapshot.incident.id, 'snapshot', snapshot);
  const eventRecord = await encodeAndEncrypt(key, snapshot.incident.id, `event:${event.sequence}`, event as unknown as CaseSnapshot);
  await db.transaction('rw', db.records, async () => {
    await db.records.add(record);
    await db.records.add(eventRecord);
  });
  return snapshot;
}

async function readRecord(db: Awaited<ReturnType<typeof openCirnDb>>, key: CryptoKey, id: string): Promise<unknown> {
  const record = await db.records.get(id);
  if (!record) throw new CirnError('CASE_NOT_FOUND');
  return JSON.parse(utf8Decode(await decryptRecord(key, record))) as unknown;
}

export async function appendLocalEvent(caseId: string, event: CaseJournalEvent, expectedRevision: number, key: CryptoKey): Promise<CaseSnapshot> {
  const db = await openCirnDb();
  const current = await readRecord(db, key, `case:${caseId}:snapshot`) as CaseSnapshot;
  if (current.incident.revision !== expectedRevision) throw new CirnError('REVISION_CONFLICT');
  const recordIds: string[] = [];
  const prefix = `case:${caseId}:event:`;
  await db.records.where('id').startsWith(prefix).each((record) => recordIds.push(record.id));
  const sequences = recordIds.map((id) => Number(id.slice(prefix.length))).sort((a, b) => a - b);
  if (event.sequence !== sequences.length) throw new CirnError('REVISION_CONFLICT');
  const last = sequences.length ? await readRecord(db, key, `${prefix}${sequences.at(-1)}`) as CaseJournalEvent : null;
  if (event.previousEventId !== (last?.id ?? null) || event.previousHash !== (last?.hash ?? 'GENESIS')) throw new CirnError('REVISION_CONFLICT');
  if (await hashJournalEvent(event.previousHash, event) !== event.hash) throw new CirnError('VALIDATION_FAILED');
  const next = applyCaseEvent(current, event);
  const snapshotRecord = await encodeAndEncrypt(key, caseId, 'snapshot', next);
  const eventRecord = await encodeAndEncrypt(key, caseId, `event:${event.sequence}`, event as unknown as CaseSnapshot);
  await db.transaction('rw', db.records, async () => {
    await db.records.put(snapshotRecord);
    await db.records.add(eventRecord);
  });
  return next;
}

export async function loadLocalCase(caseId: string, key: CryptoKey): Promise<CaseSnapshot> {
  return readRecord(await openCirnDb(), key, `case:${caseId}:snapshot`) as Promise<CaseSnapshot>;
}

export async function loadLocalJournalEvents(caseId: string, key: CryptoKey): Promise<CaseJournalEvent[]> {
  const db = await openCirnDb();
  const prefix = `case:${caseId}:event:`;
  const ids: string[] = [];
  await db.records.where('id').startsWith(prefix).each((record) => ids.push(record.id));
  const events = await Promise.all(ids.sort((a, b) => Number(a.slice(prefix.length)) - Number(b.slice(prefix.length))).map(async (id) => await readRecord(db, key, id) as CaseJournalEvent));
  return events;
}

export async function listLocalCaseIds(key: CryptoKey): Promise<string[]> {
  void key;
  const db = await openCirnDb();
  const ids: string[] = [];
  await db.records.where('id').startsWith('case:').each((record) => {
    if (record.id.endsWith(':snapshot')) ids.push(record.id.slice(5, -9));
  });
  return ids;
}
