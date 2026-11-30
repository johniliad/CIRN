import { describe, expect, it } from 'vitest';
import { loadBundledPack } from '@/packs/index';
import { buildNavigatorModel } from '@/navigator/model';
import { evaluate } from '@/rules/engine';
import { completeAction, instantiateAction } from '@/rules/instances';
import { FixedClock } from '@/time/clock';
import { ids, makeFact, makeSnapshot } from '../domain/fixtures';

const NOW = '2026-01-02T00:00:00.000Z';
const clock = new FixedClock(NOW);

describe('baseline response sequencing', () => {
  it('uses DAIR activity labels and exposes iterative loop reassessment only when triggered', async () => {
    const { NAVIGATOR_STAGES } = await import('@/navigator/model');
    expect(NAVIGATOR_STAGES.map((stage) => stage.title)).toEqual(['Detect', 'Verify & triage', 'Scope', 'Contain', 'Eradicate', 'Recover', 'Debrief']);
    const pack = loadBundledPack();
    expect(evaluate(makeSnapshot(), pack, undefined, clock).recommendations.map((item) => item.actionDefinition.id)).not.toContain('X05');
    const loopSnapshot = makeSnapshot({ facts: [makeFact({ key: 'confirmedNewAffectedService', value: true })] });
    expect(evaluate(loopSnapshot, pack, undefined, clock).recommendations.map((item) => item.actionDefinition.id)).toContain('X05');
  });

  it('starts with essential response foundations rather than conditional recovery, closure or administrative work', () => {
    const pack = loadBundledPack();
    const result = evaluate(makeSnapshot(), pack, undefined, clock);
    const firstIds = result.recommendations.slice(0, 4).map((item) => item.actionDefinition.id);
    expect(firstIds).toEqual(['D02', 'D09', 'D03', 'D08']);
    const recommendedIds = result.recommendations.map((item) => item.actionDefinition.id);
    for (const conditional of ['V01', 'E06', 'L01', 'J01', 'H05', 'X07', 'X05']) {
      expect(recommendedIds).not.toContain(conditional);
    }
    expect(recommendedIds).not.toContain('D05');
  });

  it('places containment option analysis before lower-priority analysis once triage/declaration work is complete', () => {
    const pack = loadBundledPack();
    const declaration = pack.actions.find((action) => action.id === 'D08');
    expect(declaration).toBeDefined();
    const completedDeclaration = completeAction(
      instantiateAction(declaration!, ids.case, 'default', NOW, ids.case),
      [ids.evidence],
      ids.actor,
      NOW,
      'Declared as a working security incident.',
      null,
      declaration,
    );
    const snapshot = makeSnapshot({ actionInstances: [completedDeclaration] });
    const result = evaluate(snapshot, pack, undefined, clock);
    const idsInOrder = result.recommendations.map((item) => item.actionDefinition.id);
    expect(idsInOrder).toContain('C01');
    expect(idsInOrder.indexOf('C01')).toBeLessThan(idsInOrder.indexOf('D12'));
    expect(idsInOrder.indexOf('C01')).toBeLessThan(idsInOrder.indexOf('D06'));
    expect(idsInOrder.indexOf('C01')).toBeLessThan(idsInOrder.indexOf('D10'));
    expect(idsInOrder.indexOf('C01')).toBeLessThan(idsInOrder.indexOf('D15'));
  });

  it('identifies the in-progress action as the current task', () => {
    const pack = loadBundledPack();
    const safety = pack.actions.find((action) => action.id === 'D02');
    expect(safety).toBeDefined();
    const started = {
      ...instantiateAction(safety!, ids.case, 'default', NOW, ids.case),
      state: 'IN_PROGRESS' as const,
      startedAt: NOW,
      updatedAt: '2026-01-02T00:05:00.000Z',
    };
    const snapshot = makeSnapshot({ actionInstances: [started] });
    const evaluation = evaluate(snapshot, pack, undefined, clock);
    const model = buildNavigatorModel(snapshot, evaluation, pack.actions);
    expect(model.currentAction?.actionDefinitionId).toBe('D02');
    expect(model.currentAction?.title).toBe('Assess immediate harm, safety and urgency');
  });
});
