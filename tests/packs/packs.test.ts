import { describe, expect, it } from 'vitest';
import { parseAction } from '@/domain/schemas';
import { bundledPackManifest, loadBundledPack } from '@/packs/index';
import { verifyPackDigest } from '@/packs/manifest';
import preparation from '@/packs/actions/preparation.json';
import ransomware from '@/packs/scenarios/ransomware.json';
import insider from '@/packs/scenarios/insider.json';
import sources from '@/packs/sources.json';

describe('bundled methodology packs', () => {
  it('loads every baseline and scenario action through the strict schema', () => {
    const pack = loadBundledPack();
    expect(pack.actions).toHaveLength(157);
    expect(new Set(pack.actions.map((action) => action.id)).size).toBe(157);
    for (const action of pack.actions) expect(() => parseAction(action)).not.toThrow();
  });

  it('contains the exact required baseline action families', () => {
    const pack = loadBundledPack();
    const ids = new Set(pack.actions.map((action) => action.id));
    for (const [prefix, count] of [['P', 12], ['D', 15], ['C', 10], ['E', 7], ['V', 10], ['M', 6], ['L', 7], ['J', 6], ['H', 6], ['X', 8]] as const) {
      for (let index = 1; index <= count; index += 1) expect(ids.has(`${prefix}${index.toString().padStart(2, '0')}`)).toBe(true);
    }
  });

  it('contains required scenario task ranges and playbook metadata', () => {
    expect(ransomware.tasks).toHaveLength(12);
    expect(insider.tasks).toHaveLength(8);
    for (const task of [...ransomware.tasks, ...insider.tasks]) {
      expect(task.entryCondition).toBeTruthy();
      expect(task.factsAsked.length).toBeGreaterThan(0);
      expect(task.output).toBeTruthy();
      expect(task.caution).toBeTruthy();
      expect(task.source.sourceId).toBeTruthy();
    }
    expect(insider.tasks[0]?.caution).toContain('due process');
  });

  it('declares exactly S01-S33 with no licensed ISO clause inventions', () => {
    expect(sources.sources).toHaveLength(33);
    expect(sources.sources.map((source) => source.id)).toEqual(Array.from({ length: 33 }, (_, index) => `S${(index + 1).toString().padStart(2, '0')}`));
    const isoRows = sources.sources.filter((source) => source.issuer.includes('ISO'));
    expect(isoRows.length).toBeGreaterThan(0);
    for (const row of isoRows) expect(row.verificationDepth).toBe('ABSTRACT');
  });

  it('uses CIRN_DESIGN provenance rather than false legal mandates for baseline design rows', () => {
    for (const action of preparation.actions) {
      expect(action.obligationBasis).not.toContain('LAW');
      expect(action.legalApplicability).not.toBe('CONFIRMED');
    }
  });

  it('rejects a mismatched pack digest', async () => {
    await expect(verifyPackDigest(new TextEncoder().encode('not the pack'), bundledPackManifest.digest)).resolves.toBe(false);
  });
});
