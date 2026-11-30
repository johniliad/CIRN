import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist', import.meta.url));
const failures: string[] = [];

function walk(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

if (!existsSync(dist)) failures.push('dist output is missing');
const files = existsSync(dist) ? walk(dist) : [];
const textFiles = files.filter((file) => /\.(?:html|js|css|json|svg|webmanifest)$/u.test(file));
const combined = textFiles.map((file) => readFileSync(file, 'utf8')).join('\n');

for (const forbidden of ['Synthetic incident', 'Test Responder', 'correct horse battery staple', 'Google Analytics', 'googletagmanager', 'plausible.io', 'posthog', 'Export passphrase', 'Download encrypted package', 'application/vnd.cirn.package', 'CIRN_SUITE_HANDOFF', 'exportCase', 'importCase', 'inspectImport']) {
  if (combined.includes(forbidden)) failures.push(`Generated static output contains forbidden plaintext or analytics marker: ${forbidden}`);
}

const index = existsSync(join(dist, 'index.html')) ? readFileSync(join(dist, 'index.html'), 'utf8') : '';
const externalUrl = (tag: string, attribute: string): boolean => new RegExp(`${attribute}=["']https?://`, 'u').test(tag);
const linkTags = index.match(/<link\b[^>]*>/giu) ?? [];
const runtimeLink = linkTags.some((tag) => externalUrl(tag, 'href') && /rel=["'](?:stylesheet|preload|modulepreload|prefetch|manifest)["']/u.test(tag));
const runtimeEmbed = /<(?:script|img|iframe|form)\b[^>]*(?:src|action)=["']https?:\/\//u.test(index);
if (runtimeLink || runtimeEmbed) failures.push('index.html references an external runtime resource');

const manifestPath = join(dist, 'offline-manifest.json');
if (!existsSync(manifestPath)) {
  failures.push('offline-manifest.json is missing');
} else {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { assets: Array<{ url: string; sha256: string }> };
  if (!manifest.assets.length) failures.push('offline manifest contains no assets');
  if (manifest.assets.some((asset) => asset.url === './index.html')) failures.push('offline manifest must not byte-verify index.html because hosting providers may transform HTML; the service worker manages the application shell');
  for (const asset of manifest.assets) {
    const name = asset.url.replace(/^\.\//u, '');
    const path = join(dist, name);
    if (!existsSync(path)) {
      failures.push(`offline manifest asset missing: ${asset.url}`);
      continue;
    }
    const digest = createHash('sha256').update(readFileSync(path)).digest('hex');
    if (digest !== asset.sha256) failures.push(`offline manifest digest mismatch: ${asset.url}`);
  }
}

const runtimeArtifacts = textFiles.map((file) => relative(dist, file).replaceAll('\\', '/'));
if (!runtimeArtifacts.some((name) => name === 'sw.js')) failures.push('service worker output is missing');
if (!runtimeArtifacts.some((name) => name.endsWith('.js') && name.startsWith('assets/'))) failures.push('hashed application JavaScript is missing');

if (failures.length) {
  console.error(`Release verification failed:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log(`Release verification passed (${files.length} static files inspected).`);
