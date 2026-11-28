import type { CaseJournalEvent, CaseSnapshot } from '@/domain/types';
import { applyCaseEvent } from '@/domain/journal';
import { buildInitialCase, type NewCaseInput } from '@/storage/cases';

export function createEphemeralStore(): {
  create(input: NewCaseInput): CaseSnapshot;
  append(id: string, event: CaseJournalEvent): CaseSnapshot;
  get(id: string): CaseSnapshot | undefined;
  clear(): void;
} {
  const cases = new Map<string, CaseSnapshot>();
  return {
    create(input) {
      const snapshot = buildInitialCase(input);
      cases.set(snapshot.incident.id, snapshot);
      return snapshot;
    },
    append(id, event) {
      const current = cases.get(id);
      if (!current) throw new Error('MEMORY-ONLY case not found.');
      const next = applyCaseEvent(current, event);
      cases.set(id, next);
      return next;
    },
    get(id) {
      return cases.get(id);
    },
    clear() {
      cases.clear();
    }
  };
}
