import { readFileSync, writeFileSync } from 'node:fs';
import { bundledPackPayloadDigest, loadJsonFile, signPackManifest, type PackManifestLike, type TrustedPublisherStore } from './packSigning';

function optionValue(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index < 0) return undefined;
  return args[index + 1] && !args[index + 1]?.startsWith('--') ? args[index + 1] : '';
}

const args = process.argv.slice(2);
const keyFile = optionValue(args, '--key-file') || process.env.CIRN_PACK_SIGNING_KEY_FILE;
if (!keyFile) throw new Error('Set CIRN_PACK_SIGNING_KEY_FILE or pass --key-file. The private key must remain outside the repository.');

const manifest = loadJsonFile<PackManifestLike>('src/packs/manifest.json');
const calculatedDigest = bundledPackPayloadDigest('src/packs');
if (calculatedDigest !== manifest.digest) {
  throw new Error(`Refusing to sign a stale manifest. Regenerate or reconcile src/packs/manifest.json first: manifest ${manifest.digest}, calculated ${calculatedDigest}.`);
}
const trustStore = loadJsonFile<TrustedPublisherStore>('src/packs/trusted-publishers.json');
const activeKey = trustStore.keys.find((key) => key.status === 'active');
const publisherId = optionValue(args, '--publisher-id') || activeKey?.publisherId;
const keyId = optionValue(args, '--key-id') || activeKey?.keyId;
if (!publisherId || !keyId) throw new Error('No active publisher key is available.');

const signature = signPackManifest({
  manifest,
  privateKeyPem: readFileSync(keyFile, 'utf8'),
  trustStore,
  publisherId,
  keyId
});
writeFileSync('src/packs/manifest.signature.json', `${JSON.stringify(signature, null, 2)}\n`);
console.log(`Signed ${manifest.id} ${manifest.version} with ${publisherId}/${keyId}; wrote src/packs/manifest.signature.json.`);
