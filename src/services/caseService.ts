import type { CaseJournalEvent, CaseSnapshot } from '@/domain/types';
import type { Clock } from '@/time/clock';
import { evaluate as evaluateCase, type EvaluationResult, type MethodologyPack } from '@/rules/engine';
import { appendLocalEvent, createLocalCase, loadLocalCase, type NewCaseInput } from '@/storage/cases';

export interface CaseService {
  create(input: NewCaseInput): Promise<CaseSnapshot>;
  load(id: string): Promise<CaseSnapshot>;
  append(id: string, event: CaseJournalEvent, revision: number): Promise<CaseSnapshot>;
  evaluate(id: string, clock: Clock): Promise<EvaluationResult>;
}

export function makeCaseService(pack: MethodologyPack): CaseService {
  return {
    create(input) {
      return createLocalCase({ ...input, packId: pack.id, packVersion: pack.version });
    },
    load(id) {
      return loadLocalCase(id);
    },
    append(id, event, revision) {
      return appendLocalEvent(id, event, revision);
    },
    async evaluate(id, clock) {
      const snapshot = await loadLocalCase(id);
      return evaluateCase(snapshot, pack, undefined, clock);
    }
  };
}
