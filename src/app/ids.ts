const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-([47])[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type CirnIdVersion = 'UUID_V4_RANDOM' | 'UUID_V7_TIME_ORDERED';

export function newId(): string {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('A secure random UUID generator is unavailable in this browser.');
  }
  return globalThis.crypto.randomUUID();
}

export function assertId(id: string): string {
  const normalized = id.trim();
  if (!UUID_PATTERN.test(normalized)) {
    throw new Error('Invalid CIRN identifier.');
  }
  return normalized;
}

export function idVersion(id: string): CirnIdVersion {
  const validId = assertId(id);
  return validId.charAt(14) === '7' ? 'UUID_V7_TIME_ORDERED' : 'UUID_V4_RANDOM';
}

export function isId(value: string): boolean {
  return UUID_PATTERN.test(value.trim());
}

export function assertSameId(left: string, right: string): void {
  if (assertId(left).toLowerCase() !== assertId(right).toLowerCase()) {
    throw new Error('CIRN identifier mismatch.');
  }
}
