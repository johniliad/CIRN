import { describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  extractIndexAssetReferences,
  extractServiceWorkerPrecacheReferences,
  listDeploymentFiles,
  normalizedBaseUrl,
  purgeChecklistText,
  uploadPlanText,
  validateLocalDeploymentGraph
} from '../../scripts/deploymentPlan';

function fixtureDist(): string {
  const root = join(tmpdir(), `cirn-deployment-plan-${process.pid}-${Math.random().toString(16).slice(2)}`);
  mkdirSync(join(root, 'assets'), { recursive: true });
  mkdirSync(join(root, 'icons'), { recursive: true });
  writeFileSync(join(root, 'index.html'), '<script type="module" src="./assets/index-abc123.js"></script><link rel="stylesheet" href="./assets/index-def456.css">');
  writeFileSync(join(root, 'sw.js'), 'precacheAndRoute([{url:"index.html",revision:"x"},{url:"assets/index-abc123.js",revision:null}])');
  writeFileSync(join(root, 'offline-manifest.json'), '{"assets":[]}');
  writeFileSync(join(root, 'manifest.webmanifest'), '{}');
  writeFileSync(join(root, 'splash.html'), '<html></html>');
  writeFileSync(join(root, 'workbox-abc123.js'), 'workbox');
  writeFileSync(join(root, 'assets', 'index-abc123.js'), 'js');
  writeFileSync(join(root, 'assets', 'index-def456.css'), 'css');
  writeFileSync(join(root, 'icons', 'icon.svg'), '<svg/>');
  return root;
}

describe('deployment plan utilities', () => {
  it('orders index.html last and validates the local dependency graph', () => {
    const root = fixtureDist();
    const files = listDeploymentFiles(root);
    expect(files.at(-1)?.path).toBe('index.html');
    expect(files.find((file) => file.path === 'sw.js')?.uploadOrder).toBeLessThan(files.find((file) => file.path === 'index.html')?.uploadOrder ?? 0);
    const index = '<script src="./assets/index-abc123.js"></script>';
    const sw = '{url:"index.html",revision:"x"},{url:"assets/index-abc123.js",revision:null}';
    expect(validateLocalDeploymentGraph(files, index, sw)).toEqual([]);
  });

  it('extracts index and service-worker asset dependencies', () => {
    expect(extractIndexAssetReferences('<script src="./assets/a.js?v=1"></script><link href="/assets/b.css">')).toEqual(['assets/a.js', 'assets/b.css']);
    expect(extractServiceWorkerPrecacheReferences('{url:"index.html",revision:"x"},{url:"assets/a.js",revision:null}')).toEqual(['assets/a.js', 'index.html']);
  });

  it('writes upload and purge guidance with deployment-control URLs', () => {
    const root = fixtureDist();
    const files = listDeploymentFiles(root);
    const baseUrl = normalizedBaseUrl('https://cirn.example.test/');
    expect(uploadPlanText(files)).toContain('index.html must be last');
    const purge = purgeChecklistText(baseUrl, files);
    expect(purge).toContain('- https://cirn.example.test/');
    expect(purge).toContain('- https://cirn.example.test/sw.js');
    expect(purge).toContain('- https://cirn.example.test/offline-manifest.json');
    expect(purge).toContain('cached as 404');
  });
});
