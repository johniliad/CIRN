import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  deploymentUrl,
  extractIndexAssetReferences,
  extractServiceWorkerPrecacheReferences,
  listDeploymentFiles,
  normalizedBaseUrl,
  purgeChecklistText,
  uploadPlanText,
  validateLocalDeploymentGraph,
  type DeploymentFile
} from './deploymentPlan';

interface ProbeResult {
  readonly url: string;
  readonly status: number;
  readonly headers: Headers;
  readonly body: Buffer;
  readonly sha256: string;
}

interface FileDiagnosis {
  readonly file: DeploymentFile;
  readonly probe: ProbeResult | null;
  readonly failures: string[];
}

const distDirectory = fileURLToPath(new URL('../dist', import.meta.url));
const defaultBaseUrl = 'https://cirn.iliadis.net/';
const controlFiles = new Set(['index.html', 'sw.js', 'offline-manifest.json', 'manifest.webmanifest', 'splash.html']);

function optionValue(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index < 0) return undefined;
  return args[index + 1] && !args[index + 1]?.startsWith('--') ? args[index + 1] : '';
}

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function contentTypeMatches(path: string, contentType: string): boolean {
  const type = contentType.toLowerCase();
  if (path.endsWith('.html')) return type.includes('text/html');
  if (path.endsWith('.js')) return type.includes('javascript') || type.includes('ecmascript');
  if (path.endsWith('.css')) return type.includes('text/css');
  if (path.endsWith('.webmanifest')) return type.includes('manifest') || type.includes('json');
  if (path.endsWith('.json')) return type.includes('json');
  if (path.endsWith('.png')) return type.includes('image/png');
  if (path.endsWith('.jpg') || path.endsWith('.jpeg')) return type.includes('image/jpeg');
  if (path.endsWith('.svg')) return type.includes('image/svg+xml');
  if (path.endsWith('.ico')) return type.includes('image/x-icon') || type.includes('image/vnd.microsoft.icon') || type.includes('image/ico');
  return true;
}

async function probe(url: string): Promise<ProbeResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(url, {
      redirect: 'manual',
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        'user-agent': 'CIRN-deployment-verifier/1.0',
        accept: '*/*'
      }
    });
    const body = Buffer.from(await response.arrayBuffer());
    return { url, status: response.status, headers: response.headers, body, sha256: sha256(body) };
  } finally {
    clearTimeout(timeout);
  }
}

function retryDelayMs(result: ProbeResult, attempt: number): number {
  const retryAfter = Number(result.headers.get('retry-after'));
  if (Number.isFinite(retryAfter) && retryAfter > 0) return Math.min(retryAfter * 1000, 10_000);
  return 750 * (attempt + 1);
}

async function probeWithLimitedRetry(url: string): Promise<ProbeResult> {
  let result = await probe(url);
  for (let attempt = 0; attempt < 2 && result.status === 429; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs(result, attempt)));
    result = await probe(url);
  }
  return result;
}

function cacheStatus(result: ProbeResult): string {
  return (result.headers.get('cf-cache-status') ?? '').toUpperCase();
}

function isEdgeHit(result: ProbeResult): boolean {
  return cacheStatus(result) === 'HIT';
}

function redirectFailure(file: DeploymentFile, result: ProbeResult): string | null {
  if (result.status >= 300 && result.status < 400) {
    return `${file.path}: expected 200 but received ${result.status} redirect to ${result.headers.get('location') ?? 'an unspecified location'}.`;
  }
  return null;
}

