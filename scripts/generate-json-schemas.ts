import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { z } from 'zod';
import { ACTION_STATES, PHASES, PHASE_STATES } from '@/domain/enums';
import {
  actionDefinitionSchema,
  actionInstanceSchema,
  actorSchema,
  assessmentResultSchema,
  communicationSchema,
  correctiveActionSchema,
  custodyEventSchema,
  decisionSchema,
  evidenceSchema,
  factSchema,
  importManifestSchema,
  incidentCaseSchema,
  journalEventSchema,
  legalHoldSchema,
  legalProfileSchema,
  entityContextSchema,
  submissionRecordEntitySchema,
  serviceTrackSchema,
  timestampFactSchema
} from '@/domain/schemas';

type JsonObject = Record<string, unknown>;
type NamedSchema = {
  readonly name: string;
  readonly title: string;
  readonly schema: z.ZodTypeAny;
};

const scalarFactValue: JsonObject = { type: ['string', 'number', 'boolean', 'null'] };
const predicatePath: JsonObject = { type: 'string', minLength: 1, maxLength: 500 };

function exactObject(required: readonly string[], properties: JsonObject): JsonObject {
  return { type: 'object', required, properties, additionalProperties: false };
}

function comparisonPredicate(op: 'gt' | 'gte' | 'lt' | 'lte'): JsonObject {
  return exactObject(['op', 'path', 'value'], {
    op: { const: op },
    path: predicatePath,
    value: { type: 'number' }
  });
}

function predicateJsonSchema(): JsonObject {
  const recursive = { $ref: '#/$defs/predicate' };
  return {
    type: 'object',
    anyOf: [
      exactObject(['op', 'operands'], {
        op: { const: 'all' },
        operands: { type: 'array', minItems: 1, maxItems: 32, items: recursive }
      }),
      exactObject(['op', 'operands'], {
        op: { const: 'any' },
        operands: { type: 'array', minItems: 1, maxItems: 32, items: recursive }
      }),
      exactObject(['op', 'operand'], {
        op: { const: 'not' },
        operand: recursive
      }),
      exactObject(['op', 'path', 'value'], {
        op: { const: 'eq' },
        path: predicatePath,
        value: scalarFactValue
      }),
      exactObject(['op', 'path', 'value'], {
        op: { const: 'neq' },
        path: predicatePath,
        value: scalarFactValue
      }),
      comparisonPredicate('gt'),
      comparisonPredicate('gte'),
      comparisonPredicate('lt'),
      comparisonPredicate('lte'),
      exactObject(['op', 'path', 'values'], {
        op: { const: 'in' },
        path: predicatePath,
        values: { type: 'array', maxItems: 100, items: scalarFactValue }
      }),
      exactObject(['op', 'path'], {
        op: { const: 'exists' },
        path: predicatePath
      }),
      exactObject(['op', 'path'], {
        op: { const: 'known' },
        path: predicatePath
      }),
      exactObject(['op', 'path', 'hours'], {
        op: { const: 'elapsedGte' },
        path: predicatePath,
        hours: { type: 'number', minimum: 0 }
      }),
      exactObject(['op', 'actionDefinitionId', 'scopeId', 'state'], {
        op: { const: 'actionState' },
        actionDefinitionId: predicatePath,
        scopeId: { anyOf: [{ type: 'string', minLength: 1, maxLength: 500 }, { type: 'null' }] },
        state: { enum: ACTION_STATES }
      }),
      exactObject(['op', 'phase', 'state'], {
        op: { const: 'phaseState' },
        phase: { enum: PHASES },
        state: { enum: PHASE_STATES }
      }),
      exactObject(['op', 'profileId'], {
        op: { const: 'profileEnabled' },
        profileId: predicatePath
      })
    ]
  };
}

