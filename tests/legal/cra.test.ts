import { describe, expect, it } from 'vitest';
import type { SubmissionRecord } from '@/domain/legalTypes';
import { evaluateApplicability } from '@/legal/applicability';
import { computeObligationClock } from '@/legal/clocks';
import { loadLegalPacks } from '@/legal/packs';
import { clockContext, entityContext, legalProfile, submission, timestampFact } from './fixtures';

const cra = loadLegalPacks().find((pack) => pack.profileKey === 'CRA')!;
if (!cra) throw new Error('CRA pack missing');

function craClock(id: string, facts = [timestampFact('CRA_VULN_AWARENESS', '2026-09-11T00:00:00.000Z')], submissions: readonly SubmissionRecord[] = []) {
  const obligation = cra.obligations.find((candidate) => candidate.id === id);
  if (!obligation) throw new Error(`Missing ${id}`);
  return computeObligationClock(obligation, {
    caseId: '77777777-7777-4777-8777-777777777777',
    legalEntityId: '33333333-3333-4333-8333-333333333333',
    profile: legalProfile({ profileKey: 'CRA' }),
    timestampFacts: facts,
    submissions,
    context: clockContext('2026-09-11T00:00:00.000Z'),
  });
}

describe('CRA manufacturer/product tracks', () => {
  it('separates actively exploited vulnerability clocks from severe incident clocks', () => {
    expect(craClock('CRA-VULN-EARLY-24').unadjustedDueUtc).toBe('2026-09-12T00:00:00.000Z');
    expect(craClock('CRA-VULN-NOTIFICATION-72').unadjustedDueUtc).toBe('2026-09-14T00:00:00.000Z');
    expect(craClock('CRA-INCIDENT-EARLY-24', [timestampFact('CRA_INCIDENT_AWARENESS', '2026-09-11T00:00:00.000Z')]).unadjustedDueUtc).toBe('2026-09-12T00:00:00.000Z');
  });

  it('anchors vulnerability final reporting to corrective or mitigating measure availability', () => {
    const clock = craClock('CRA-VULN-FINAL-14D', [timestampFact('CRA_CORRECTIVE_MEASURE_AVAILABLE', '2026-09-20T00:00:00.000Z')]);
    expect(clock.unadjustedDueUtc).toBe('2026-10-04T00:00:00.000Z');
  });

  it('anchors severe incident final reporting to actual incident notification using one calendar month', () => {
    const clock = craClock('CRA-INCIDENT-FINAL-ONE-MONTH', [], [submission('CRA-INCIDENT-NOTIFICATION-72', '2026-09-14T10:00:00.000Z')]);
    expect(clock.unadjustedDueUtc).toBe('2026-10-14T10:00:00.000Z');
    expect(clock.anchor.confirmed).toBe(true);
  });

  it('does not create a manufacturer clock for an ordinary product user', () => {
    const result = evaluateApplicability(cra, entityContext(['CUSTOM'], { services: ['ordinary product user'] }));
    expect(result.status).toBe('NOT_APPLICABLE');
    expect(result.mismatchCriteria).toContain('regulated role');
  });

  it('keeps manufacturer applicability and transitional scope reviewable rather than silently final', () => {
    const result = evaluateApplicability(cra, entityContext(['MANUFACTURER']));
    expect(result.status).toBe('POTENTIALLY_APPLICABLE');
    expect(cra.unresolvedMappings.join(' ')).toContain('11 September 2026');
  });
});
