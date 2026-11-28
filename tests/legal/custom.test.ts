import { describe, expect, it } from 'vitest';
import { customObligationDefinition } from '@/legal/customObligations';
import { clockSatisfiedByActualSubmission, validateSubmission } from '@/legal/submissions';
import { submission } from './fixtures';

describe('custom obligations and submissions', () => {
  it('labels custom duties as organization-configured and never nationally verified', () => {
    const obligation = customObligationDefinition({
      sourceReference: 'Contract clause 12.3',
      applicableOrganization: 'Synthetic Legal Entity',
      trigger: 'Supplier confirms security incident affecting service.',
      anchor: 'Supplier notice awareness',
      timeBasis: 'ELAPSED_HOURS',
      durationValue: 12,
      recipient: 'Customer success contact',
      timezone: 'Europe/Athens',
      requiredFields: ['notice', 'scope', 'next update'],
      approver: 'REGULATORY_OWNER',
      verificationState: 'NOT_CLAIMED',
    }, 'CUSTOM-SUPPLIER-12H');
    expect(obligation.kind).toBe('ORGANIZATION_CONFIGURED');
    expect(obligation.durationValue).toBe(12);
    expect(obligation.incompleteRules.join(' ')).toContain('not represented as nationally verified');
  });

  it('requires duration data for elapsed custom duties', () => {
    expect(() => customObligationDefinition({
      sourceReference: 'Contract', applicableOrganization: 'Org', trigger: 'Trigger', anchor: 'Anchor', timeBasis: 'ELAPSED_HOURS',
      recipient: 'Recipient', timezone: 'UTC', requiredFields: [], approver: null, verificationState: 'UNVERIFIED',
    }, 'CUSTOM-BAD')).toThrow('duration value');
  });

  it('does not let a draft or receipt-less record satisfy an external obligation', () => {
    expect(validateSubmission(submission('NIS2-NOTIFICATION-72', null)).submittedAt).toBeNull();
    expect(clockSatisfiedByActualSubmission({
      clockId: 'c', obligationId: 'o', caseId: 'case', legalEntityId: 'entity', applicabilityState: 'APPLICABLE', triggerEvidenceIds: [],
      anchor: { fact: null, semantic: 's', confirmed: false, disputed: false, proposedMapping: false, rationale: 'r' }, originalAnchorUtc: null,
      originalDueUtc: null, unadjustedDueUtc: null, adjustedDueUtc: null, earliestCandidateDueUtc: null, latestCandidateDueUtc: null,
      timezone: 'UTC', durationType: 'ELAPSED_HOURS', exceptions: [], policyVersion: 'p', derivation: [], provisionalReason: null,
      currentState: 'RUNNING', lastCalculatedAt: '2026-01-01T00:00:00.000Z', actualSubmission: submission('o', null), reviewRequired: false,
    })).toBe(false);
  });
});
