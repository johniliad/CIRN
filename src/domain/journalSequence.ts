import type { CaseJournalEvent } from '@/domain/types';

export function validateJournalSequence(events: readonly CaseJournalEvent[]): string[] {
  const errors: string[] = [];
  let previous: CaseJournalEvent | null = null;
  const seenIds = new Set<string>();
  for (const event of events) {
    if (!event.hash.trim()) errors.push(`Journal event ${event.id} has no hash.`);
    if (seenIds.has(event.id)) errors.push(`Journal event ${event.id} is duplicated.`);
    seenIds.add(event.id);
    if (previous) {
      if (event.caseId !== previous.caseId) errors.push(`Journal event ${event.id} changes case id.`);
      if (event.sequence !== previous.sequence + 1) errors.push(`Journal event ${event.id} has non-contiguous sequence.`);
      if (event.previousEventId !== previous.id) errors.push(`Journal event ${event.id} does not reference the previous event id.`);
      if (event.previousHash !== previous.hash) errors.push(`Journal event ${event.id} does not reference the previous hash.`);
    } else if (event.sequence !== 0) {
      errors.push('First journal event must have sequence zero.');
    } else if (event.previousEventId !== null || event.previousHash !== '') {
      errors.push('First journal event must not reference a previous event.');
    }
    if (event.eventType === 'IMPORTED_EVENT' && event.provenance.attribution !== 'IMPORTED') {
      errors.push(`Imported journal event ${event.id} lacks imported provenance.`);
    }
    previous = event;
  }
  return errors;
}
