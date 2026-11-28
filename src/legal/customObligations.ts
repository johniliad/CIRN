import type { CustomObligationInput, ObligationDefinition } from '@/domain/legalTypes';
import { z } from 'zod';
import { boundedShortArraySchema, longTextSchema, optionalShortTextSchema, shortTextSchema } from '@/domain/schemaPrimitives';

export const customObligationInputSchema = z.object({
  sourceReference: shortTextSchema,
  applicableOrganization: shortTextSchema,
  trigger: longTextSchema,
  anchor: longTextSchema,
  timeBasis: z.enum(['ELAPSED_HOURS', 'ELAPSED_DAYS', 'CALENDAR_MONTHS', 'SPECIFIC_INSTANT', 'WITHOUT_UNDUE_DELAY', 'REVIEWED_BUSINESS_CALENDAR', 'MANUAL_ASSESSMENT']),
  durationValue: z.number().finite().positive().nullish(),
  specificDueAt: z.string().datetime().nullish(),
  recipient: shortTextSchema,
  timezone: shortTextSchema,
  requiredFields: boundedShortArraySchema,
  approver: optionalShortTextSchema,
  verificationState: z.enum(['UNVERIFIED', 'PARTIALLY_VERIFIED', 'REVIEW_REQUIRED', 'NOT_CLAIMED']),
}).strict();

export function validateCustomObligation(input: unknown): CustomObligationInput {
  return customObligationInputSchema.parse(input) as CustomObligationInput;
}

export function customObligationDefinition(input: CustomObligationInput, id: string, profileKey = 'CUSTOM'): ObligationDefinition {
  const validated = validateCustomObligation(input);
  if ((validated.timeBasis === 'ELAPSED_HOURS' || validated.timeBasis === 'ELAPSED_DAYS' || validated.timeBasis === 'CALENDAR_MONTHS') && !validated.durationValue) throw new Error('Custom elapsed/calendar obligations require a duration value.');
  if (validated.timeBasis === 'SPECIFIC_INSTANT' && !validated.specificDueAt) throw new Error('Specific-instant custom obligations require a due instant.');
  return {
    id,
    profileKey,
    kind: 'ORGANIZATION_CONFIGURED',
    name: `Organization-configured duty: ${validated.recipient}`,
    sourceReference: validated.sourceReference,
    sourceVersion: 'organization-configured',
    verificationStatus: validated.verificationState,
    triggerPredicateDescription: validated.trigger,
    anchorSemantic: validated.anchor,
    durationType: validated.timeBasis,
    durationValue: validated.durationValue ?? null,
    specificDueAt: validated.specificDueAt ?? null,
    recipient: validated.recipient,
    timezone: validated.timezone,
    requiredFields: validated.requiredFields,
    approverRole: validated.approver,
    holidayCalendarId: null,
    businessDayRuleId: null,
    organizationConfigured: true,
    withoutUndueDelayIndependent: validated.timeBasis === 'WITHOUT_UNDUE_DELAY',
    incompleteRules: ['Organization-configured obligation is not represented as nationally verified by CIRN.'],
  };
}
