import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

function walk(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe('session-only persistence boundary', () => {
  it('contains no persistent-vault, export/import, backend synchronization or server implementation', () => {
    expect(existsSync('server-optional')).toBe(false);
    expect(existsSync('src/sync')).toBe(false);
    expect(existsSync('src/export')).toBe(false);
    expect(existsSync('src/integration')).toBe(false);
    expect(existsSync('src/crypto/keys.ts')).toBe(false);
    expect(existsSync('src/ui/components/ExportDialog.tsx')).toBe(false);

    const packageJson = readFileSync('package.json', 'utf8');
    expect(packageJson).not.toMatch(/dexie|fake-indexeddb|fflate/iu);

    const forbidden = [
      /\blocalStorage\b/u,
      /\bindexedDB\b/u,
      /VITE_CIRN_BACKEND_URL/u,
      /\/api\/v1\//u,
      /pushEvents|pullEvents/u,
      /exportCase|importCase|inspectImport/u,
      /createHandoffPackage|validateImportedHandoff|CIRN_SUITE_HANDOFF/u,
      /IMPORTED_EVENT|SERVER_AUTHENTICATED|importedFromEventId/u,
      /createObjectURL|type=["']file["']/u,
    ];
    const offenders = walk('src')
      .filter((file) => /\.(?:ts|tsx)$/u.test(file))
      .flatMap((file) => forbidden.filter((pattern) => pattern.test(readFileSync(file, 'utf8'))).map((pattern) => `${relative('src', file)} matches ${pattern}`));
    expect(offenders).toEqual([]);
  });
});
