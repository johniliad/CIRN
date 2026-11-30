import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listDeploymentFiles, normalizedBaseUrl, purgeChecklistText, uploadPlanText } from './deploymentPlan';

const distDirectory = fileURLToPath(new URL('../dist', import.meta.url));
const baseUrl = normalizedBaseUrl(process.env.CIRN_DEPLOYMENT_URL || 'https://cirn.iliadis.net/');
const files = listDeploymentFiles(distDirectory);

for (const [path, content] of [
  [join('deployment', 'upload-plan.txt'), uploadPlanText(files)],
  [join('deployment', 'cloudflare-purge-checklist.txt'), purgeChecklistText(baseUrl, files)]
] as const) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  console.log(`Wrote ${path}`);
}
