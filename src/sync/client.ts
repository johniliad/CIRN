import type { CaseJournalEvent } from '@/domain/types';

export interface SyncConflict {
  readonly eventId: string;
  readonly reason: string;
  readonly serverRevision?: number;
}

export interface SyncResult {
  readonly accepted: string[];
  readonly conflicts: SyncConflict[];
  readonly nextCursor: string | null;
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3_000);
  try {
    return await fetch(path, { ...init, signal: controller.signal, credentials: 'include' });
  } catch (error) {
    throw new Error('Collaboration service unavailable; local incident remains intact.', { cause: error });
  } finally {
    clearTimeout(timer);
  }
}

export function markCasePromotedForSync(caseId: string): void {
  if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(`cirn.promoted.${caseId}`, 'explicit');
}

function assertExplicitlyPromoted(caseId: string): void {
  if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(`cirn.promoted.${caseId}`) !== 'explicit') {
    throw new Error('Case must be explicitly promoted before collaboration sync.');
  }
}

export async function pushEvents(caseId: string, events: readonly CaseJournalEvent[], expectedRevision: number): Promise<SyncResult> {
  assertExplicitlyPromoted(caseId);
  const accepted: string[] = [];
  const conflicts: SyncConflict[] = [];
  let revision = expectedRevision;
  for (const event of events) {
    const response = await request(`/api/v1/cases/${encodeURIComponent(caseId)}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ event, expectedRevision: revision, idempotencyKey: event.id })
    });
    if (response.ok) { accepted.push(event.id); revision += 1; }
    else if (response.status === 409) conflicts.push({ eventId: event.id, reason: 'Revision or legal-time conflict requires human review.' });
    else throw new Error('Collaboration service unavailable; local incident remains intact.');
  }
  return { accepted, conflicts, nextCursor: null };
}

export async function pullEvents(caseId: string, cursor: string | null): Promise<SyncResult> {
  const suffix = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  const response = await request(`/api/v1/cases/${encodeURIComponent(caseId)}/changes${suffix}`, { method: 'GET' });
  if (!response.ok) throw new Error('Collaboration service unavailable; local incident remains intact.');
  const body = await response.json() as { events?: CaseJournalEvent[]; nextCursor?: string | null };
  return { accepted: (body.events ?? []).map((event) => event.id), conflicts: [], nextCursor: body.nextCursor ?? cursor };
}
