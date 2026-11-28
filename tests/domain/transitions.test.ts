import { describe, expect, it } from 'vitest';
import { canTransition, setPhaseState, transitionCaseStatus } from '@/domain/transitions';
import { applyCaseEvent, rebuildCase } from '@/domain/journal';
import { ids, makeCorrectiveAction, makeDecision, makeFact, makeEvidence, makeJournalEvent, makeLegalHold, makeServiceTrack, makeSnapshot } from './fixtures';
import type { CaseSnapshot } from '@/domain/types';

function closeReadySnapshot(): CaseSnapshot {
  const base = makeSnapshot();
  const incident = {
    ...base.incident,
    status: 'ACTIVE' as const,
    declaredAt: '2026-01-01T00:30:00.000Z',
    declarationDecisionId: ids.declarationDecision
  };
  const withReview = setPhaseState({ ...base, incident }, 'POST_INCIDENT_REVIEW', 'ACTIVE', 'Review scheduled for next week.', '2026-01-01T02:00:00.000Z');
  return {
    ...withReview,
    decisions: [
      makeDecision({ id: ids.declarationDecision, kind: 'DECLARATION', title: 'Declaration decision' }),
      makeDecision()
    ],
    evidence: [makeEvidence()],
    correctiveActions: [makeCorrectiveAction()]
  };
}

