import { z } from 'zod';
import * as enums from '@/domain/enums';
import { MAX_IMPORT_BYTES, MAX_IMPORT_ENTRIES } from '@/app/constants';
import type { ActionDefinition, Predicate } from '@/domain/actionTypes';
import type { IncidentCase } from '@/domain/types';
import {
  actionStateSchema,
  boundedLongArraySchema,
  boundedShortArraySchema,
  caseModeSchema,
  entityBaseShape,
  idSchema,
  instantSchema,
  longTextSchema,
  nullableInstantSchema,
  optionalShortTextSchema,
  phaseSchema,
  profileStateSchema,
  roleSchema,
  shortTextSchema,
  versionSchema
} from '@/domain/schemaPrimitives';
import {
  incidentCaseSchema as incidentSchema,
  factSchema as domainFactSchema,
  journalEventSchema as domainJournalEventSchema,
  evidenceSchema as domainEvidenceSchema,
  legalHoldSchema,
  actionInstanceSchema,
  assessmentResultSchema,
  actorSchema,
  timestampFactSchema,
  serviceTrackSchema,
  decisionSchema,
  communicationSchema,
  correctiveActionSchema,
  custodyEventSchema,
  entityContextSchema,
  legalProfileEntitySchema,
  submissionRecordEntitySchema
} from '@/domain/entitySchemas';

export const incidentCaseSchema = incidentSchema;
export const factSchema = domainFactSchema;
export const journalEventSchema = domainJournalEventSchema;
export const evidenceSchema = domainEvidenceSchema;
export {
  actorSchema,
  timestampFactSchema,
  serviceTrackSchema,
  decisionSchema,
  communicationSchema,
  correctiveActionSchema,
  custodyEventSchema,
  legalHoldSchema,
  actionInstanceSchema,
  assessmentResultSchema,
  entityContextSchema,
  legalProfileEntitySchema,
  submissionRecordEntitySchema
};

const predicateOps = ['all', 'any', 'not', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'exists', 'known', 'elapsedGte', 'actionState', 'phaseState', 'profileEnabled'] as const;
const factValueTypes = new Set(['string', 'number', 'boolean']);
const operatorKeys: Record<(typeof predicateOps)[number], readonly string[]> = {
  all: ['op', 'operands'],
  any: ['op', 'operands'],
  not: ['op', 'operand'],
  eq: ['op', 'path', 'value'],
  neq: ['op', 'path', 'value'],
  gt: ['op', 'path', 'value'],
  gte: ['op', 'path', 'value'],
  lt: ['op', 'path', 'value'],
  lte: ['op', 'path', 'value'],
  in: ['op', 'path', 'values'],
  exists: ['op', 'path'],
  known: ['op', 'path'],
  elapsedGte: ['op', 'path', 'hours'],
  actionState: ['op', 'actionDefinitionId', 'scopeId', 'state'],
  phaseState: ['op', 'phase', 'state'],
  profileEnabled: ['op', 'profileId']
};

function validFactValue(value: unknown): boolean {
  return value === null || factValueTypes.has(typeof value);
}

function validPath(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 500;
}

