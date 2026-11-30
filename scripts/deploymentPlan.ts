import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export type DeploymentFileCategory = 'hashed-assets' | 'static-assets' | 'workbox-runtime' | 'offline-manifest' | 'service-worker' | 'html-entrypoint';

export interface DeploymentFile {
  readonly path: string;
  readonly absolutePath: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly category: DeploymentFileCategory;
  readonly uploadOrder: number;
}

export function walkFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? walkFiles(path) : [path];
  });
}

function deploymentCategory(path: string): { category: DeploymentFileCategory; uploadOrder: number } {
  if (path === 'index.html') return { category: 'html-entrypoint', uploadOrder: 90 };
  if (path === 'sw.js') return { category: 'service-worker', uploadOrder: 80 };
  if (path === 'offline-manifest.json') return { category: 'offline-manifest', uploadOrder: 70 };
  if (path.startsWith('assets/')) return { category: 'hashed-assets', uploadOrder: 10 };
  if (/^workbox-[^/]+\.js$/u.test(path)) return { category: 'workbox-runtime', uploadOrder: 30 };
  return { category: 'static-assets', uploadOrder: 20 };
}

export function listDeploymentFiles(distDirectory: string): readonly DeploymentFile[] {
  if (!existsSync(distDirectory)) throw new Error(`Build output directory does not exist: ${distDirectory}`);
  return walkFiles(distDirectory)
    .map((absolutePath) => {
      const path = relative(distDirectory, absolutePath).replaceAll('\\', '/');
      const bytes = readFileSync(absolutePath);
      return {
        path,
        absolutePath,
        sha256: createHash('sha256').update(bytes).digest('hex'),
        bytes: bytes.length,
        ...deploymentCategory(path)
      };
    })
    .sort((left, right) => left.uploadOrder - right.uploadOrder || left.path.localeCompare(right.path));
}

export function normalizedBaseUrl(input: string): URL {
  const url = new URL(input);
  if (url.protocol !== 'https:') throw new Error('Deployment verification requires an HTTPS base URL.');
  if (url.hash) throw new Error('The base URL must not contain a hash fragment.');
  if (!url.pathname.endsWith('/')) url.pathname = `${url.pathname}/`;
  url.search = '';
  return url;
}

export function deploymentUrl(baseUrl: URL, path: string, cacheBust?: string): string {
  const encodedPath = path.split('/').map((segment) => encodeURIComponent(segment)).join('/');
  const url = new URL(encodedPath, baseUrl);
  if (cacheBust) url.searchParams.set('deployment-probe', cacheBust);
  return url.toString();
}

export function stripQueryAndHash(input: string): string {
  return input.split(/[?#]/u, 1)[0] ?? input;
}

export function extractIndexAssetReferences(indexHtml: string): readonly string[] {
  const references = new Set<string>();
  for (const match of indexHtml.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    const raw = match[1];
    if (!raw) continue;
    const clean = stripQueryAndHash(raw).replace(/^\.\//u, '').replace(/^\//u, '');
    if (clean.startsWith('assets/')) references.add(clean);
  }
  return [...references].sort();
}

export function extractServiceWorkerPrecacheReferences(serviceWorker: string): readonly string[] {
  const references = new Set<string>();
  for (const match of serviceWorker.matchAll(/\{url:"([^"]+)",revision:/gu)) {
    const raw = match[1];
    if (!raw) continue;
    references.add(stripQueryAndHash(raw).replace(/^\.\//u, '').replace(/^\//u, ''));
  }
  return [...references].sort();
}

export function validateLocalDeploymentGraph(files: readonly DeploymentFile[], indexHtml: string, serviceWorker: string): readonly string[] {
  const failures: string[] = [];
  const paths = new Set(files.map((file) => file.path));
  if (!paths.has('index.html')) failures.push('index.html is missing from the local deployment output.');
  if (!paths.has('sw.js')) failures.push('sw.js is missing from the local deployment output.');
  if (!paths.has('offline-manifest.json')) failures.push('offline-manifest.json is missing from the local deployment output.');
  for (const reference of extractIndexAssetReferences(indexHtml)) {
    if (!paths.has(reference)) failures.push(`index.html references missing local asset ${reference}.`);
  }
  for (const reference of extractServiceWorkerPrecacheReferences(serviceWorker)) {
    if (!paths.has(reference)) failures.push(`sw.js precache references missing local asset ${reference}.`);
  }
  const indexOrder = files.find((file) => file.path === 'index.html')?.uploadOrder ?? 0;
  if (files.some((file) => file.path !== 'index.html' && file.uploadOrder >= indexOrder)) {
    failures.push('Deployment upload order is invalid: index.html must be the final application file uploaded.');
  }
  return failures;
}

export function uploadPlanText(files: readonly DeploymentFile[]): string {
  const lines = [
    '# CIRN upload order',
    '',
    'Upload files in this order. index.html must be last so browsers and CDN edges cannot observe a new entrypoint before its dependencies exist.',
    ''
  ];
  let currentOrder = -1;
  for (const file of files) {
    if (file.uploadOrder !== currentOrder) {
      currentOrder = file.uploadOrder;
      lines.push('', `## ${file.category}`);
    }
    lines.push(`- ${file.path} (${file.bytes} bytes, sha256 ${file.sha256})`);
  }
  lines.push('', 'After upload completion, purge CDN control-file and negative-cache entries, then run deployment verification.');
  return `${lines.join('\n')}\n`;
}

export function purgeChecklistText(baseUrl: URL, files: readonly DeploymentFile[]): string {
  const urls = new Set<string>([baseUrl.toString()]);
  const controlFiles = files.filter((file) => ['html-entrypoint', 'service-worker', 'offline-manifest', 'workbox-runtime'].includes(file.category));
  for (const file of controlFiles) urls.add(deploymentUrl(baseUrl, file.path));
  urls.add(deploymentUrl(baseUrl, 'manifest.webmanifest'));
  urls.add(deploymentUrl(baseUrl, 'splash.html'));
  urls.add(deploymentUrl(baseUrl, 'og-image.jpg'));
  urls.add(`${deploymentUrl(baseUrl, 'og-image.jpg')}?v=1`);
  urls.add(`${deploymentUrl(baseUrl, 'og-image.jpg')}?v=2`);
  const lines = [
    '# Cloudflare purge checklist for CIRN',
    '',
    'Prefer Purge Everything for the CIRN hostname after deployment. If selective purge is required, purge at least these control files and every failed probe reported by deployment verification.',
    '',
    ...[...urls].map((url) => `- ${url}`),
    '',
    'If any /assets/* request was cached as 404 during upload, purge that exact asset URL as well. A correct deployment normally does not require purging fingerprinted assets because their filenames change when content changes.'
  ];
  return `${lines.join('\n')}\n`;
}
