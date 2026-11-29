import { describe, expect, it } from 'vitest';
import type { ActionState } from '@/domain/enums';
import type { Recommendation } from '@/domain/actionTypes';
import type { ActionInstance, CaseSnapshot } from '@/domain/types';
import { buildNavigatorModel } from '@/navigator/model';
import { loadBundledPack } from '@/packs';
import { evaluate } from '@/rules/engine';
import { instantiateAction } from '@/rules/instances';
import { SystemClock } from '@/time/clock';
import { ids, makeFact, makeSnapshot } from '../domain/fixtures';

const pack = loadBundledPack();
const clock = new SystemClock();

function evaluated(snapshot: CaseSnapshot) {
  return evaluate(snapshot, pack, undefined, clock);
}

function instanceFor(recommendation: Recommendation, snapshot: CaseSnapshot, state: ActionState): ActionInstance {
  const now = '2026-01-01T01:00:00.000Z';
  const instance = instantiateAction(recommendation.actionDefinition, recommendation.scopeId, 'default', now, snapshot.incident.id, snapshot.incident.caseMode);
  return {
    ...instance,
    state,
    startedAt: state === 'PROPOSED' ? null : now,
    completedAt: state === 'COMPLETED' ? now : null,
    completionResult: state === 'COMPLETED' ? 'Done successfully in a test.' : null,
    deferredReason: state === 'BLOCKED' ? 'Waiting for approval' : null,
    updatedAt: now
  };
}

describe('navigator presentation model', () => {
  it('does not treat untouched deterministic recommendations as active or user-blocked work', () => {
    const snapshot = makeSnapshot();
    const model = buildNavigatorModel(snapshot, evaluated(snapshot), pack.actions);

    expect(model.actions.length).toBeGreaterThan(0);
    expect(model.activeActions).toEqual([]);
    expect(model.blockedActions).toEqual([]);
    expect(model.stages.every((stage) => !['IN_PROGRESS', 'BLOCKED', 'COMPLETE'].includes(stage.status))).toBe(true);
    expect(model.stages.filter((stage) => stage.status === 'NEXT')).toHaveLength(1);
    expect(model.stages.find((stage) => stage.status === 'NEXT')?.definition.id).toBe(model.currentStage.id);
  });

  it('uses human operational rationale rather than exposing rule predicate text as the primary why', () => {
    const snapshot = makeSnapshot();
    const model = buildNavigatorModel(snapshot, evaluated(snapshot), pack.actions);

    expect(model.nextBestAction).not.toBeNull();
    expect(model.nextBestAction?.why).not.toContain('Predicate result');
    expect(model.nextBestAction?.why).not.toMatch(/^R-[A-Z]+-\d+ requires/);
  });

  it('promotes a user-blocked action to a visible blocker and current attention area', () => {
    const initial = makeSnapshot();
    const firstEvaluation = evaluated(initial);
    const recommendation = firstEvaluation.recommendations.find((item) => item.state !== 'BLOCKED') ?? firstEvaluation.recommendations[0];
    expect(recommendation).toBeDefined();
    const blocked = instanceFor(recommendation!, initial, 'BLOCKED');
    const snapshot = makeSnapshot({ actionInstances: [blocked] });
    const model = buildNavigatorModel(snapshot, evaluated(snapshot), pack.actions);

    expect(model.blockedActions).toHaveLength(1);
    expect(model.blockedCount).toBe(1);
    expect(model.currentStage.id).toBe(model.blockedActions[0]?.stage);
    expect(model.currentStageStatus).toBe('BLOCKED');
  });

  it('does not infer stage completion solely from one completed action, but honors explicit responder status', () => {
    const initial = makeSnapshot();
    const firstEvaluation = evaluated(initial);
    const recommendation = firstEvaluation.recommendations.find((item) => item.state !== 'BLOCKED') ?? firstEvaluation.recommendations[0];
    const completed = instanceFor(recommendation!, initial, 'COMPLETED');
    const stage = buildNavigatorModel(initial, firstEvaluation, pack.actions).actions.find((item) => item.actionDefinitionId === completed.actionDefinitionId)?.stage;
    expect(stage).toBeDefined();
    const snapshot = makeSnapshot({ actionInstances: [completed] });
    const model = buildNavigatorModel(snapshot, evaluated(snapshot), pack.actions);
    const view = model.stages.find((item) => item.definition.id === stage);
    expect(view?.status).not.toBe('COMPLETE');

    const explicit = makeFact({
      id: ids.fact,
      key: `navigator.stage.${String(stage)}.status`,
      value: 'COMPLETE',
      observation: 'Responder explicitly marked this stage complete.'
    });
    const explicitSnapshot = makeSnapshot({ actionInstances: [completed], facts: [explicit] });
    const explicitModel = buildNavigatorModel(explicitSnapshot, evaluated(explicitSnapshot), pack.actions);
    expect(explicitModel.stages.find((item) => item.definition.id === stage)?.status).toBe('COMPLETE');
    expect(explicitModel.stages.find((item) => item.definition.id === stage)?.explicit).toBe(true);
  });
});

describe('NIST traceability presentation metadata', () => {
  it('covers every packed action with explicit non-certification topic alignment', async () => {
    const { buildNistTraceability } = await import('@/navigator/traceability');
    const traceability = buildNistTraceability(pack.actions);
    expect(traceability).toHaveLength(pack.actions.length);
    expect(new Set(traceability.map((item) => item.actionId)).size).toBe(pack.actions.length);
    for (const item of traceability) {
      expect(item.claimLevel).toBe('TOPIC_ALIGNMENT');
      expect(item.nistFunctions.length).toBeGreaterThan(0);
      expect(item.csfCategories.length).toBeGreaterThan(0);
      expect(item.sp80061Relationship.length).toBeGreaterThan(20);
      expect(item.rationale.length).toBeGreaterThan(20);
    }
  });
});
