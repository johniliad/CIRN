import { PHASES } from '@/domain/enums';
import type { Phase, PhaseState } from '@/domain/enums';

export interface PhaseBoardProps {
  readonly states: Readonly<Record<Phase, PhaseState>>;
  readonly onSelect: (phase: Phase) => void;
}

export function PhaseBoard({ states, onSelect }: PhaseBoardProps): React.JSX.Element {
  return (
    <div className="phase-board" role="list" aria-label="Incident phases">
      {PHASES.map((phase) => (
        <button type="button" role="listitem" key={phase} className={`phase phase-${states[phase].toLowerCase()}`} onClick={() => onSelect(phase)}>
          <span>{phase.replaceAll('_', ' ')}</span>
          <strong>{states[phase]}</strong>
        </button>
      ))}
    </div>
  );
}
