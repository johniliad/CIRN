import { readFileSync } from 'node:fs';
import { listDeploymentFiles, deploymentUrl, normalizedBaseUrl } from './deploymentPlan';

interface CloudflareResponse {
  readonly success: boolean;
  readonly errors?: readonly { readonly message?: string }[];
}

function optionValue(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index < 0) return undefined;
  return args[index + 1] && !args[index + 1]?.startsWith('--') ? args[index + 1] : '';
}

function urlsFromChecklist(path: string): readonly string[] {
  return readFileSync(path, 'utf8')
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- https://'))
    .map((line) => line.slice(2));
}

function defaultUrls(baseUrlInput: string): readonly string[] {
  const baseUrl = normalizedBaseUrl(baseUrlInput);
  const fileUrls = listDeploymentFiles('dist')
    .filter((file) => ['index.html', 'sw.js', 'offline-manifest.json', 'manifest.webmanifest', 'splash.html', 'og-image.jpg'].includes(file.path) || /^workbox-[^/]+\.js$/u.test(file.path))
    .map((file) => deploymentUrl(baseUrl, file.path));
  const ogImage = deploymentUrl(baseUrl, 'og-image.jpg');
  return [baseUrl.toString(), ...fileUrls, `${ogImage}?v=1`, `${ogImage}?v=2`];
}

async function purge(zoneId: string, token: string, body: object): Promise<void> {
  const response = await fetch(`https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(zoneId)}/purge_cache`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const payload = await response.json().catch(() => ({ success: false, errors: [{ message: 'Non-JSON Cloudflare response' }] })) as CloudflareResponse;
  if (!response.ok || !payload.success) {
    const message = payload.errors?.map((error) => error.message).filter(Boolean).join('; ') ?? `HTTP ${response.status}`;
    throw new Error(`Cloudflare purge failed: ${message}`);
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (!args.includes('--yes')) {
    throw new Error('Refusing to purge Cloudflare cache without --yes. Generate or review deployment/cloudflare-purge-checklist.txt first.');
  }
  const zoneId = optionValue(args, '--zone-id') || process.env.CLOUDFLARE_ZONE_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!zoneId) throw new Error('CLOUDFLARE_ZONE_ID or --zone-id is required.');
  if (!token) throw new Error('CLOUDFLARE_API_TOKEN is required in the environment. Do not paste the token into the command line or repository.');

  if (args.includes('--purge-everything')) {
    await purge(zoneId, token, { purge_everything: true });
    console.log('Cloudflare purge_everything request accepted.');
    return;
  }

  const checklistPath = optionValue(args, '--files');
  const urls = checklistPath ? urlsFromChecklist(checklistPath) : defaultUrls(optionValue(args, '--base-url') || process.env.CIRN_DEPLOYMENT_URL || 'https://cirn.iliadis.net/');
  const uniqueUrls = [...new Set(urls)];
  if (!uniqueUrls.length) throw new Error('No URLs were supplied for selective purge.');
  const batchSize = 30;
  for (let index = 0; index < uniqueUrls.length; index += batchSize) {
    const batch = uniqueUrls.slice(index, index + batchSize);
    await purge(zoneId, token, { files: batch });
    console.log(`Cloudflare selective purge accepted for ${batch.length} URL(s).`);
  }
}

await main();
