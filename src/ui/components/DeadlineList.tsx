import type { ClockResult } from '@/domain/legalTypes';

export function DeadlineList({ clocks, zone }: { clocks: readonly ClockResult[]; zone: string }): React.JSX.Element {
  if (!clocks.length) return <p>No regulatory clocks are currently active. Complete the explicit legal applicability assessment.</p>;
  return (
    <div className="deadline-list">
      {clocks.map((clock) => (
        <article className="card deadline" key={clock.clockId}>
          <h3>{clock.obligationId}</h3>
          <p><strong>{clock.currentState}</strong> in {zone}</p>
          <p>Due: {clock.adjustedDueUtc ?? clock.latestCandidateDueUtc ?? 'Awaiting verified anchor'}</p>
          {clock.provisionalReason ? <p className="warning">Uncertain clock: {clock.provisionalReason}</p> : null}
          <p>{clock.derivation.join(' ')}</p>
        </article>
      ))}
    </div>
  );
}
