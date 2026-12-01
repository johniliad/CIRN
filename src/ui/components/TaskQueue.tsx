import { NAVIGATOR_STAGES, type NavigatorActionItem } from '@/navigator/model';

const TERMINAL_STATES = new Set(['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED']);

function stageLabel(item: NavigatorActionItem): string {
  if (item.stage === 'parallel') return 'parallel work';
  return NAVIGATOR_STAGES.find((stage) => stage.id === item.stage)?.title ?? item.stage;
}

export function TaskQueue({ items, emptyMessage = 'No tasks are currently visible in this queue.', numbered = true }: {
  readonly items: readonly NavigatorActionItem[];
  readonly emptyMessage?: string;
  readonly numbered?: boolean;
}): React.JSX.Element {
  if (!items.length) return <p className="muted-panel">{emptyMessage}</p>;
  return (
    <ol className="task-queue" data-testid="task-queue">
      {items.map((item, index) => {
        const terminal = TERMINAL_STATES.has(item.state);
        const waiting = item.preconditions.length > 0;
        const showStatus = !['PROPOSED', 'READY'].includes(item.state);
        return (
          <li key={item.key} className={`task-queue-row ${terminal ? 'task-queue-terminal' : ''}`} data-testid="task-queue-row">
            <div className="task-queue-row-content">
              <span className={`task-queue-order ${numbered ? '' : 'task-queue-order-empty'}`} aria-hidden="true">{numbered ? index + 1 : ''}</span>
              <span className="task-queue-copy">
                <span className="task-queue-title">{item.title}</span>
                <span className="task-queue-meta">
                  {stageLabel(item)} · {item.ownerRole.replaceAll('_', ' ').toLowerCase()}
                  {waiting ? ' · waiting on earlier work' : ''}
                </span>
              </span>
              {showStatus ? <span className={`status-label status-${item.state.toLowerCase()}`}>{item.statusLabel}</span> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
