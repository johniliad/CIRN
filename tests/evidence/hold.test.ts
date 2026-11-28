import { describe, expect, it } from 'vitest';
import { canRequestDisposition, registerEvidence } from '@/evidence/custody';
import { evaluateRetention } from '@/evidence/retention';
import { ids, makeActor, makeEvidence, makeLegalHold } from '../domain/fixtures';

describe('evidence retention and legal holds', () => {
  it('blocks disposition while a hold is active and never disposes evidence', () => {
    const actor = makeActor();
    const evidence = registerEvidence({ ...makeEvidence(), id: ids.evidence, caseId: ids.case }, actor, '2026-01-01T01:00:00.000Z');
    const result = canRequestDisposition(evidence, [makeLegalHold({ active: true })]);
    expect(result.allowed).toBe(false);
    expect(result.reasons.join(' ')).toContain('legal hold');
  });

  it('flags retention review without inventing hard-coded retention years', () => {
    const evidence = makeEvidence({ expectedExpiryAt: '2026-01-01T00:00:00.000Z' });
    const result = evaluateRetention(evidence, [], '2026-01-02T00:00:00.000Z');
    expect(result.reviewDue).toBe(true);
    expect(result.disposalBlocked).toBe(false);
  });
});
