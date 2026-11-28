import type { z } from 'zod';
import type { CaseJournalEvent } from '@/domain/types';

export function entityPayload<T>(schema: z.ZodType<T>, event: CaseJournalEvent, key: string): T {
  const candidate = event.payload[key] ?? event.payload;
  return schema.parse(candidate);
}

export function upsertById<T extends { readonly id: string }>(items: readonly T[], item: T): T[] {
  const index = items.findIndex((candidate) => candidate.id === item.id);
  if (index < 0) return [...items, item];
  return items.map((candidate, candidateIndex) => (candidateIndex === index ? item : candidate));
}
