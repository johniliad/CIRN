import type { NavigatorActionItem } from '@/navigator/model';

const TERMINAL_STATES = new Set(['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED']);

function stageLabel(item: NavigatorActionItem): string {
  return item.stage === 'parallel' ? 'parallel work' : `${item.stage} area`;
}

export function TaskQueue({ items, onOpenWorkspace, emptyMessage = 'No tasks are currently visible in this queue.', numbered = true }: {
  readonly items: readonly NavigatorActionItem[];
  readonly onOpenWorkspace: (item: NavigatorActionItem) => void;
  readonly emptyMessage?: string;
  readonly numbered?: boolean;
}): React.JSX.Element {
  if (!items.length) return <p className="muted-panel">{emptyMessage}</p>;
  return (
    <ol className="task-queue" data-testid="task-queue">
      {items.map((item, index) => {
        const terminal = TERMINAL_STATES.has(item.state);
        const waiting = item.preconditions.length > 0;
        return (
          <li key={item.key} className={`task-queue-row ${terminal ? 'task-queue-terminal' : ''}`} data-testid="task-queue-row">
            <button type="button" className="task-queue-open" onClick={() => onOpenWorkspace(item)} aria-label={`Open task workspace for ${item.title}`}>
              <span className={`task-queue-order ${numbered ? '' : 'task-queue-order-empty'}`} aria-hidden="true">{numbered ? index + 1 : ''}</span>
              <span className="task-queue-copy">
                <span className="task-queue-title">{item.title}</span>
                <span className="task-queue-meta">
                  {stageLabel(item)} · {item.ownerRole.replaceAll('_', ' ').toLowerCase()}
                  {waiting ? ' · waiting on earlier work' : ''}
                </span>
              </span>
              <span className={`status-label status-${item.state.toLowerCase()}`}>{item.statusLabel}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
