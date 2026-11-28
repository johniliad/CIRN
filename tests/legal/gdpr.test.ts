import { describe, expect, it } from 'vitest';
import { evaluateApplicability } from '@/legal/applicability';
import { computeObligationClock } from '@/legal/clocks';
import { assessGdprBreach } from '@/legal/gdpr';
import { loadLegalPacks } from '@/legal/packs';
import { clockContext, entityContext, legalProfile, timestampFact } from './fixtures';

const gdpr = loadLegalPacks().find((pack) => pack.profileKey === 'GDPR')!;
if (!gdpr) throw new Error('GDPR pack missing');

function gdprClock(id: string, kind = 'GDPR_CONTROLLER_AWARENESS') {
  const obligation = gdpr.obligations.find((candidate) => candidate.id === id);
  if (!obligation) throw new Error(`Missing ${id}`);
  return computeObligationClock(obligation, {
    caseId: '77777777-7777-4777-8777-777777777777',
    legalEntityId: '33333333-3333-4333-8333-333333333333',
    profile: legalProfile({ profileKey: 'GDPR' }),
    timestampFacts: [timestampFact(kind, '2026-01-01T00:00:00.000Z')],
    submissions: [],
    context: clockContext(),
  });
}

describe('GDPR overlay', () => {
  it('keeps applicability assessor-owned even when controller role is declared', () => {
    const result = evaluateApplicability(gdpr, entityContext(['CONTROLLER']));
    expect(result.status).toBe('POTENTIALLY_APPLICABLE');
    expect(result.rationale).toContain('never infers');
  });

  it('computes the controller authority outer planning limit without erasing undue delay', () => {
    const clock = gdprClock('GDPR-AUTHORITY-72');
    expect(clock.unadjustedDueUtc).toBe('2026-01-04T00:00:00.000Z');
    expect(clock.derivation.join(' ')).toMatch(/undue delay/i);
  });

  it('uses no fixed outer hour for processor-to-controller notification', () => {
    const clock = gdprClock('GDPR-PROCESSOR-TO-CONTROLLER', 'GDPR_PROCESSOR_AWARENESS');
    expect(clock.durationType).toBe('WITHOUT_UNDUE_DELAY');
    expect(clock.unadjustedDueUtc).toBeNull();
  });

  it('accepts a controller no-risk conclusion only with documented attributable basis', () => {
    const input = {
      role: 'CONTROLLER' as const,
      confidentialityAffected: true,
      integrityAffected: false,
      availabilityAffected: false,
      riskToIndividualsUnlikely: true,
      highRiskToIndividuals: false,
      documentedBasis: 'Documented contextual assessment: encrypted device, keys protected, no credible access path.',
    };
    expect(assessGdprBreach(input).authorityNotification).toBe('DOCUMENTED_NO_RISK_EXCEPTION');
    expect(assessGdprBreach({ ...input, documentedBasis: 'encrypted' }).authorityNotification).toBe('ASSESSMENT_REQUIRED');
  });

  it('routes processor breaches to the controller without making it a universal authority clock', () => {
    const result = assessGdprBreach({
      role: 'PROCESSOR', confidentialityAffected: true, integrityAffected: false, availabilityAffected: false,
      riskToIndividualsUnlikely: null, highRiskToIndividuals: null, documentedBasis: '',
    });
    expect(result.processorToControllerRequired).toBe(true);
    expect(result.authorityNotification).toBe('ASSESSMENT_REQUIRED');
  });

  it('treats availability loss as a possible breach and high risk as the subject-communication trigger', () => {
    const result = assessGdprBreach({
      role: 'CONTROLLER', confidentialityAffected: false, integrityAffected: false, availabilityAffected: true,
      riskToIndividualsUnlikely: false, highRiskToIndividuals: true, documentedBasis: '',
    });
    expect(result.breachEstablished).toBe(true);
    expect(result.subjectCommunication).toBe('REQUIRED');
  });
});
