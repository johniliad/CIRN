import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';

const packRoots = ['src/packs', 'public/packs'];
const forbiddenKeys = new Set(['eval', 'script', 'javascript', 'function', 'exec']);
let checked = 0;
const failures = [];

async function walk(root) {
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) await walk(path);
    if (entry.isFile() && entry.name.endsWith('.json')) await verifyJson(path);
  }
}

async function verifyJson(path) {
  checked += 1;
  try {
    const parsed = JSON.parse(await readFile(path, 'utf8'));
    inspectValue(parsed, path, '$');
  } catch (error) {
    failures.push(`${path}: invalid JSON (${error.message})`);
  }
}

function inspectValue(value, path, pointer) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => inspectValue(item, path, `${pointer}/${index}`));
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (forbiddenKeys.has(key.toLowerCase())) {
      failures.push(`${path}: forbidden executable-looking key at ${pointer}/${key}`);
    }
    inspectValue(child, path, `${pointer}/${key}`);
  }
}

for (const root of packRoots) await walk(root);

if (failures.length > 0) {
  console.error('Pack verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Pack verification passed (${checked} JSON pack files checked).`);
}
