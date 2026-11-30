import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import manifest from '../src/packs/manifest.json' with { type: 'json' };

const dist = fileURLToPath(new URL('../dist', import.meta.url));
const include = new Set(['manifest.webmanifest', 'registerSW.js', 'sw.js']);

function walk(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return walk(path);
    const name = relative(dist, path).replaceAll('\\', '/');
    return include.has(name) || name === 'og-image.jpg' || name.startsWith('assets/') || name.startsWith('icons/') ? [name] : [];
  });
}

const assets = walk(dist).sort().map((name) => ({
  url: `./${name}`,
  sha256: createHash('sha256').update(readFileSync(join(dist, name))).digest('hex')
}));

const output = {
  appVersion: '0.1.0',
  schemaVersion: 1,
  assets,
  packs: [manifest]
};
writeFileSync(join(dist, 'offline-manifest.json'), `${JSON.stringify(output, null, 2)}\n`);
console.log(`Generated offline manifest with ${assets.length} verified assets.`);
