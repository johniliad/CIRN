import { beforeEach, describe, expect, it } from 'vitest';
import type { ActionDefinition } from '@/domain/actionTypes';
import type { CaseSnapshot } from '@/domain/types';
import { guidanceForAction } from '@/navigator/guidance';
import { actionStatusLabel, actionWorkArea, type NavigatorActionItem } from '@/navigator/model';
import { loadBundledPack } from '@/packs';
import { recordActionUpdate } from '@/services/actionUpdates';
import { clearSessionCases, createLocalCase } from '@/storage/cases';
import type { ActionUpdateInput } from '@/ui/components/ActionCard';
import { makeActor, makeTimestampFact } from '../domain/fixtures';

const pack = loadBundledPack();

function input(overrides: Partial<ActionUpdateInput>): ActionUpdateInput {
  return {
    state: 'COMPLETED',
    outcome: 'Done successfully',
    note: '',
    evidenceReference: '',
    performedAt: '2026-01-01T01:30:00.000Z',
    performedBy: '',
    blockedReason: '',
    reviewAt: null,
    deferRisk: '',
    followUpRequired: false,
    ...overrides
  };
}

function itemFor(definition: ActionDefinition): NavigatorActionItem {
  const guidance = guidanceForAction(definition);
  return {
    key: `test:${definition.id}`,
    actionDefinitionId: definition.id,
    title: definition.title,
    stage: actionWorkArea(definition),
    state: 'PROPOSED',
    statusLabel: actionStatusLabel('PROPOSED'),
    urgency: definition.urgency,
    ownerRole: definition.ownerRole,
    why: 'Synthetic test recommendation.',
    expectedOutcome: definition.completionChecks[0] ?? 'Recorded result.',
    steps: guidance.steps,
    completionProof: guidance.completionProof,
    cautions: guidance.cautions,
    preconditions: [],
    evidenceRequirements: definition.evidenceKinds,
    instance: null,
    recommendation: null,
    staleReason: null
  };
}

async function liveCase(): Promise<CaseSnapshot> {
  return createLocalCase({
    title: 'Action update regression case',
    shortObservation: 'Synthetic observation.',
    reporterActor: makeActor(),
    observedTimestampFact: makeTimestampFact(),
    nowUtc: '2026-01-01T00:00:00.000Z'
  });
}

describe('rapid action recording', () => {
  beforeEach(() => clearSessionCases());

  it('creates structured evidence metadata and links its identifier to completion', async () => {
    const snapshot = await liveCase();
    const definition = pack.actions.find((action) => action.id === 'D03');
    expect(definition).toBeDefined();
    const next = await recordActionUpdate(snapshot, itemFor(definition!), input({
      evidenceReference: 'external-repository://ticket/INC-7',
      note: 'Lead and scribe assigned during the initial bridge.'
    }), pack.actions);

    const instance = next.actionInstances.find((candidate) => candidate.actionDefinitionId === 'D03');
    expect(instance).toBeDefined();
    expect(instance?.completionEvidenceIds).toHaveLength(1);
    const evidence = next.evidence.find((candidate) => candidate.id === instance?.completionEvidenceIds[0]);
    expect(evidence).toBeDefined();
    expect(evidence?.externalLocationReference).toBe('external-repository://ticket/INC-7');
    expect(evidence?.classes).toContain('ACTION_PROOF');
  });

  it('uses deterministic occurrence keys even when work is first recorded manually', async () => {
    const snapshot = await liveCase();
    const definition = pack.actions.find((action) => action.id === 'D03');
    const next = await recordActionUpdate(snapshot, itemFor(definition!), input({}), pack.actions);
    const instance = next.actionInstances.find((candidate) => candidate.actionDefinitionId === 'D03');
    expect(instance?.occurrenceKey).toBe([snapshot.incident.id, 'D03', snapshot.incident.id, 'default', definition!.version].join(':'));
  });

  it('rejects deferral without risk acceptance and review time', async () => {
    const snapshot = await liveCase();
    const definition = pack.actions.find((action) => action.id === 'C03');
    await expect(recordActionUpdate(snapshot, itemFor(definition!), input({
      state: 'DEFERRED',
      outcome: 'Deferred',
      note: 'Waiting for infrastructure owner.',
      deferRisk: '',
      reviewAt: null
    }), pack.actions)).rejects.toThrow('review time');
  });

  it('rejects not-applicable recording without a scope-specific reason', async () => {
    const snapshot = await liveCase();
    const definition = pack.actions.find((action) => action.id === 'C03');
    await expect(recordActionUpdate(snapshot, itemFor(definition!), input({
      state: 'NOT_APPLICABLE',
      outcome: 'Not applicable',
      note: ''
    }), pack.actions)).rejects.toThrow('scope-specific reason');
  });

  it('records waiver rationale as a supersede-resistant accountable decision linked to the action', async () => {
    const snapshot = await liveCase();
    const definition = pack.actions.find((action) => action.id === 'C03');
    const next = await recordActionUpdate(snapshot, itemFor(definition!), input({
      state: 'WAIVED',
      outcome: 'Waived',
      note: 'Containment is externally executed and this scoped duplicate is waived by the incident lead.',
      deferRisk: 'Residual isolation verification remains owned by infrastructure.',
      reviewAt: '2026-01-02T00:00:00.000Z'
    }), pack.actions);

    const instance = next.actionInstances.find((candidate) => candidate.actionDefinitionId === 'C03');
    expect(instance?.state).toBe('WAIVED');
    expect(instance?.waiverDecisionId).toBeTruthy();
    const decision = next.decisions.find((candidate) => candidate.id === instance?.waiverDecisionId);
    expect(decision).toBeDefined();
    expect(decision?.rationale).toContain('externally executed');
  });

  it('keeps an unsuccessful completion visible as follow-up work rather than implying success', async () => {
    const snapshot = await liveCase();
    const definition = pack.actions.find((action) => action.id === 'C07');
    const next = await recordActionUpdate(snapshot, itemFor(definition!), input({
      outcome: 'Done — follow-up required',
      note: 'Isolation applied, but validation is inconclusive because VPN telemetry is missing.',
      followUpRequired: true
    }), pack.actions);

    const instance = next.actionInstances.find((candidate) => candidate.actionDefinitionId === 'C07');
    expect(instance?.state).toBe('COMPLETED');
    expect(instance?.completionResult).toContain('follow-up required');
    expect(next.facts.some((fact) => fact.key === 'followup.action.C07' && fact.status !== 'SUPERSEDED')).toBe(true);
  });
});
