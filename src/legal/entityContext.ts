import type { EntityContext } from '@/domain/legalTypes';
import { entityContextSchema } from '@/domain/entitySchemas';

export { entityContextSchema };

export function parseEntityContext(input: unknown): EntityContext {
  return entityContextSchema.parse(input) as EntityContext;
}

export function entityContextQuestions(context: EntityContext): readonly string[] {
  const questions: string[] = [];
  if (context.regulatedRoles.length === 0) questions.push('Which regulated roles has an authorized assessor explicitly assigned to this legal entity?');
  if (context.establishmentCountries.length === 0) questions.push('In which countries is this legal entity established?');
  if (context.sectors.length === 0) questions.push('Which regulated sectors apply to this legal entity?');
  if (context.assessorActorId === null || context.assessedAt === null) questions.push('Who assessed this entity context, and when?');
  if (context.sizeClass === 'UNKNOWN') questions.push('Is entity size relevant to an exemption or reporting route?');
  return questions;
}

export function entityContextComplete(context: EntityContext): boolean {
  return entityContextQuestions(context).length === 0;
}
