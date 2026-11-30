import type { CaseSnapshot, Fact, FactValue } from '@/domain/types';
import type { FactState, ConfidenceLevel } from '@/domain/enums';
import { entityBase } from '@/ui/journal';

export function makeFact(snapshot: CaseSnapshot, input: {
  readonly key: string;
  readonly value: FactValue;
  readonly status?: FactState;
  readonly confidence?: ConfidenceLevel;
  readonly observation: string;
  readonly scopeId?: string | null;
  readonly evidenceIds?: readonly string[];
  readonly recheckAt?: string | null;
  readonly now?: string;
}): Fact {
  const now = input.now ?? new Date().toISOString();
  const base = entityBase(snapshot, now);
  return {
    id: base.id,
    schemaVersion: 1,
    createdAt: now,
    updatedAt: now,
    caseMode: snapshot.incident.caseMode,
    provenance: base.provenance,
    caseId: snapshot.incident.id,
    key: input.key,
    value: input.value,
    unit: null,
    status: input.status ?? (input.value === null ? 'UNKNOWN' : 'CONFIRMED'),
    scopeId: input.scopeId ?? null,
    observation: input.observation,
    source: 'CIRN operator',
    evidenceIds: input.evidenceIds ?? [],
    confidence: input.confidence ?? (input.value === null ? 'UNKNOWN' : 'MEDIUM'),
    observedAt: now,
    recordedAt: now,
    authorActorId: base.actor.id,
    expiresAt: null,
    recheckAt: input.recheckAt ?? null,
    revision: 1,
    supersededByFactId: null
  };
}
