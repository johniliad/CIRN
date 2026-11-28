import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { pullEvents, pushEvents } from '@/sync/client';
import { makeJournalEvent } from '../domain/fixtures';

function jsonResponse(body: unknown, status = 202): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('collaboration sync conflicts', () => {
  it('surfaces revision conflicts without losing local events', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('conflict', { status: 409 })));
    const result = await pushEvents('case', [makeJournalEvent(1)], 1);
    expect(result.accepted).toEqual([]);
    expect(result.conflicts[0]?.reason).toContain('human review');
    vi.unstubAllGlobals();
  });

  it('uses unique idempotency keys and increments expected revisions for accepted batches', async () => {
    const bodies: Array<{ expectedRevision: number; idempotencyKey: string }> = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)) as { expectedRevision: number; idempotencyKey: string });
      return jsonResponse({ duplicate: false });
    }));
    const result = await pushEvents('case', [makeJournalEvent(1), makeJournalEvent(2)], 1);
    expect(result.accepted).toHaveLength(2);
    expect(bodies.map((body) => body.expectedRevision)).toEqual([1, 2]);
    expect(new Set(bodies.map((body) => body.idempotencyKey)).size).toBe(2);
    vi.unstubAllGlobals();
  });

  it('keeps local events intact when offline or the tenant denies access', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    await expect(pushEvents('case', [makeJournalEvent(1)], 1)).rejects.toThrow('local incident remains intact');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('denied', { status: 403 })));
    await expect(pushEvents('case', [makeJournalEvent(1)], 1)).rejects.toThrow('local incident remains intact');
    vi.unstubAllGlobals();
  });

  it('pulls remote changes using the supplied cursor', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      expect(url).toContain('cursor=7');
      return jsonResponse({ events: [makeJournalEvent(8)], nextCursor: '8' }, 200);
    }));
    const result = await pullEvents('case', '7');
    expect(result.nextCursor).toBe('8');
    expect(result.accepted).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it('server repository contains tenant denial, duplicate idempotency and legal-time conflict handling', () => {
    const repository = readFileSync(new URL('../../server-optional/src/CaseEventRepository.php', import.meta.url), 'utf8');
    const authorizer = readFileSync(new URL('../../server-optional/src/Auth/CaseAuthorizer.php', import.meta.url), 'utf8');
    expect(repository).toContain('idempotency_key');
    expect(repository).toContain('Simultaneous legal-time anchor change requires human review');
    expect(repository).toContain('Claimed event time is after server receipt time');
    expect(authorizer).toContain('u.tenant_id = c.tenant_id');
  });
});