function validatePredicateNode(value: unknown, depth: number): value is Predicate {
  if (depth > 12 || !value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const op = record.op;
  if (typeof op !== 'string' || !predicateOps.includes(op as (typeof predicateOps)[number])) return false;
  const typedOp = op as keyof typeof operatorKeys;
  const keys = Object.keys(record).sort();
  const expected = [...operatorKeys[typedOp]].sort();
  if (keys.length !== expected.length || keys.some((key, index) => key !== expected[index])) return false;
  if (typedOp === 'all' || typedOp === 'any') {
    return Array.isArray(record.operands) && record.operands.length > 0 && record.operands.length <= 32 && record.operands.every((child) => validatePredicateNode(child, depth + 1));
  }
  if (typedOp === 'not') return validatePredicateNode(record.operand, depth + 1);
  if (typedOp === 'eq' || typedOp === 'neq') return validPath(record.path) && validFactValue(record.value);
  if (typedOp === 'gt' || typedOp === 'gte' || typedOp === 'lt' || typedOp === 'lte') {
    return validPath(record.path) && typeof record.value === 'number' && Number.isFinite(record.value);
  }
  if (typedOp === 'in') {
    return validPath(record.path) && Array.isArray(record.values) && record.values.length <= 100 && record.values.every(validFactValue);
  }
  if (typedOp === 'exists' || typedOp === 'known') return validPath(record.path);
  if (typedOp === 'elapsedGte') return validPath(record.path) && typeof record.hours === 'number' && Number.isFinite(record.hours) && record.hours >= 0;
  if (typedOp === 'actionState') {
    return validPath(record.actionDefinitionId) && (record.scopeId === null || validPath(record.scopeId)) && enums.ACTION_STATES.includes(record.state as enums.ActionState);
  }
  if (typedOp === 'phaseState') {
    return enums.PHASES.includes(record.phase as enums.Phase) && enums.PHASE_STATES.includes(record.state as enums.PhaseState);
  }
  return validPath(record.profileId);
}

export const predicateSchema = z.custom<Predicate>((value) => validatePredicateNode(value, 0), 'invalid predicate');

export const sourceMappingSchema = z.object({
  sourceId: shortTextSchema,
  sourceVersion: versionSchema.nullable(),
  articleOrSection: optionalShortTextSchema,
  interpretation: longTextSchema,
  scope: longTextSchema,
  verificationLevel: z.enum(['TOPIC_ALIGNMENT', 'CLAUSE_VERIFIED', 'PENDING']),
  verifier: optionalShortTextSchema,
  verifiedAt: nullableInstantSchema,
  mappingLevel: z.enum(['TOPIC_ALIGNMENT', 'CLAUSE_VERIFIED', 'PENDING']),
  topic: optionalShortTextSchema
}).strict();

const actionDependencySchema = z.union([
  shortTextSchema,
  z.object({
    actionDefinitionId: shortTextSchema,
    satisfyingStates: z.array(actionStateSchema).min(1).max(10)
  }).strict()
]);

export const actionDefinitionSchema = z.object({
  id: shortTextSchema,
  version: versionSchema,
  title: shortTextSchema,
  phase: phaseSchema,
  scenarios: z.array(shortTextSchema).min(1).max(50),
  ownerRole: roleSchema,
  urgency: z.enum(['IMMEDIATE', 'HIGH', 'NORMAL', 'LOW']),
  recommendationStrength: z.enum(['REQUIRED_BY_POLICY', 'STRONGLY_RECOMMENDED', 'CONTEXTUAL', 'OPTIONAL']),
  obligationBasis: z.array(z.enum(['LAW', 'REGULATOR_INSTRUCTION', 'OFFICIAL_GUIDANCE', 'STANDARD_GUIDANCE', 'ORGANIZATION_POLICY', 'CONTRACT', 'CIRN_DESIGN', 'PRACTITIONER_GUIDANCE'])).min(1).max(8),
  legalApplicability: z.enum(['UNASSESSED', 'POSSIBLE', 'CONFIRMED', 'NOT_APPLICABLE', 'DISPUTED']),
  workflowGate: z.enum(['NONE', 'REQUIRED_FOR_TRANSITION', 'EMERGENCY_EXCEPTION_ALLOWED']),
  executionRisk: z.enum(['LOW', 'BUSINESS_DISRUPTION', 'EVIDENCE_LOSS', 'SAFETY', 'PRIVILEGE_CHANGE']),
  predicate: predicateSchema,
  unknownBehavior: z.enum(['ASK', 'BLOCK', 'ASSUME_UNKNOWN', 'ASSUME_FALSE']),
  dependencies: z.array(actionDependencySchema).max(50),
  questions: boundedLongArraySchema,
  steps: boundedLongArraySchema,
  completionChecks: boundedLongArraySchema,
  evidenceKinds: z.array(z.enum(['OBSERVATION_REFERENCE', 'EXTERNAL_REPOSITORY_REFERENCE', 'DECISION_RECORD', 'COMMUNICATION_RECORD', 'SUBMISSION_RECEIPT', 'TEST_RESULT', 'CUSTODY_RECORD', 'STRUCTURED_ASSESSMENT'])).max(20),
  sourceMappings: z.array(sourceMappingSchema).min(1).max(50),
  supersedes: z.array(shortTextSchema).max(50)
}).strict();

export const legalProfileSchema = z.object({
  ...entityBaseShape,
  profileKey: shortTextSchema,
  name: shortTextSchema,
  jurisdiction: shortTextSchema,
  entityContextId: idSchema,
  status: profileStateSchema,
  incidentTriggerStatus: z.enum(['NOT_ASSESSED', 'POSSIBLE', 'TRIGGERED', 'NOT_TRIGGERED', 'REVIEW_REQUIRED']),
  verificationStatus: z.enum(['UNVERIFIED', 'PARTIALLY_VERIFIED', 'ARTICLE_VERIFIED', 'REVIEW_REQUIRED', 'NOT_CLAIMED']),
  assessorActorId: idSchema.nullable(),
  assessedAt: nullableInstantSchema,
  reviewAt: nullableInstantSchema,
  sourceIds: boundedShortArraySchema,
  unresolvedQuestions: boundedLongArraySchema,
  enabled: z.boolean()
}).strict();

export const importManifestSchema = z.object({
  formatVersion: z.number().int().min(1).max(100),
  schemaVersion: z.number().int().min(1).max(1000),
  caseMode: caseModeSchema,
  caseId: idSchema,
  organizationId: idSchema.nullable(),
  packIds: z.array(idSchema).max(50),
  packDigests: z.array(z.string().trim().min(16).max(256)).max(50),
  exportedAt: instantSchema,
  redactionProfile: z.enum(['FULL', 'EXECUTIVE', 'REDACTED']),
  entryCount: z.number().int().min(1).max(MAX_IMPORT_ENTRIES),
  plaintextBytes: z.number().int().min(1).max(MAX_IMPORT_BYTES),
  ciphertextAlgorithm: z.literal('AES-GCM'),
  kdf: z.literal('PBKDF2-SHA-256'),
  integritySha256: z.string().trim().min(64).max(64)
}).strict();

export function parseCase(input: unknown): IncidentCase {
  return incidentCaseSchema.parse(input) as IncidentCase;
}

export function parseAction(input: unknown): ActionDefinition {
  return actionDefinitionSchema.parse(input) as ActionDefinition;
}

