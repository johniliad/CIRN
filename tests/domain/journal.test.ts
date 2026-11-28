import { describe, expect, it } from 'vitest';
import { applyCaseEvent } from '@/domain/journal';
import { setPhaseState } from '@/domain/transitions';
import { makeDecision, makeFact, makeJournalEvent, makeSnapshot } from './fixtures';

describe('journal correction and invalidation guards', () => {
  it('rejects a fact correction that does not increase revision', () => {
    const initial = makeSnapshot();
    const originalFact = makeFact();
    const staleCorrection = makeFact({ value: false, revision: 1 });
    const withOriginal = { ...initial, facts: [originalFact] };
    const event = makeJournalEvent(0, {
      eventType: 'FACT_CORRECTED',
      payload: { fact: staleCorrection }
    });
    expect(() => applyCaseEvent(withOriginal, event)).toThrow('increase the revision');
  });

  it('records the event that invalidates a completed phase', () => {
    const initial = makeSnapshot();
    const completed = setPhaseState(initial, 'DETECTION', 'COMPLETE', 'Initial detection complete.', '2026-01-01T01:00:00.000Z');
    const event = makeJournalEvent(0, {
      eventType: 'PHASE_STATE_CHANGED',
      occurredAt: '2026-01-01T02:00:00.000Z',
      payload: { phase: 'DETECTION', state: 'ACTIVE', reason: 'New contradictory evidence requires reanalysis.' }
    });
    const evolved = applyCaseEvent(completed, event);
    const detection = evolved.incident.phases.find((phase) => phase.phase === 'DETECTION');
    expect(detection?.state).toBe('ACTIVE');
    expect(detection?.completionInvalidatedByEventId).toBe(event.id);
  });
});

describe('emergency deviation invariants', () => {
  it('requires action, urgent reason and review deadline for emergency deviations', () => {
    const snapshot = {
      ...makeSnapshot(),
      decisions: [makeDecision({ kind: 'EMERGENCY_DEVIATION', emergencyDeviation: true })]
    };
    const event = makeJournalEvent(0, {
      eventType: 'DECISION_RECORDED',
      payload: { decision: snapshot.decisions[0] }
    });
    expect(() => applyCaseEvent(snapshot, event)).toThrow('Emergency deviation');
  });
});

describe('timestamp fact corrections', () => {
  it('rejects timestamp corrections that do not increase revision', () => {
    const initial = makeSnapshot();
    const corrected = { ...initial.timestampFacts[0]!, utcInstant: '2026-01-01T00:05:00.000Z', revision: 1 };
    const event = makeJournalEvent(0, {
      eventType: 'TIMESTAMP_FACT_CORRECTED',
      payload: { timestampFact: corrected }
    });
    expect(() => applyCaseEvent(initial, event)).toThrow('increase the revision');
  });
});


describe('case projection revision', () => {
  it('increments the incident revision when a non-incident entity event is applied', () => {
    const initial = makeSnapshot();
    const originalRevision = initial.incident.revision;
    const event = makeJournalEvent(0, {
      eventType: 'FACT_RECORDED',
      recordedAt: '2026-01-01T03:00:00.000Z',
      payload: { fact: makeFact() }
    });
    const evolved = applyCaseEvent(initial, event);
    expect(evolved.incident.revision).toBe(originalRevision + 1);
    expect(evolved.incident.updatedAt).toBe('2026-01-01T03:00:00.000Z');
  });
});