describe('case transitions and evolution', () => {
  it('requires declaration, lead and initial scope before activation', () => {
    const snapshot = makeSnapshot();
    const result = canTransition(snapshot, 'ACTIVE');
    expect(result.allowed).toBe(false);
    expect(result.blockers.join(' ')).toContain('declaration');
  });

  it('permits activation once triage prerequisites exist', () => {
    const snapshot = makeSnapshot();
    const incident = { ...snapshot.incident, declaredAt: '2026-01-01T00:30:00.000Z', declarationDecisionId: ids.declarationDecision };
    const result = canTransition({ ...snapshot, incident, decisions: [makeDecision({ id: ids.declarationDecision, kind: 'DECLARATION', title: 'Declaration decision' })] }, 'ACTIVE');
    expect(result.allowed).toBe(true);
  });

  it('blocks closure when gate outputs are missing', () => {
    const snapshot = makeSnapshot();
    const incident = { ...snapshot.incident, status: 'ACTIVE' as const, declaredAt: '2026-01-01T00:30:00.000Z' };
    const result = canTransition({ ...snapshot, incident }, 'OPERATIONALLY_CLOSED');
    expect(result.allowed).toBe(false);
    expect(result.blockers.join(' ')).toContain('closure');
  });

  it('blocks closure while a corrective action remains only proposed', () => {
    const snapshot = { ...closeReadySnapshot(), correctiveActions: [makeCorrectiveAction({ state: 'PROPOSED', implementedAt: null })] };
    const result = canTransition(snapshot, 'OPERATIONALLY_CLOSED');
    expect(result.allowed).toBe(false);
    expect(result.blockers.join(' ')).toContain('corrective');
  });

  it('blocks closure while any service scope remains unresolved', () => {
    const snapshot = closeReadySnapshot();
    const withTrack = { ...snapshot, serviceTracks: [makeServiceTrack()] };
    const result = canTransition(withTrack, 'OPERATIONALLY_CLOSED');
    expect(result.allowed).toBe(false);
    expect(result.blockers.join(' ')).toContain('Unresolved service scopes');
  });

  it('supports partial service recovery without treating the whole incident as recovered', () => {
    const accepted = makeServiceTrack({
      state: 'ACCEPTED',
      technicalAcceptanceDecisionId: '77777777-7777-4777-8777-777777777777',
      businessAcceptanceDecisionId: '77777777-7777-4777-8777-777777777777'
    });
    const blockedIdentity = makeServiceTrack({
      id: '66666666-6666-4666-8666-666666666667',
      serviceName: 'Identity',
      state: 'RECOVERY_IN_PROGRESS'
    });
    const snapshot = { ...closeReadySnapshot(), serviceTracks: [accepted, blockedIdentity] };
    const result = canTransition(snapshot, 'OPERATIONALLY_CLOSED');
    expect(result.allowed).toBe(false);
    expect(result.blockers.join(' ')).toContain('Identity');
  });

  it('closes after gate outputs are present', () => {
    const snapshot = closeReadySnapshot();
    const result = canTransition(snapshot, 'OPERATIONALLY_CLOSED');
    expect(result.allowed).toBe(true);
    const closed = transitionCaseStatus(snapshot, 'OPERATIONALLY_CLOSED', '2026-01-02T00:00:00.000Z');
    expect(closed.incident.status).toBe('OPERATIONALLY_CLOSED');
    expect(closed.incident.operationallyClosedAt).toBe('2026-01-02T00:00:00.000Z');
  });

  it('reopens an operationally closed case while preserving the earlier closure timestamp', () => {
    const closed = transitionCaseStatus(closeReadySnapshot(), 'OPERATIONALLY_CLOSED', '2026-01-02T00:00:00.000Z');
    const reopened = transitionCaseStatus(closed, 'ACTIVE', '2026-01-03T00:00:00.000Z');
    expect(reopened.incident.status).toBe('ACTIVE');
    expect(reopened.incident.operationallyClosedAt).toBe('2026-01-02T00:00:00.000Z');
  });

  it('permits archival with a documented active retention hold after review handover', () => {
    const closed = transitionCaseStatus(closeReadySnapshot(), 'OPERATIONALLY_CLOSED', '2026-01-02T00:00:00.000Z');
    const reviewed = setPhaseState(closed, 'POST_INCIDENT_REVIEW', 'COMPLETE', 'Review and handover complete.', '2026-01-03T00:00:00.000Z');
    const withHold = { ...reviewed, legalHolds: [makeLegalHold()] };
    const result = canTransition(withHold, 'ARCHIVED');
    expect(result.allowed).toBe(true);
    const archived = transitionCaseStatus(withHold, 'ARCHIVED', '2026-01-04T00:00:00.000Z');
    expect(archived.incident.archivedAt).toBe('2026-01-04T00:00:00.000Z');
  });

  it('does not block archival merely because transferred corrective work remains open', () => {
    const closed = transitionCaseStatus(closeReadySnapshot(), 'OPERATIONALLY_CLOSED', '2026-01-02T00:00:00.000Z');
    const reviewed = setPhaseState(closed, 'POST_INCIDENT_REVIEW', 'COMPLETE', 'Review and handover complete.', '2026-01-03T00:00:00.000Z');
    const withOpenAction = { ...reviewed, correctiveActions: [makeCorrectiveAction({ state: 'IN_PROGRESS' })] };
    const result = canTransition(withOpenAction, 'ARCHIVED');
    expect(result.allowed).toBe(true);
  });

  it('blocks archival before review and handover are complete or excepted', () => {
    const closed = transitionCaseStatus(closeReadySnapshot(), 'OPERATIONALLY_CLOSED', '2026-01-02T00:00:00.000Z');
    const result = canTransition(closed, 'ARCHIVED');
    expect(result.allowed).toBe(false);
    expect(result.blockers.join(' ')).toContain('post-incident review');
  });

  it('applies fact corrections as append-only events and preserves journal history', () => {
    const initial = closeReadySnapshot();
    const originalFact = makeFact();
    const correctedFact = makeFact({ value: false, status: 'REFUTED', revision: 2 });
    const created = makeJournalEvent(0);
    const recorded = makeJournalEvent(1, {
      previousEventId: created.id,
      previousHash: created.hash,
      eventType: 'FACT_RECORDED',
      payload: { fact: originalFact }
    });
    const corrected = makeJournalEvent(2, {
      id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      previousEventId: recorded.id,
      previousHash: recorded.hash,
      eventType: 'FACT_CORRECTED',
      payload: { fact: correctedFact }
    });
    const rebuilt = rebuildCase(initial, [created, recorded, corrected]);
    expect(initial.facts).toHaveLength(0);
    expect(rebuilt.facts).toHaveLength(1);
    expect(rebuilt.facts[0]?.status).toBe('REFUTED');
    expect(rebuilt.facts[0]?.revision).toBe(2);
    expect(corrected.supersedesEventId).toBeNull();
  });

  it('rejects a journal event for another case', () => {
    const initial = closeReadySnapshot();
    const event = makeJournalEvent(0, { caseId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee' });
    expect(() => applyCaseEvent(initial, event)).toThrow('different case');
  });
});

describe('exact status transition surface', () => {
  it('does not permit a monitoring case to merge directly', () => {
    const snapshot = makeSnapshot();
    const incident = { ...snapshot.incident, status: 'MONITORING' as const, declaredAt: '2026-01-01T00:30:00.000Z' };
    const result = canTransition({ ...snapshot, incident }, 'MERGED');
    expect(result.allowed).toBe(false);
    expect(result.blockers.join(' ')).toContain('not permitted');
  });
});
