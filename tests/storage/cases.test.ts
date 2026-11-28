import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { hashJournalEvent } from '@/crypto/hash';
import type { CaseJournalEvent } from '@/domain/types';
import { createVault } from '@/storage/vault';
import { appendLocalEvent, createLocalCase, loadLocalCase, loadLocalJournalEvents } from '@/storage/cases';
import { entityBase , makeActor, makeFact, makeTimestampFact } from '../domain/fixtures';

const passphrase = 'correct horse battery staple';

async function factEvent(snapshotCaseId: string, actorId: string): Promise<CaseJournalEvent> {
  const fact = makeFact({ caseId: snapshotCaseId });
  const provisional: CaseJournalEvent = {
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
  return provisional;
}

describe('encrypted local case journal', () => {
  it('stores, loads and enforces journal revision/sequence consistency', async () => {
    const { key } = await createVault(passphrase);
    const actor = makeActor();
    const created = await createLocalCase({ title: 'Case A', shortObservation: 'Observation', reporterActor: actor, observedTimestampFact: makeTimestampFact(), nowUtc: '2026-01-01T00:00:00.000Z' }, key);
    expect((await loadLocalCase(created.incident.id, key)).incident.title).toBe('Case A');

    const event = await factEvent(created.incident.id, actor.id);
    await expect(appendLocalEvent(created.incident.id, event, created.incident.revision, key)).rejects.toMatchObject({ code: 'REVISION_CONFLICT' });
  }, 20_000);

  it('accepts a correctly chained event atomically', async () => {
    const { key } = await createVault(passphrase);
    const actor = makeActor();
    const created = await createLocalCase({ title: 'Case B', shortObservation: 'Observation', reporterActor: actor, observedTimestampFact: makeTimestampFact(), nowUtc: '2026-01-01T00:00:00.000Z' }, key);
    const event = await factEvent(created.incident.id, actor.id);
    const journal = await loadLocalJournalEvents(created.incident.id, key);
    const chained = { ...event, previousHash: journal.at(-1)?.hash ?? 'GENESIS' };
    const lastHashless = { ...chained, previousEventId: journal.at(-1)?.id ?? null };
    const hash = await hashJournalEvent(lastHashless.previousHash, lastHashless);
    const complete = { ...lastHashless, hash };
    const updated = await appendLocalCaseForTest(created.incident.id, complete, created.incident.revision, key);
    expect(updated.incident.revision).toBe(1);
    expect(updated.facts).toHaveLength(1);
  }, 20_000);
});

async function appendLocalCaseForTest(caseId: string, event: CaseJournalEvent, revision: number, key: CryptoKey) {
  return appendLocalEvent(caseId, event, revision, key);
}
