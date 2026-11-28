import { describe, expect, it } from 'vitest';
import { loadBundledPack } from '@/packs/index';
import { evaluate } from '@/rules/engine';
import { FixedClock } from '@/time/clock';
import { makeSnapshot } from '../domain/fixtures';
import { legalProfile, timestampFact } from './fixtures';

describe('engine legal clock integration', () => {
  it('computes enabled profile clocks from snapshot timestamp facts without network or hidden state', () => {
    const snapshot = makeSnapshot({
      legalProfiles: [legalProfile()],
      timestampFacts: [timestampFact('NIS2_SIGNIFICANCE_AWARENESS', '2026-01-01T00:00:00.000Z')],
    });
    const result = evaluate(snapshot, loadBundledPack(), undefined, new FixedClock('2026-01-01T01:00:00.000Z'));
    const early = result.clocks.find((clock) => clock.obligationId === 'NIS2-EARLY-WARNING-24');
    expect(early?.unadjustedDueUtc).toBe('2026-01-02T00:00:00.000Z');
    expect(early?.reviewRequired).toBe(true);
  });

  it('does not treat missing scenario action-request facts as true', () => {
    const result = evaluate(makeSnapshot(), loadBundledPack(), undefined, new FixedClock('2026-01-01T01:00:00.000Z'));
    expect(result.recommendations.some((item) => item.actionDefinition.id === 'SC-RAN-01')).toBe(false);
    expect(result.recommendations.some((item) => item.explanation.ruleId === 'RULE-P01')).toBe(false);
  });
});
