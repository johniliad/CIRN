import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { renderMarkdownReport } from '@/reports/render';
import { createTrainingVault, listVaults } from '@/storage/vault';
import { assertNoLiveTrainingMerge, ExerciseClock, TRAINING_FIXTURES, watermarkTrainingReport } from '@/training/exercise';
import { makeSnapshot } from '../domain/fixtures';

describe('training isolation and exercise clock', () => {
  it('keeps training fixtures synthetic and watermarks reports', () => {
    expect(TRAINING_FIXTURES).toHaveLength(2);
    expect(TRAINING_FIXTURES.every((fixture) => fixture.synthetic)).toBe(true);
    const training = makeSnapshot({ incident: { ...makeSnapshot().incident, caseMode: 'TRAINING' } });
    expect(renderMarkdownReport(training)).toContain('TRAINING — SYNTHETIC DATA');
    expect(watermarkTrainingReport('body')).toContain('Not an actual incident');
  });

  it('prevents live/training merge semantics', () => {
    const live = makeSnapshot();
    const training = makeSnapshot({ incident: { ...makeSnapshot().incident, caseMode: 'TRAINING' } });
    expect(() => assertNoLiveTrainingMerge(live, training)).toThrow('cannot be merged');
    expect(() => assertNoLiveTrainingMerge(training, training)).not.toThrow();
  });

  it('supports pause and deterministic advancement of exercise time', () => {
    const clock = new ExerciseClock('2026-01-01T00:00:00.000Z');
    clock.pause();
    const paused = clock.now();
    clock.advanceMinutes(30);
    expect(clock.now()).toBe('2026-01-01T00:30:00.000Z');
    expect(paused).toBe('2026-01-01T00:00:00.000Z');
    clock.setSpeed(2);
    clock.resume();
    expect(Date.parse(clock.now())).toBeGreaterThanOrEqual(Date.parse('2026-01-01T00:30:00.000Z'));
  });

  it('creates vaults in the separate training namespace', async () => {
    const { vaultId } = await createTrainingVault('correct horse battery staple');
    const vault = (await listVaults()).find((candidate) => candidate.id === vaultId);
    expect(vault?.namespace).toBe('TRAINING');
  }, 20_000);
});