async function diagnoseFile(baseUrl: URL, file: DeploymentFile): Promise<FileDiagnosis> {
  const failures: string[] = [];
  const url = deploymentUrl(baseUrl, file.path);
  let result: ProbeResult;
  try {
    result = await probeWithLimitedRetry(url);
  } catch (error) {
    return { file, probe: null, failures: [`${file.path}: probe failed — ${error instanceof Error ? error.message : String(error)}`] };
  }

  const redirect = redirectFailure(file, result);
  if (redirect) failures.push(redirect);
  if (result.status === 429) failures.push(`${file.path}: Cloudflare or origin rate limiting returned 429. Static-file first-install traffic must not be throttled this aggressively.`);
  if ((result.status === 404 || result.status === 410) && isEdgeHit(result)) {
    const bypass = await probeWithLimitedRetry(deploymentUrl(baseUrl, file.path, `${Date.now()}-${Math.random().toString(16).slice(2)}`));
    if (bypass.status === 200 && bypass.sha256 === file.sha256) {
      failures.push(`${file.path}: CDN is serving a cached negative ${result.status}; the origin now has the correct file. Purge this exact URL.`);
    } else {
      failures.push(`${file.path}: CDN is serving a cached negative ${result.status}, and the cache-bypassed origin probe is still incorrect (${bypass.status}, sha256 ${bypass.sha256}). Complete the upload before purging.`);
    }
    return { file, probe: result, failures };
  }
  if (result.status !== 200) {
    failures.push(`${file.path}: expected 200, received ${result.status}.`);
    return { file, probe: result, failures };
  }

  const contentType = result.headers.get('content-type') ?? '';
  if (!contentTypeMatches(file.path, contentType)) failures.push(`${file.path}: incorrect content type "${contentType}".`);
  if (!result.body.equals(readFileSync(file.absolutePath))) {
    const bypass = await probeWithLimitedRetry(deploymentUrl(baseUrl, file.path, `${Date.now()}-${Math.random().toString(16).slice(2)}`));
    if (bypass.status === 200 && bypass.body.equals(readFileSync(file.absolutePath))) {
      failures.push(`${file.path}: CDN/proxy content is stale (normal sha256 ${result.sha256}, cache-bypassed origin sha256 ${bypass.sha256}, expected ${file.sha256}). Purge this exact URL or disable edge caching for control files.`);
    } else {
      failures.push(`${file.path}: deployed content differs from dist even when cache-bypassed (normal sha256 ${result.sha256}, bypass status ${bypass.status}, bypass sha256 ${bypass.sha256}, expected ${file.sha256}). Upload is incomplete or the origin is modifying the file.`);
    }
  }

  if (controlFiles.has(file.path)) {
    if (isEdgeHit(result)) failures.push(`${file.path}: deployment-control file is served as a CDN cache HIT. Control files must bypass edge cache or be revalidated every time.`);
    const cacheControl = (result.headers.get('cache-control') ?? '').toLowerCase();
    if (!cacheControl.includes('no-cache') && !cacheControl.includes('no-store')) {
      failures.push(`${file.path}: deployment-control file lacks Cache-Control no-cache/no-store (received "${cacheControl || 'none'}").`);
    }
  }
  return { file, probe: result, failures };
}

async function mapWithConcurrency<T, U>(items: readonly T[], concurrency: number, worker: (item: T) => Promise<U>): Promise<U[]> {
  const results: U[] = new Array(items.length);
  let cursor = 0;
  async function run(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      const item = items[index];
      if (item !== undefined) results[index] = await worker(item);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => run()));
  return results;
}

