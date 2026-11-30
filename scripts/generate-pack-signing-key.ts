import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function optionValue(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index < 0) return undefined;
  return args[index + 1] && !args[index + 1]?.startsWith('--') ? args[index + 1] : '';
}

const args = process.argv.slice(2);
const outputDirectory = optionValue(args, '--output-dir');
const publisherId = optionValue(args, '--publisher-id') || 'cirn-methodology-owner';
const keyId = optionValue(args, '--key-id');
if (!outputDirectory) throw new Error('Pass --output-dir outside the repository.');
if (!keyId) throw new Error('Pass --key-id, for example cirn-pack-ed25519-YYYY-MM.');
if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/u.test(keyId)) throw new Error('keyId may contain only letters, numbers, dot, underscore and hyphen.');

const pair = generateKeyPairSync('ed25519');
const privateKeyPem = pair.privateKey.export({ format: 'pem', type: 'pkcs8' }).toString();
const publicKeyPem = pair.publicKey.export({ format: 'pem', type: 'spki' }).toString();
mkdirSync(outputDirectory, { recursive: true });
writeFileSync(join(outputDirectory, `${keyId}-private.pem`), privateKeyPem, { mode: 0o600 });
writeFileSync(join(outputDirectory, `${keyId}-public.pem`), publicKeyPem, { mode: 0o644 });
writeFileSync(join(outputDirectory, `${keyId}-trusted-entry.json`), `${JSON.stringify({
  publisherId,
  keyId,
  algorithm: 'Ed25519',
  publicKeyPem,
  status: 'active',
  validFrom: new Date().toISOString(),
  validUntil: null
}, null, 2)}\n`);
console.log(`Generated Ed25519 pack-signing key outside the repository at ${outputDirectory}. Merge only the trusted-entry public metadata into src/packs/trusted-publishers.json; never commit the private key.`);
