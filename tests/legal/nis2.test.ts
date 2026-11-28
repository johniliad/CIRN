import { describe, expect, it } from 'vitest';
import type { SubmissionRecord } from '@/domain/legalTypes';
import { computeObligationClock } from '@/legal/clocks';
import { loadLegalPacks } from '@/legal/packs';
import { clockContext, legalProfile, submission, timestampFact } from './fixtures';

const nis2 = loadLegalPacks().find((pack) => pack.profileKey === 'NIS2')!;
if (!nis2) throw new Error('NIS2 pack missing');

function clockFor(id: string, facts = [timestampFact('NIS2_SIGNIFICANCE_AWARENESS', '2026-01-01T00:00:00.000Z')], submissions: readonly SubmissionRecord[] = []) {
  const obligation = nis2.obligations.find((candidate) => candidate.id === id);
  if (!obligation) throw new Error(`Obligation ${id} missing`);
  return computeObligationClock(obligation, {
    caseId: '77777777-7777-4777-8777-777777777777',
    legalEntityId: '33333333-3333-4333-8333-333333333333',
    profile: legalProfile(),
    timestampFacts: facts,
    submissions,
    context: clockContext(),
  });
}

describe('NIS2 clock pack', () => {
  it('computes awareness-based 24-hour and 72-hour outer limits', () => {
    expect(clockFor('NIS2-EARLY-WARNING-24').unadjustedDueUtc).toBe('2026-01-02T00:00:00.000Z');
    expect(clockFor('NIS2-NOTIFICATION-72').unadjustedDueUtc).toBe('2026-01-04T00:00:00.000Z');
    expect(clockFor('NIS2-NOTIFICATION-72').derivation.join(' ')).toMatch(/without undue delay/i);
  });

  it('anchors the final report to actual notification and uses a calendar month across leap month-end', () => {
    const final = clockFor('NIS2-FINAL-ONE-MONTH', [], [submission('NIS2-NOTIFICATION-72', '2024-01-31T10:00:00.000Z')]);
    expect(final.unadjustedDueUtc).toBe('2024-02-29T10:00:00.000Z');
    expect(final.anchor.confirmed).toBe(true);
    expect(final.anchor.proposedMapping).toBe(true);
  });

  it('missing or disputed awareness creates an indeterminate provisional clock rather than a clean state', () => {
    const missing = clockFor('NIS2-EARLY-WARNING-24', []);
    expect(missing.currentState).toBe('AWAITING_ANCHOR');
    expect(missing.provisionalReason).toContain('anchor is missing');
    const disputed = clockFor('NIS2-EARLY-WARNING-24', [timestampFact('NIS2_SIGNIFICANCE_AWARENESS', null)]);
    expect(disputed.currentState).toBe('AWAITING_ANCHOR');
  });

  it('preserves uncertain anchor ranges and plans on the earliest candidate', () => {
    const fact = timestampFact('NIS2_SIGNIFICANCE_AWARENESS', null, 1, {
      precision: 'RANGE',
      rangeStartUtc: '2026-01-01T00:00:00.000Z',
      rangeEndUtc: '2026-01-01T06:00:00.000Z',
    });
    const result = clockFor('NIS2-EARLY-WARNING-24', [fact]);
    expect(result.currentState).toBe('PROVISIONAL');
    expect(result.earliestCandidateDueUtc).toBe('2026-01-02T00:00:00.000Z');
    expect(result.latestCandidateDueUtc).toBe('2026-01-02T06:00:00.000Z');
  });

  it('keeps ongoing-incident progress reporting manual instead of inventing a clock', () => {
    const progress = clockFor('NIS2-ONGOING-PROGRESS', [], [submission('NIS2-NOTIFICATION-72', '2026-01-01T12:00:00.000Z')]);
    expect(progress.durationType).toBe('MANUAL_ASSESSMENT');
    expect(progress.unadjustedDueUtc).toBeNull();
    expect(progress.reviewRequired).toBe(true);
  });
});
