import { z } from 'zod';
import type { ObligationDefinition } from '@/domain/legalTypes';
import { boundedLongArraySchema, boundedShortArraySchema, longTextSchema, nullableInstantSchema, optionalShortTextSchema, shortTextSchema, versionSchema } from '@/domain/schemaPrimitives';

const verificationSchema = z.enum(['UNVERIFIED', 'PARTIALLY_VERIFIED', 'ARTICLE_VERIFIED', 'REVIEW_REQUIRED', 'NOT_CLAIMED']);
const durationSchema = z.enum(['ELAPSED_HOURS', 'ELAPSED_DAYS', 'CALENDAR_MONTHS', 'SPECIFIC_INSTANT', 'WITHOUT_UNDUE_DELAY', 'REVIEWED_BUSINESS_CALENDAR', 'MANUAL_ASSESSMENT']);

export const obligationDefinitionSchema = z.object({
  id: shortTextSchema,
  profileKey: shortTextSchema,
  kind: z.enum(['STATUTORY', 'REGULATOR_INSTRUCTION', 'CONTRACTUAL', 'INTERNAL_TARGET', 'ORGANIZATION_CONFIGURED']),
  name: shortTextSchema,
  sourceReference: shortTextSchema,
  sourceVersion: versionSchema,
  verificationStatus: verificationSchema,
  triggerPredicateDescription: longTextSchema,
  anchorSemantic: shortTextSchema,
  durationType: durationSchema,
  durationValue: z.number().finite().positive().nullable(),
  specificDueAt: nullableInstantSchema,
  recipient: shortTextSchema,
  timezone: shortTextSchema,
  requiredFields: boundedShortArraySchema,
  approverRole: optionalShortTextSchema,
  holidayCalendarId: optionalShortTextSchema,
  businessDayRuleId: optionalShortTextSchema,
  organizationConfigured: z.boolean(),
  withoutUndueDelayIndependent: z.boolean(),
  incompleteRules: boundedLongArraySchema,
}).strict();

export const entityTestsSchema = z.object({
  requiredRoles: z.array(z.enum(['CONTROLLER', 'PROCESSOR', 'MANUFACTURER', 'DIGITAL_PROVIDER', 'FINANCIAL_ENTITY', 'NIS2_ENTITY', 'CUSTOM'])).max(10),
  sectorsAny: boundedShortArraySchema,
  countriesAny: boundedShortArraySchema,
  servicesAny: boundedShortArraySchema,
  sizeIn: z.array(z.enum(['MICRO', 'SMALL', 'MEDIUM', 'LARGE', 'UNKNOWN'])).max(5),
  explicitMismatchMeansNotApplicable: z.boolean(),
}).strict();

export const reportingRouteSchema = z.object({
  id: shortTextSchema,
  authorityLabel: shortTextSchema,
  channel: shortTextSchema,
  url: optionalShortTextSchema,
  routeType: z.enum(['OFFICIAL', 'CONTRACTUAL', 'INTERNAL', 'MANUAL_FALLBACK', 'UNVERIFIED']),
  officialTerminology: longTextSchema,
  formVersion: shortTextSchema,
  lastCheckedAt: shortTextSchema,
  verificationStatus: verificationSchema,
  notes: longTextSchema,
}).strict();

export const legalPackSchema = z.object({
  id: shortTextSchema,
  profileKey: shortTextSchema,
  name: shortTextSchema,
  version: versionSchema,
  effectiveAt: nullableInstantSchema,
  jurisdiction: shortTextSchema,
  sourceIds: boundedShortArraySchema,
  verificationStatus: verificationSchema,
  entityTests: entityTestsSchema,
  obligations: z.array(obligationDefinitionSchema).min(1).max(100),
  reportingRoutes: z.array(reportingRouteSchema).max(20).optional(),
  unresolvedMappings: boundedLongArraySchema,
}).strict();

export type LegalPack = z.infer<typeof legalPackSchema>;

export function parseLegalPack(input: unknown): LegalPack {
  const pack = legalPackSchema.parse(input);
  for (const obligation of pack.obligations) {
    if (obligation.profileKey !== pack.profileKey) throw new Error(`Obligation ${obligation.id} has mismatched profile key.`);
    if ((obligation.durationType === 'ELAPSED_HOURS' || obligation.durationType === 'ELAPSED_DAYS' || obligation.durationType === 'CALENDAR_MONTHS') && obligation.durationValue === null) {
      throw new Error(`Obligation ${obligation.id} lacks a duration value.`);
    }
  }
  return pack;
}

export function parseObligation(input: unknown): ObligationDefinition {
  return obligationDefinitionSchema.parse(input) as ObligationDefinition;
}
