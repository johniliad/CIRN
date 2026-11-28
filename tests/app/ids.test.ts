import { describe, expect, it } from 'vitest';
import { assertId, assertSameId, idVersion, newId } from '@/app/ids';

describe('ids', () => {
  it('creates valid random UUIDs', () => {
    const id = newId();
    expect(assertId(id)).toBe(id);
    expect(idVersion(id)).toBe('UUID_V4_RANDOM');
    expect(newId()).not.toBe(id);
  });

  it('accepts UUIDv7 identifiers for journal/object compatibility', () => {
    const id = '018f3c2f-8a5c-7a91-9f3d-3f3d1a4d3210';
    expect(assertId(id)).toBe(id);
    expect(idVersion(id)).toBe('UUID_V7_TIME_ORDERED');
  });

  it('rejects predictable or malformed identifiers', () => {
    expect(() => assertId('incident-1')).toThrow('Invalid CIRN identifier');
    expect(() => assertId('018f3c2f-8a5c-1a91-9f3d-3f3d1a4d3210')).toThrow('Invalid CIRN identifier');
  });

  it('compacts identifier comparison without accepting mismatches', () => {
    const id = newId();
    expect(() => assertSameId(id, id.toUpperCase())).not.toThrow();
    expect(() => assertSameId(id, newId())).toThrow('mismatch');
  });
});
