import type { CaseSnapshot } from '@/domain/types';
import type { Clock } from '@/time/clock';

export interface TrainingInject {
  readonly id: string;
  readonly atOffsetMinutes: number;
  readonly title: string;
  readonly factKey: string;
  readonly value: boolean | string | number | null;
  readonly operatorPrompt: string;
}

export interface TrainingFixture {
  readonly id: 'RANSOMWARE_EXERCISE' | 'SUPPLIER_OUTAGE_EXERCISE';
  readonly title: string;
  readonly synthetic: true;
  readonly initialObservation: string;
  readonly injects: readonly TrainingInject[];
}

export class ExerciseClock implements Clock {
  private logicalMs: number;
  private resumedMonotonicMs: number;
  private speed = 1;
  private paused = false;

  constructor(startUtc: string) {
    const parsed = Date.parse(startUtc);
    if (Number.isNaN(parsed)) throw new Error('Exercise clock requires a valid start instant.');
    this.logicalMs = parsed;
    this.resumedMonotonicMs = this.monotonicMs();
  }

  now(): string {
    return new Date(this.currentMs()).toISOString();
  }

  monotonicMs(): number {
    return globalThis.performance?.now?.() ?? Date.now();
  }

  pause(): void {
    if (this.paused) return;
    this.logicalMs = this.currentMs();
    this.paused = true;
  }

  resume(): void {
    if (!this.paused) return;
    this.resumedMonotonicMs = this.monotonicMs();
    this.paused = false;
  }

  setSpeed(multiplier: number): void {
    if (!Number.isFinite(multiplier) || multiplier <= 0 || multiplier > 100) throw new Error('Exercise speed must be between zero exclusive and 100.');
    this.logicalMs = this.currentMs();
    this.resumedMonotonicMs = this.monotonicMs();
    this.speed = multiplier;
  }

  advanceMinutes(minutes: number): void {
    if (!Number.isFinite(minutes)) throw new Error('Exercise advancement must be finite.');
    this.logicalMs = this.currentMs() + minutes * 60_000;
    this.resumedMonotonicMs = this.monotonicMs();
  }

  reset(startUtc: string): void {
    const parsed = Date.parse(startUtc);
    if (Number.isNaN(parsed)) throw new Error('Exercise clock reset requires a valid start instant.');
    this.logicalMs = parsed;
    this.resumedMonotonicMs = this.monotonicMs();
    this.speed = 1;
    this.paused = false;
  }

  private currentMs(): number {
    return this.paused ? this.logicalMs : this.logicalMs + (this.monotonicMs() - this.resumedMonotonicMs) * this.speed;
  }
}

export const TRAINING_FIXTURES: readonly TrainingFixture[] = [
  {
    id: 'RANSOMWARE_EXERCISE', title: 'Synthetic ransomware exercise', synthetic: true,
    initialObservation: 'Synthetic exercise: encrypted files and a ransom note were reported on one endpoint.',
    injects: [
      { id: 'RAN-001', atOffsetMinutes: 10, title: 'Possible backup administrator compromise', factKey: 'controlPlaneCompromised', value: true, operatorPrompt: 'Assess whether identity/control-plane trust is compromised.' },
      { id: 'RAN-002', atOffsetMinutes: 20, title: 'Personal data exposure credible', factKey: 'personalDataExposureCredible', value: true, operatorPrompt: 'Start explicit privacy assessment without treating it as a legal conclusion.' }
    ]
  },
  {
    id: 'SUPPLIER_OUTAGE_EXERCISE', title: 'Synthetic supplier outage exercise', synthetic: true,
    initialObservation: 'Synthetic exercise: a critical supplier reports a widespread service outage.',
    injects: [
      { id: 'SUP-001', atOffsetMinutes: 15, title: 'Critical service affected', factKey: 'criticalServiceAffected', value: true, operatorPrompt: 'Record affected service scope and continuity owner.' },
      { id: 'SUP-002', atOffsetMinutes: 30, title: 'Supplier evidence preservation', factKey: 'relevantEvidenceIdentified', value: true, operatorPrompt: 'Preserve supplier notices and independent status evidence externally.' }
    ]
  }
];

export function assertTrainingSnapshot(snapshot: CaseSnapshot): void {
  if (snapshot.incident.caseMode !== 'TRAINING') throw new Error('Training exercise requires a TRAINING case snapshot.');
}

export function assertNoLiveTrainingMerge(source: CaseSnapshot, target: CaseSnapshot): void {
  if (source.incident.caseMode !== target.incident.caseMode) throw new Error('Training and live incident records cannot be merged.');
}

export function watermarkTrainingReport(markdown: string): string {
  return `> TRAINING — SYNTHETIC DATA. Not an actual incident or regulator submission.\n\n${markdown}`;
}
