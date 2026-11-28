import type { Predicate } from '@/domain/actionTypes';
import type { CaseSnapshot } from '@/domain/types';
import type { Clock } from '@/time/clock';
import { Temporal } from '@js-temporal/polyfill';
import { factTruth, resolveFact } from '@/rules/factResolver';
import { tvAnd, tvCompare, tvEquals, tvNot, tvOr, type Truth } from '@/rules/threeValue';

export interface PredicateContext {
  readonly snapshot: CaseSnapshot;
  readonly clock: Clock;
  readonly enabledProfiles: ReadonlySet<string>;
}

export type PredicateResult = { readonly truth: Truth; readonly factIds: string[]; readonly unknownPaths: string[] };

type MutableResult = { truth: Truth; factIds: Set<string>; unknownPaths: Set<string> };

function result(truth: Truth): MutableResult {
  return { truth, factIds: new Set(), unknownPaths: new Set() };
}

function merge(truth: Truth, children: readonly MutableResult[]): MutableResult {
  const merged = result(truth);
  for (const child of children) {
    child.factIds.forEach((id) => merged.factIds.add(id));
    child.unknownPaths.forEach((path) => merged.unknownPaths.add(path));
  }
  return merged;
}

function factValue(predicate: Extract<Predicate, { readonly path: string }>, context: PredicateContext): MutableResult {
  const fact = resolveFact(context.snapshot, predicate.path);
  const known = factTruth(fact);
  const output = result(known);
  if (fact) output.factIds.add(fact.id);
  if (known === 'UNKNOWN') output.unknownPaths.add(predicate.path);
  return output;
}

function compareFact(predicate: Extract<Predicate, { readonly path: string }>, context: PredicateContext, compare: (value: string | number | boolean | null) => Truth): MutableResult {
  const base = factValue(predicate, context);
  if (base.truth === 'TRUE') {
    base.truth = compare(resolveFact(context.snapshot, predicate.path)?.value ?? null);
  }
  if (base.truth === 'UNKNOWN') base.unknownPaths.add(predicate.path);
  return base;
}

function evaluateNode(predicate: Predicate, context: PredicateContext): MutableResult {
  if (predicate.op === 'all' || predicate.op === 'any' || predicate.op === 'not') {
    if (predicate.op === 'not') {
      const child = evaluateNode(predicate.operand, context);
      return merge(tvNot(child.truth), [child]);
    }
    const children = predicate.operands.map((operand) => evaluateNode(operand, context));
    return merge(predicate.op === 'all' ? tvAnd(children.map((child) => child.truth)) : tvOr(children.map((child) => child.truth)), children);
  }
  if (predicate.op === 'exists') {
    const fact = resolveFact(context.snapshot, predicate.path);
    const output = result(fact ? 'TRUE' : 'FALSE');
    if (fact) output.factIds.add(fact.id);
    return output;
  }
  if (predicate.op === 'known') return factValue(predicate, context);
  if (predicate.op === 'eq') return compareFact(predicate, context, (value) => tvEquals(value, predicate.value));
  if (predicate.op === 'neq') return compareFact(predicate, context, (value) => tvNot(tvEquals(value, predicate.value)));
  if (predicate.op === 'gt' || predicate.op === 'gte' || predicate.op === 'lt' || predicate.op === 'lte') {
    return compareFact(predicate, context, (value) => tvCompare(typeof value === 'number' ? value : null, predicate.value, predicate.op));
  }
  if (predicate.op === 'in') {
    return compareFact(predicate, context, (value) => {
      if (value === null) return 'UNKNOWN';
      return predicate.values.some((candidate) => Object.is(candidate, value)) ? 'TRUE' : 'FALSE';
    });
  }
  if (predicate.op === 'elapsedGte') {
    return compareFact(predicate, context, (value) => {
      if (typeof value !== 'string') return 'UNKNOWN';
      try {
        const elapsed = Temporal.Instant.from(value).until(Temporal.Instant.from(context.clock.now())).total({ unit: 'hours' });
        return elapsed >= predicate.hours ? 'TRUE' : 'FALSE';
      } catch {
        return 'UNKNOWN';
      }
    });
  }
  if (predicate.op === 'actionState') {
    return result(context.snapshot.actionInstances.some((instance) => instance.actionDefinitionId === predicate.actionDefinitionId && instance.state === predicate.state && (predicate.scopeId === null || instance.scopeId === predicate.scopeId)) ? 'TRUE' : 'FALSE');
  }
  if (predicate.op === 'phaseState') {
    return result(context.snapshot.incident.phases.some((phase) => phase.phase === predicate.phase && phase.state === predicate.state) ? 'TRUE' : 'FALSE');
  }
  return result(context.enabledProfiles.has(predicate.profileId) ? 'TRUE' : 'FALSE');
}

export function evaluatePredicate(predicate: Predicate, context: PredicateContext): PredicateResult {
  const evaluated = evaluateNode(predicate, context);
  return { truth: evaluated.truth, factIds: [...evaluated.factIds].sort(), unknownPaths: [...evaluated.unknownPaths].sort() };
}
