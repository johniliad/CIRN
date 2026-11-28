import type { CaseSnapshot, Fact } from '@/domain/types';
import type { Truth } from '@/rules/threeValue';

const FACT_PATH_PATTERN = /^facts\.[A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z][A-Za-z0-9_-]*)*$/u;

export function assertAllowedFactPath(path: string): string {
  if (!FACT_PATH_PATTERN.test(path)) throw new Error(`Unauthorized fact path: ${path}`);
  return path;
}

export function factKeyFromPath(path: string): string {
  return assertAllowedFactPath(path).slice('facts.'.length);
}

export function resolveFact(snapshot: CaseSnapshot, path: string): Fact | undefined {
  const key = factKeyFromPath(path);
  const candidates = snapshot.facts.filter((fact) => fact.key === key && fact.status !== 'SUPERSEDED');
  return candidates.toSorted((left, right) => right.revision - left.revision || left.recordedAt.localeCompare(right.recordedAt))[0];
}

export function factTruth(fact: Fact | undefined): Truth {
  if (!fact || fact.value === null || fact.value === undefined) return 'UNKNOWN';
  if (fact.status === 'ASSERTED' || fact.status === 'CONFIRMED') return 'TRUE';
  return 'UNKNOWN';
}
