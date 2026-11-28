import { Temporal } from '@js-temporal/polyfill';
import { z } from 'zod';
import * as enums from '@/domain/enums';
import { MAX_IMPORT_BYTES, MAX_IMPORT_ENTRIES, MAX_STRING_LENGTH } from '@/app/constants';

export const idSchema = z.string().regex(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[47][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/, 'must be a UUIDv4 or UUIDv7');
export const shortTextSchema = z.string().trim().min(1).max(500);
export const longTextSchema = z.string().trim().min(1).max(MAX_STRING_LENGTH);
export const optionalShortTextSchema = z.string().trim().max(500).nullable();
export const optionalLongTextSchema = z.string().trim().max(MAX_STRING_LENGTH).nullable();
export const boundedShortArraySchema = z.array(shortTextSchema).max(100);
export const boundedLongArraySchema = z.array(longTextSchema).max(100);
export const idArraySchema = z.array(idSchema).max(MAX_IMPORT_ENTRIES);
export const instantSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/, 'must be a UTC ISO instant')
  .max(100)
  .refine((value) => {
    try {
      Temporal.Instant.from(value);
      return true;
    } catch {
      return false;
    }
  }, 'must be a valid UTC ISO instant');
export const nullableInstantSchema = instantSchema.nullable();
export const versionSchema = z.string().trim().min(1).max(80);
export const zoneSchema = z.string().trim().min(1).max(100);

export const phaseSchema = z.enum(enums.PHASES);
export const phaseStateSchema = z.enum(enums.PHASE_STATES);
export const caseStatusSchema = z.enum(enums.CASE_STATUSES);
export const actionStateSchema = z.enum(enums.ACTION_STATES);
export const factStateSchema = z.enum(enums.FACT_STATES);
export const profileStateSchema = z.enum(enums.PROFILE_STATES);
export const clockStateSchema = z.enum(enums.CLOCK_STATES);
export const caseModeSchema = z.enum(enums.CASE_MODES);
export const confidenceSchema = z.enum(enums.CONFIDENCE_LEVELS);
export const timestampPrecisionSchema = z.enum(enums.TIMESTAMP_PRECISIONS);
export const serviceTrackStateSchema = z.enum(enums.SERVICE_TRACK_STATES);
export const severitySchema = z.enum(enums.SEVERITIES);
export const decisionKindSchema = z.enum(enums.DECISION_KINDS);

export const provenanceSchema = z.object({
  recordedByActorId: idSchema,
  attribution: z.enum(['SELF_ASSERTED', 'SERVER_AUTHENTICATED', 'IMPORTED', 'SYSTEM_DERIVED']),
  sourceSystem: shortTextSchema,
  methodologyPackId: idSchema.nullable(),
  methodologyPackVersion: versionSchema.nullable(),
  importedFromEventId: idSchema.nullable()
}).strict();

export const entityBaseShape = {
  id: idSchema,
  schemaVersion: z.number().int().min(1).max(1_000),
  createdAt: instantSchema,
  updatedAt: instantSchema,
  caseMode: caseModeSchema,
  provenance: provenanceSchema
};

export const roleSchema = z.enum([
  'INCIDENT_COMMANDER', 'DEPUTY_COMMANDER', 'TECHNICAL_LEAD', 'ANALYST', 'EVIDENCE_CUSTODIAN',
  'SYSTEM_OWNER', 'BUSINESS_OWNER', 'IDENTITY_LEAD', 'NETWORK_LEAD', 'CLOUD_LEAD', 'LEGAL',
  'PRIVACY_LEAD', 'REGULATORY_OWNER', 'COMMUNICATIONS', 'CONTINUITY_LEAD', 'EXECUTIVE_APPROVER',
  'SUPPLIER_LIAISON', 'SCRIBE', 'REVIEWER', 'OBSERVER'
]);

export const actorSchema = z.object({
  ...entityBaseShape,
  displayName: shortTextSchema,
  roles: z.array(roleSchema).min(1).max(20),
  organizationId: idSchema.nullable(),
  contactReference: optionalShortTextSchema,
  active: z.boolean()
}).strict();

export const timestampFactSchema = z.object({
  ...entityBaseShape,
  caseId: idSchema.nullable(),
  kind: shortTextSchema,
  utcInstant: nullableInstantSchema,
  originalInput: z.string().trim().min(1).max(500),
  zone: zoneSchema,
  precision: timestampPrecisionSchema,
  confidence: confidenceSchema,
  rangeStartUtc: nullableInstantSchema,
  rangeEndUtc: nullableInstantSchema,
  actorId: idSchema,
  rationale: longTextSchema,
  revision: z.number().int().min(0).max(1_000_000)
}).strict();

export const factValueSchema = z.union([z.string().max(MAX_STRING_LENGTH), z.number().finite(), z.boolean(), z.null()]);
export const importBytesSchema = z.number().int().positive().max(MAX_IMPORT_BYTES);
