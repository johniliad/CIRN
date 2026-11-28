import type { CaseJournalEvent } from '@/domain/types';
import { hex, utf8 } from '@/crypto/bytes';

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).filter((key) => record[key] !== undefined).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(',')}}`;
}

export async function sha256(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer as ArrayBuffer);
  return hex(new Uint8Array(digest));
}

export async function hashJournalEvent(previousHash: string, event: CaseJournalEvent): Promise<string> {
  const unsigned: Record<string, unknown> = { ...event };
  delete unsigned.hash;
  return sha256(utf8(canonicalJson({ previousHash, event: unsigned })));
}
