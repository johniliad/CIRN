import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseAction } from '@/domain/schemas';
import { loadBundledPack, bundledPackManifest } from '@/packs/index';
import { loadLegalPacks } from '@/legal/packs';
import { bundledPackPayloadDigest, loadJsonFile, verifyPackManifestSignature, type PackManifestSignature, type TrustedPublisherStore } from './packSigning';

const root = 'src/packs';
const failures: string[] = [];
const forbiddenKeys = new Set(['eval', 'script', 'javascript', 'function', 'exec']);

function inspect(value: unknown, pointer: string): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => inspect(item, `${pointer}/${index}`));
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (forbiddenKeys.has(key.toLowerCase())) failures.push(`Forbidden executable-looking key at ${pointer}/${key}`);
    inspect(child, `${pointer}/${key}`);
  }
}

function jsonFiles(directory: string): string[] {
  return readdirSync(directory).filter((name) => name.endsWith('.json')).sort().map((name) => join(directory, name));
}

function verifyDigest(): void {
  const digest = bundledPackPayloadDigest(root);
  if (digest !== bundledPackManifest.digest) failures.push(`Manifest digest mismatch: expected ${bundledPackManifest.digest}, calculated ${digest}`);
  const signature = loadJsonFile<PackManifestSignature>(join(root, 'manifest.signature.json'));
  const trustStore = loadJsonFile<TrustedPublisherStore>(join(root, 'trusted-publishers.json'));
  for (const failure of verifyPackManifestSignature({ manifest: bundledPackManifest, signature, trustStore, calculatedDigest: digest })) {
    failures.push(`Pack signature invalid: ${failure}`);
  }
}

function verifyCoverage(ids: ReadonlySet<string>): void {
  const groups: Record<string, [string, number]> = {
    preparation: ['P', 12], detection: ['D', 15], containment: ['C', 10], eradication: ['E', 7], recovery: ['V', 10],
    remediation: ['M', 6], closure: ['L', 7], review: ['J', 6], evidence: ['H', 6], crosscut: ['X', 8],
  };
  for (const [name, [prefix, count]] of Object.entries(groups)) {
    for (let index = 1; index <= count; index += 1) {
      const id = `${prefix}${index.toString().padStart(2, '0')}`;
      if (!ids.has(id)) failures.push(`Missing ${name} action ${id}`);
    }
  }
  const scenarios: Record<string, number> = { RAN: 12, PHI: 9, PDB: 9, DOS: 8, END: 8, CLD: 8, SUP: 8, INS: 8 };
  for (const [code, count] of Object.entries(scenarios)) {
    for (let index = 1; index <= count; index += 1) {
      const id = `SC-${code}-${index.toString().padStart(2, '0')}`;
      if (!ids.has(id)) failures.push(`Missing scenario action ${id}`);
    }
  }
}

function verifyDependencyCycles(ids: ReadonlySet<string>, dependencies: ReadonlyMap<string, readonly string[]>): void {
  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(id: string, path: readonly string[]): void {
    if (visited.has(id)) return;
    if (visiting.has(id)) {
      failures.push(`Dependency cycle: ${[...path, id].join(' -> ')}`);
      return;
    }
    visiting.add(id);
    for (const dependency of dependencies.get(id) ?? []) {
      if (!ids.has(dependency)) failures.push(`Action ${id} depends on missing ${dependency}`);
      else visit(dependency, [...path, id]);
    }
    visiting.delete(id);
    visited.add(id);
  }
  for (const id of ids) visit(id, []);
}

let baselineRuleCount = 0;

try {
  const pack = loadBundledPack();
  const ids = new Set(pack.actions.map((action) => action.id));
  if (ids.size !== pack.actions.length) failures.push('Duplicate action identifiers present.');
  if (pack.actions.length !== 157) failures.push(`Expected 157 data-defined actions, found ${pack.actions.length}.`);
  for (const action of pack.actions) {
    parseAction(action);
    if (!action.sourceMappings.length) failures.push(`Action ${action.id} lacks source mapping.`);
    if (!action.completionChecks.length) failures.push(`Action ${action.id} lacks completion output.`);
  }
  verifyCoverage(ids);
  const dependencies = new Map(pack.actions.map((action) => [action.id, action.dependencies.map((dependency) => typeof dependency === 'string' ? dependency : dependency.actionDefinitionId)] as const));
  verifyDependencyCycles(ids, dependencies);
  const ruleIds = new Set(pack.rules.map((rule) => rule.id));
  for (const id of ['R-SAFE-01','R-LEAD-01','R-EVID-01','R-EVID-02','R-PRIV-01','R-REG-01','R-BC-01','R-ID-01','R-SCOPE-01','R-CONT-01','R-CONT-02','R-CONT-03','R-CONT-04','R-REC-01','R-REC-02','R-CLOSE-01','R-PIR-01','R-HOLD-01','R-OFF-01','R-CLOCK-01','R-UPDATE-01']) {
    if (!ruleIds.has(id)) failures.push(`Missing baseline rule ${id}`);
  }
  baselineRuleCount = pack.rules.filter((rule) => /^R-/u.test(rule.id)).length;
  if (baselineRuleCount !== 22) failures.push(`Expected 22 curated baseline rules, found ${baselineRuleCount}.`);
  const legalPacks = loadLegalPacks();
  if (legalPacks.length !== 6) failures.push(`Expected 6 legal packs, found ${legalPacks.length}.`);
  const obligationIds = new Set<string>();
  for (const legalPack of legalPacks) {
    if (legalPack.verificationStatus !== 'ARTICLE_VERIFIED' && legalPack.unresolvedMappings.length === 0) failures.push(`Legal pack ${legalPack.profileKey} hides unresolved mappings.`);
    for (const obligation of legalPack.obligations) {
      if (obligationIds.has(obligation.id)) failures.push(`Duplicate legal obligation ${obligation.id}.`);
      obligationIds.add(obligation.id);
      if (obligation.organizationConfigured && obligation.kind !== 'ORGANIZATION_CONFIGURED') failures.push(`Custom obligation ${obligation.id} is mislabeled.`);
    }
  }
  verifyDigest();
  for (const file of [...jsonFiles(join(root, 'actions')), ...jsonFiles(join(root, 'scenarios')), ...jsonFiles(join(root, 'legal')), join(root, 'sources.json'), join(root, 'manifest.json'), join(root, 'manifest.signature.json'), join(root, 'trusted-publishers.json')]) {
    inspect(JSON.parse(readFileSync(file, 'utf8')), file);
  }
} catch (error) {
  failures.push(error instanceof Error ? error.message : String(error));
}

if (failures.length) {
  console.error('Pack verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`Pack verification passed (157 actions, ${baselineRuleCount} baseline rules, 8 scenario playbooks, 6 legal packs, digest and publisher signature verified).`);
