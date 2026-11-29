import { SCHEMA_VERSION } from '@/app/constants';
import { CirnError } from '@/app/errors';
import { newId } from '@/app/ids';
import { hashJournalEvent } from '@/crypto/hash';
import { applyCaseEvent } from '@/domain/journal';
import type { Actor, CaseJournalEvent, CaseSnapshot, IncidentCase, TimestampFact } from '@/domain/types';
import { PHASES } from '@/domain/enums';
import type { Severity } from '@/domain/enums';

export interface NewCaseInput {
  readonly title: string;
  readonly shortObservation: string;
  readonly reporterActor: Actor;
  readonly observedTimestampFact: TimestampFact;
  readonly nowUtc: string;
  readonly organizationId?: string | null;
  readonly severityAccepted?: Severity | null;
  readonly packId?: string;
  readonly packVersion?: string;
}

interface StoredSessionCase {
  readonly snapshot: CaseSnapshot;
  readonly events: readonly CaseJournalEvent[];
}

type SessionCaseStore = Record<string, StoredSessionCase>;

const STORAGE_KEY = 'cirn.sessionCases.v1';
const fallbackStore = new Map<string, StoredSessionCase>();

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function browserStore(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

function readStore(): SessionCaseStore {
  const storage = browserStore();
  if (!storage) return Object.fromEntries(fallbackStore);
  try {
    const value = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as SessionCaseStore;
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

function writeStore(store: SessionCaseStore): void {
  const storage = browserStore();
  if (!storage) {
    fallbackStore.clear();
    for (const [caseId, record] of Object.entries(store)) fallbackStore.set(caseId, record);
    return;
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (error) {
    throw new CirnError('STORAGE_UNAVAILABLE', undefined, { cause: error });
  }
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
    severityAccepted: input.severityAccepted ?? null,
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

async function creationEvent(snapshot: CaseSnapshot): Promise<CaseJournalEvent> {
  const provisional: CaseJournalEvent = {
    id: newId(),
    schemaVersion: snapshot.incident.schemaVersion,
    createdAt: snapshot.incident.createdAt,
    updatedAt: snapshot.incident.updatedAt,
    caseMode: snapshot.incident.caseMode,
    provenance: snapshot.incident.provenance,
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

function storedCase(caseId: string): StoredSessionCase {
  const record = readStore()[caseId];
  if (!record) throw new CirnError('CASE_NOT_FOUND');
  return clone(record);
}

export async function createLocalCase(input: NewCaseInput): Promise<CaseSnapshot> {
  const snapshot = buildInitialCase(input);
  const event = await creationEvent(snapshot);
  const store = readStore();
  store[snapshot.incident.id] = { snapshot, events: [event] };
  writeStore(store);
  return clone(snapshot);
}

export async function appendLocalEvent(caseId: string, event: CaseJournalEvent, expectedRevision: number): Promise<CaseSnapshot> {
  const record = storedCase(caseId);
  const current = record.snapshot;
  const events = [...record.events];
  if (current.incident.revision !== expectedRevision) throw new CirnError('REVISION_CONFLICT');
  if (event.sequence !== events.length) throw new CirnError('REVISION_CONFLICT');
  const last = events.at(-1) ?? null;
  if (event.previousEventId !== (last?.id ?? null) || event.previousHash !== (last?.hash ?? 'GENESIS')) throw new CirnError('REVISION_CONFLICT');
  if (await hashJournalEvent(event.previousHash, event) !== event.hash) throw new CirnError('VALIDATION_FAILED');
  const next = applyCaseEvent(current, event);
  const store = readStore();
  store[caseId] = { snapshot: next, events: [...events, event] };
  writeStore(store);
  return clone(next);
}

export async function loadLocalCase(caseId: string): Promise<CaseSnapshot> {
  return clone(storedCase(caseId).snapshot);
}

export async function loadLocalJournalEvents(caseId: string): Promise<CaseJournalEvent[]> {
  return clone(storedCase(caseId).events) as CaseJournalEvent[];
}

export async function listLocalCaseIds(): Promise<string[]> {
  return Object.keys(readStore()).sort();
}

export function clearSessionCases(): void {
  fallbackStore.clear();
  browserStore()?.removeItem(STORAGE_KEY);
}

export function sessionCaseCount(): number {
  return Object.keys(readStore()).length;
}
