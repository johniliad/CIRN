import { beforeEach, describe, expect, it } from 'vitest';
import { hashJournalEvent } from '@/crypto/hash';
import type { CaseJournalEvent } from '@/domain/types';
import { appendLocalEvent, clearSessionCases, createLocalCase, loadLocalCase, loadLocalJournalEvents } from '@/storage/cases';
import { entityBase, makeActor, makeFact, makeTimestampFact } from '../domain/fixtures';

async function factEvent(snapshotCaseId: string, actorId: string): Promise<CaseJournalEvent> {
  const fact = makeFact({ caseId: snapshotCaseId });
  return {
    ...entityBase('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'),
    caseId: snapshotCaseId,
    sequence: 1,
    previousEventId: null,
    previousHash: '',
    hash: '',
    eventType: 'FACT_RECORDED',
    actorId,
    occurredAt: '2026-01-01T01:02:00.000Z',
    recordedAt: '2026-01-01T01:02:00.000Z',
    supersedesEventId: null,
    payload: { fact }
  };
}

describe('session-only local case journal', () => {
  beforeEach(() => clearSessionCases());

  it('stores, loads and enforces journal revision/sequence consistency in session-scoped storage', async () => {
    const actor = makeActor();
    const created = await createLocalCase({ title: 'Case A', shortObservation: 'Observation', reporterActor: actor, observedTimestampFact: makeTimestampFact(), nowUtc: '2026-01-01T00:00:00.000Z' });
    expect((await loadLocalCase(created.incident.id)).incident.title).toBe('Case A');

    const event = await factEvent(created.incident.id, actor.id);
    await expect(appendLocalEvent(created.incident.id, event, created.incident.revision)).rejects.toMatchObject({ code: 'REVISION_CONFLICT' });
  });

  it('accepts a correctly chained event atomically', async () => {
    const actor = makeActor();
    const created = await createLocalCase({ title: 'Case B', shortObservation: 'Observation', reporterActor: actor, observedTimestampFact: makeTimestampFact(), nowUtc: '2026-01-01T00:00:00.000Z' });
    const event = await factEvent(created.incident.id, actor.id);
    const journal = await loadLocalJournalEvents(created.incident.id);
    const chained = { ...event, previousHash: journal.at(-1)?.hash ?? 'GENESIS' };
    const lastHashless = { ...chained, previousEventId: journal.at(-1)?.id ?? null };
    const hash = await hashJournalEvent(lastHashless.previousHash, lastHashless);
    const complete = { ...lastHashless, hash };
    const updated = await appendLocalEvent(created.incident.id, complete, created.incident.revision);
    expect(updated.incident.revision).toBe(1);
    expect(updated.facts).toHaveLength(1);
  });

  it('erases all session cases explicitly', async () => {
    const actor = makeActor();
    const created = await createLocalCase({ title: 'Case C', shortObservation: 'Observation', reporterActor: actor, observedTimestampFact: makeTimestampFact(), nowUtc: '2026-01-01T00:00:00.000Z' });
    expect((await loadLocalCase(created.incident.id)).incident.id).toBe(created.incident.id);
    clearSessionCases();
    await expect(loadLocalCase(created.incident.id)).rejects.toMatchObject({ code: 'CASE_NOT_FOUND' });
  });
});
