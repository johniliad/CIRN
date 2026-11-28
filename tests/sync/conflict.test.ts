import { describe, expect, it, vi } from 'vitest';
import { pushEvents } from '@/sync/client';
import { makeJournalEvent } from '../domain/fixtures';

describe('collaboration sync conflicts', () => {
  it('surfaces revision conflicts without losing local events', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('conflict', { status: 409 })));
    const result = await pushEvents('case', [makeJournalEvent(1)], 1);
    expect(result.accepted).toEqual([]);
    expect(result.conflicts[0]?.reason).toContain('human review');
    vi.unstubAllGlobals();
  });
});