const schemas: readonly NamedSchema[] = [
  { name: 'actor', title: 'CIRN Actor', schema: actorSchema },
  { name: 'timestamp-fact', title: 'CIRN Timestamp Fact', schema: timestampFactSchema },
  { name: 'fact', title: 'CIRN Fact', schema: factSchema },
  { name: 'incident-case', title: 'CIRN Incident Case', schema: incidentCaseSchema },
  { name: 'service-track', title: 'CIRN Service Track', schema: serviceTrackSchema },
  { name: 'decision', title: 'CIRN Decision', schema: decisionSchema },
  { name: 'evidence', title: 'CIRN Evidence Record', schema: evidenceSchema },
  { name: 'custody-event', title: 'CIRN Custody Event', schema: custodyEventSchema },
  { name: 'legal-hold', title: 'CIRN Legal Hold', schema: legalHoldSchema },
  { name: 'communication', title: 'CIRN Communication', schema: communicationSchema },
  { name: 'corrective-action', title: 'CIRN Corrective Action', schema: correctiveActionSchema },
  { name: 'action-instance', title: 'CIRN Action Instance', schema: actionInstanceSchema },
  { name: 'assessment-result', title: 'CIRN Assessment Result', schema: assessmentResultSchema },
  { name: 'journal-event', title: 'CIRN Journal Event', schema: journalEventSchema },
  { name: 'legal-profile', title: 'CIRN Legal Profile', schema: legalProfileSchema },
  { name: 'entity-context', title: 'CIRN Legal Entity Context', schema: entityContextSchema },
  { name: 'submission-record', title: 'CIRN Submission Record', schema: submissionRecordEntitySchema },
  { name: 'action-definition', title: 'CIRN Action Definition', schema: actionDefinitionSchema },
  { name: 'import-manifest', title: 'CIRN Import Manifest', schema: importManifestSchema }
];

function baseJsonSchema(named: NamedSchema): JsonObject {
  const generated = z.toJSONSchema(named.schema, {
    target: 'draft2020-12',
    unrepresentable: 'any'
  }) as JsonObject;
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: `urn:cirn:schema:1.0:${named.name}`,
    title: named.title,
    ...generated
  };
}

function withExecutablePredicate(schema: JsonObject): JsonObject {
  const clone = structuredClone(schema) as JsonObject;
  const properties = clone.properties as JsonObject | undefined;
  if (!properties) throw new Error('Generated action schema lacks properties.');
  properties.predicate = { $ref: '#/$defs/predicate' };
  clone.$defs = { ...(clone.$defs as JsonObject | undefined), predicate: predicateJsonSchema() };
  return clone;
}

function standalonePredicateSchema(): JsonObject {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'urn:cirn:schema:1.0:predicate',
    title: 'CIRN Predicate',
    $ref: '#/$defs/predicate',
    $defs: { predicate: predicateJsonSchema() }
  };
}

function renderSchema(named: NamedSchema): JsonObject {
  const generated = baseJsonSchema(named);
  return named.name === 'action-definition' ? withExecutablePredicate(generated) : generated;
}

const outputDirectory = path.resolve('docs/schema');
const checkOnly = process.argv.includes('--check');
const outputs = new Map<string, string>();
for (const named of schemas) {
  outputs.set(`${named.name}.schema.json`, `${JSON.stringify(renderSchema(named), null, 2)}\n`);
}
outputs.set('predicate.schema.json', `${JSON.stringify(standalonePredicateSchema(), null, 2)}\n`);

let stale = false;
for (const [fileName, content] of outputs) {
  const target = path.join(outputDirectory, fileName);
  if (!existsSync(target) || readFileSync(target, 'utf8') !== content) {
    stale = true;
    if (!checkOnly) {
      mkdirSync(outputDirectory, { recursive: true });
      writeFileSync(target, content, 'utf8');
    }
  }
}
if (checkOnly && stale) {
  console.error('Generated JSON Schema files are stale. Run npm run generate:schemas.');
  process.exit(1);
}
console.log(`${checkOnly ? 'Verified' : 'Generated'} ${outputs.size} JSON Schema documents.`);
