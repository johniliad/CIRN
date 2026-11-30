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


describe('fact correction and lifecycle decisions', () => {
  it('supersedes the prior fact for the same key and scope while preserving independent scopes', () => {
    const originalGlobal = makeFact({ key: 'personalDataExposureCredible', value: true, scopeId: null, revision: 1 });
    const scoped = makeFact({ id: '55555555-5555-4555-8555-555555555556', key: 'personalDataExposureCredible', value: true, scopeId: 'service-a', revision: 1 });
    const correctedGlobal = makeFact({ id: '55555555-5555-4555-8555-555555555557', key: 'personalDataExposureCredible', value: false, scopeId: null, revision: 2, recordedAt: '2026-01-01T02:00:00.000Z' });
    const initial = { ...makeSnapshot(), facts: [originalGlobal, scoped] };
    const event = makeJournalEvent(0, {
      eventType: 'FACT_RECORDED',
      payload: { fact: correctedGlobal }
    });
    const evolved = applyCaseEvent(initial, event);
    expect(evolved.facts.find((fact) => fact.id === originalGlobal.id)?.status).toBe('SUPERSEDED');
    expect(evolved.facts.find((fact) => fact.id === originalGlobal.id)?.supersededByFactId).toBe(correctedGlobal.id);
    expect(evolved.facts.find((fact) => fact.id === scoped.id)?.status).toBe('CONFIRMED');
    expect(evolved.facts.find((fact) => fact.id === correctedGlobal.id)?.value).toBe(false);
  });

  it('connects a declaration decision to declaration metadata and activation when gates permit', () => {
    const declaration = makeDecision({ kind: 'DECLARATION', title: 'Declare incident', decisionAt: '2026-01-01T01:15:00.000Z' });
    const event = makeJournalEvent(0, {
      eventType: 'DECISION_RECORDED',
      payload: { decision: declaration }
    });
    const evolved = applyCaseEvent(makeSnapshot(), event);
    expect(evolved.incident.declarationDecisionId).toBe(declaration.id);
    expect(evolved.incident.declaredAt).toBe('2026-01-01T01:15:00.000Z');
    expect(evolved.incident.status).toBe('ACTIVE');
  });
});


  it('applies wrapped incident-detail updates for working type and severity metadata', () => {
    const event = makeJournalEvent(0, {
      eventType: 'INCIDENT_DETAILS_UPSERTED',
      payload: { incidentDetails: { workingTypes: ['RANSOMWARE', 'UNKNOWN'], severityAccepted: 'HIGH', shortObservation: 'Updated operational impact.' } }
    });
    const evolved = applyCaseEvent(makeSnapshot(), event);
    expect(evolved.incident.workingTypes).toEqual(['RANSOMWARE', 'UNKNOWN']);
    expect(evolved.incident.severityAccepted).toBe('HIGH');
    expect(evolved.incident.shortObservation).toBe('Updated operational impact.');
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