function canonicalMetadataFailures(indexHtml: string, baseUrl: URL): string[] {
  const failures: string[] = [];
  const canonical = indexHtml.match(/<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/iu)?.[1]
    ?? indexHtml.match(/<link\s+[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/iu)?.[1];
  if (!canonical) failures.push('Deployed index.html lacks a canonical link.');
  else if (canonical !== baseUrl.toString()) failures.push(`Canonical URL mismatch: expected ${baseUrl.toString()}, found ${canonical}.`);
  const ogUrl = indexHtml.match(/<meta\s+[^>]*property=["']og:url["'][^>]*content=["']([^"']+)["']/iu)?.[1]
    ?? indexHtml.match(/<meta\s+[^>]*content=["']([^"']+)["'][^>]*property=["']og:url["']/iu)?.[1];
  if (!ogUrl) failures.push('Deployed index.html lacks og:url metadata.');
  else if (ogUrl !== baseUrl.toString()) failures.push(`Open Graph URL mismatch: expected ${baseUrl.toString()}, found ${ogUrl}.`);
  return failures;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const baseUrl = normalizedBaseUrl(optionValue(args, '--base-url') || process.env.CIRN_DEPLOYMENT_URL || defaultBaseUrl);
  const files = listDeploymentFiles(distDirectory);
  const failures: string[] = [];
  const warnings: string[] = [];

  const uploadPlanPath = optionValue(args, '--write-upload-plan');
  if (uploadPlanPath !== undefined) {
    const path = uploadPlanPath || join('deployment', 'upload-plan.txt');
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, uploadPlanText(files));
    console.log(`Upload plan written to ${path}`);
  }

  const purgePath = optionValue(args, '--write-purge-checklist');
  if (purgePath !== undefined) {
    const path = purgePath || join('deployment', 'cloudflare-purge-checklist.txt');
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, purgeChecklistText(baseUrl, files));
    console.log(`Cloudflare purge checklist written to ${path}`);
  }

  const indexHtml = readFileSync(join(distDirectory, 'index.html'), 'utf8');
  const serviceWorker = readFileSync(join(distDirectory, 'sw.js'), 'utf8');
  failures.push(...validateLocalDeploymentGraph(files, indexHtml, serviceWorker));
  const indexReferences = extractIndexAssetReferences(indexHtml);
  const precacheReferences = extractServiceWorkerPrecacheReferences(serviceWorker);
  if (!indexReferences.length) failures.push('index.html does not reference a hashed application asset.');
  if (!precacheReferences.length) failures.push('sw.js does not expose a parsable precache manifest.');

  console.log(`Verifying ${files.length} deployed files against ${baseUrl.toString()} ...`);
  const diagnoses = await mapWithConcurrency(files, 4, (file) => diagnoseFile(baseUrl, file));
  for (const diagnosis of diagnoses) failures.push(...diagnosis.failures);

  const indexProbe = diagnoses.find((diagnosis) => diagnosis.file.path === 'index.html')?.probe;
  if (indexProbe?.status === 200) failures.push(...canonicalMetadataFailures(indexProbe.body.toString('utf8'), baseUrl));

  const swDiagnosis = diagnoses.find((diagnosis) => diagnosis.file.path === 'sw.js');
  if (swDiagnosis?.probe?.status === 200 && swDiagnosis.probe.sha256 === swDiagnosis.file.sha256) {
    console.log('Service worker freshness: PASS — deployed sw.js exactly matches the local verified build.');
  } else {
    failures.push('Service worker freshness: FAIL — normal sw.js delivery does not exactly match the local verified build. An old active service worker will not discover the new version.');
  }

  const rateLimited = diagnoses.filter((diagnosis) => diagnosis.probe?.status === 429).length;
  if (rateLimited > 0) warnings.push(`${rateLimited} file probes received HTTP 429. Review Cloudflare rate-limiting rules before first offline installation.`);

  if (warnings.length) {
    console.log('Deployment warnings:');
    for (const warning of warnings) console.log(`- ${warning}`);
  }
  if (failures.length) {
    console.error('Deployment verification failed:');
    for (const failure of [...new Set(failures)]) console.error(`- ${failure}`);
    console.error('Remediation order: complete the upload in deployment/upload-plan.txt order, purge the CDN entries in deployment/cloudflare-purge-checklist.txt (or purge everything for the hostname), then rerun this verification.');
    process.exit(1);
  }
  console.log(`Deployment verification passed (${files.length} files exactly matched; canonical metadata, service-worker freshness, cached-404 detection, cache policy and deployment graph passed).`);
}

await main();
