import type { ActionDefinition } from '@/domain/actionTypes';

export interface PackManifest {
  readonly id: string;
  readonly version: string;
  readonly schemaVersion: number;
  readonly effectiveAt: string;
  readonly digest: string;
  readonly sourceIds: readonly string[];
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer as ArrayBuffer);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function verifyPackDigest(bytes: Uint8Array, expectedHex: string): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/u.test(expectedHex)) return false;
  return await sha256Hex(bytes) === expectedHex;
}

export function assertPackReady(manifest: PackManifest, actions: readonly ActionDefinition[]): void {
  if (!manifest.id.trim() || !manifest.version.trim()) throw new Error('Pack manifest requires id and version.');
  if (!Number.isInteger(manifest.schemaVersion) || manifest.schemaVersion < 1) throw new Error('Pack manifest schema version is invalid.');
  if (Number.isNaN(Date.parse(manifest.effectiveAt))) throw new Error('Pack manifest effective date is invalid.');
  if (!/^[0-9a-f]{64}$/u.test(manifest.digest)) throw new Error('Pack manifest digest must be lowercase SHA-256 hex.');
  if (manifest.sourceIds.length === 0) throw new Error('Pack manifest must declare source register entries.');
  const ids = new Set<string>();
  for (const action of actions) {
    if (ids.has(action.id)) throw new Error(`Duplicate action definition ${action.id}.`);
    ids.add(action.id);
    if (action.sourceMappings.length === 0) throw new Error(`Action ${action.id} lacks provenance/source mapping.`);
    if (!action.completionChecks.length) throw new Error(`Action ${action.id} lacks completion output.`);
  }
  for (const action of actions) {
    for (const dependency of action.dependencies) {
      const id = typeof dependency === 'string' ? dependency : dependency.actionDefinitionId;
      if (!ids.has(id)) throw new Error(`Action ${action.id} depends on missing action ${id}.`);
    }
  }
}
