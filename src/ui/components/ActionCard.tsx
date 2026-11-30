import { useState } from 'react';
import type { ActionState } from '@/domain/enums';
import type { NavigatorActionItem } from '@/navigator/model';

export interface ActionUpdateInput {
  readonly state: ActionState;
  readonly outcome: string;
  readonly note: string;
  readonly evidenceReference: string;
  readonly performedAt: string | null;
  readonly performedBy: string;
  readonly blockedReason: string;
  readonly reviewAt: string | null;
  readonly deferRisk: string;
  readonly followUpRequired: boolean;
}

const EMPTY_UPDATE: ActionUpdateInput = {
  state: 'IN_PROGRESS',
  outcome: 'Started',
  note: '',
  evidenceReference: '',
  performedAt: null,
  performedBy: '',
  blockedReason: '',
  reviewAt: null,
  deferRisk: '',
  followUpRequired: false
};

export function completionState(outcome: string): ActionState {
  if (outcome === 'Partially done') return 'IN_PROGRESS';
  if (outcome === 'Could not complete') return 'BLOCKED';
  if (outcome === 'Not applicable') return 'NOT_APPLICABLE';
  return 'COMPLETED';
}

function nowForInput(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

function outcomeFollowUp(outcome: string): boolean {
  return outcome === 'Done — follow-up required';
}

export function ActionCard({ item, prominent = false, focused = false, onSave, onOpenWorkspace }: {
  readonly item: NavigatorActionItem;
  readonly prominent?: boolean;
  readonly focused?: boolean;
  readonly onSave: (item: NavigatorActionItem, input: ActionUpdateInput) => Promise<void>;
  readonly onOpenWorkspace?: ((item: NavigatorActionItem) => void) | undefined;
}): React.JSX.Element {
  const [mode, setMode] = useState<'none' | 'complete' | 'blocked' | 'deferred' | 'waived'>('none');
  const [outcome, setOutcome] = useState('Done successfully');
  const [note, setNote] = useState('');
  const [evidenceReference, setEvidenceReference] = useState('');
  const [performedAt, setPerformedAt] = useState(nowForInput());
  const [performedBy, setPerformedBy] = useState('');
  const [blockedReason, setBlockedReason] = useState('Missing information');
  const [reviewAt, setReviewAt] = useState('');
  const [deferRisk, setDeferRisk] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(input: Partial<ActionUpdateInput>): Promise<void> {
    setSaving(true);
    setMessage('');
    try {
      await onSave(item, { ...EMPTY_UPDATE, ...input });
      setMode('none');
      setNote('');
      setEvidenceReference('');
      setDeferRisk('');
      setMessage('Saved.');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`.trim());
    } finally {
      setSaving(false);
    }
  }

  function saveCompletion(): Promise<void> {
    const state = completionState(outcome);
    return save({
      state,
      outcome,
      note,
      evidenceReference,
      performedAt: performedAt ? new Date(performedAt).toISOString() : null,
      performedBy,
      blockedReason: state === 'BLOCKED' ? blockedReason : '',
      followUpRequired: outcomeFollowUp(outcome)
    });
  }

  const terminal = ['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED'].includes(item.state);
  const recordIsPrimary = item.state === 'IN_PROGRESS';
  return (
    <article className={`action-card ${prominent ? 'action-card-prominent' : ''} ${focused ? 'action-card-focused' : ''}`} data-testid="action-card">
      <div className="action-card-heading">
        <div>
          <p className="action-kicker">{item.urgency.toLowerCase()} priority · {item.ownerRole.replaceAll('_', ' ').toLowerCase()}</p>
          <h3>{item.title}</h3>
        </div>
        <span className={`status-label status-${item.state.toLowerCase()}`}>{item.statusLabel}</span>
      </div>
      <p className="action-why"><strong>Why:</strong> {item.staleReason ?? item.why}</p>
      <p><strong>Expected result:</strong> {item.expectedOutcome}</p>
      {item.completionProof.length > 0 ? <p><strong>Completion proof:</strong> {item.completionProof.join('; ')}</p> : null}
      {item.cautions.length > 0 ? <p className="attention-text"><strong>Caution:</strong> {item.cautions.join(' ')}</p> : null}
      {item.preconditions.length > 0 ? <p className="attention-text"><strong>Before starting:</strong> {item.preconditions.join(' ')}</p> : null}
      {(prominent || focused) && item.steps.length > 0 ? (
        <div className="action-steps-inline">
          <strong>Do this:</strong>
          <ol>{item.steps.slice(0, focused ? item.steps.length : 3).map((step) => <li key={step}>{step}</li>)}</ol>
        </div>
      ) : null}

      <div className="action-buttons" aria-label={`Update ${item.title}`}>
        {!terminal && item.state !== 'IN_PROGRESS' ? <button type="button" disabled={saving} onClick={() => void save({ state: 'IN_PROGRESS', outcome: 'Started' })}>Start working</button> : null}
        {onOpenWorkspace && !focused ? <button type="button" className="button-secondary" disabled={saving} onClick={() => onOpenWorkspace(item)}>{item.state === 'IN_PROGRESS' ? 'Continue in task workspace' : 'Open task workspace'}</button> : null}
        {!terminal ? <button type="button" className={recordIsPrimary ? '' : 'button-secondary'} disabled={saving} onClick={() => setMode(mode === 'complete' ? 'none' : 'complete')}>Record result</button> : null}
        {!terminal ? <button type="button" className="button-muted" disabled={saving} onClick={() => setMode(mode === 'blocked' ? 'none' : 'blocked')}>Blocked</button> : null}
        {item.state === 'COMPLETED' ? <button type="button" className="button-secondary" disabled={saving} onClick={() => void save({ state: 'REVALIDATION_REQUIRED', outcome: 'Needs review', note: 'New information requires this action to be reviewed.' })}>Needs review</button> : null}
      </div>

      {!terminal ? (
        <details className="secondary-outcomes">
          <summary>Other outcomes</summary>
          <div className="action-buttons">
            <button type="button" className="button-muted" disabled={saving} onClick={() => setMode(mode === 'deferred' ? 'none' : 'deferred')}>Defer</button>
            <button type="button" className="button-muted" disabled={saving} onClick={() => setMode(mode === 'waived' ? 'none' : 'waived')}>Waive</button>
          </div>
        </details>
      ) : null}

      {mode === 'complete' ? (
        <form className="quick-update" onSubmit={(event) => { event.preventDefault(); void saveCompletion(); }}>
          <label>What happened?
            <select value={outcome} onChange={(event) => setOutcome(event.target.value)}>
              <option>Done successfully</option>
              <option>Partially done</option>
              <option>Done — follow-up required</option>
              <option>Could not complete</option>
              <option>Not applicable</option>
            </select>
          </label>
          {outcome === 'Could not complete' ? (
            <label>Why is it blocked?
              <select value={blockedReason} onChange={(event) => setBlockedReason(event.target.value)}>
                <option>Missing information</option>
                <option>Waiting for approval</option>
                <option>Waiting for another team</option>
                <option>Lack of access</option>
                <option>Vendor dependency</option>
                <option>Legal/regulatory decision</option>
                <option>Technical limitation</option>
                <option>Other</option>
              </select>
            </label>
          ) : null}
          {outcome === 'Done — follow-up required' ? <p className="attention-text">CIRN will record this action complete and create a visible follow-up marker. Describe what still needs attention.</p> : null}
          {outcome === 'Not applicable' ? <p className="attention-text">Explain why this action does not apply to this incident or scope.</p> : null}
          <label>Short note — optional<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Result, uncertainty, or follow-up" /></label>
          <label>Evidence or reference — optional<input value={evidenceReference} onChange={(event) => setEvidenceReference(event.target.value)} placeholder="Ticket, evidence repository item, or test result location" /></label>
          <div className="form-grid">
            <label>Time<input type="datetime-local" value={performedAt} onChange={(event) => setPerformedAt(event.target.value)} /></label>
            <label>Who performed it? — optional<input value={performedBy} onChange={(event) => setPerformedBy(event.target.value)} placeholder="Role or name" /></label>
          </div>
          <button type="submit" disabled={saving}>Save update</button>
        </form>
      ) : null}

      {mode === 'blocked' ? (
        <form className="quick-update" onSubmit={(event) => { event.preventDefault(); void save({ state: 'BLOCKED', outcome: 'Blocked', note, blockedReason, evidenceReference, performedAt: null, performedBy }); }}>
          <label>What is blocking this?
            <select value={blockedReason} onChange={(event) => setBlockedReason(event.target.value)}>
              <option>Missing information</option>
              <option>Waiting for approval</option>
              <option>Waiting for another team</option>
              <option>Lack of access</option>
              <option>Vendor dependency</option>
              <option>Legal/regulatory decision</option>
              <option>Technical limitation</option>
              <option>Other</option>
            </select>
          </label>
          <label>What would unblock it? — optional<textarea value={note} onChange={(event) => setNote(event.target.value)} /></label>
          <button type="submit" disabled={saving}>Save blocker</button>
        </form>
      ) : null}

      {mode === 'deferred' ? (
        <form className="quick-update" onSubmit={(event) => { event.preventDefault(); void save({ state: 'DEFERRED', outcome: 'Deferred', note, blockedReason: 'Intentionally deferred', evidenceReference, performedAt: null, performedBy, reviewAt: reviewAt ? new Date(reviewAt).toISOString() : null, deferRisk }); }}>
          <label>Why defer it?<textarea value={note} onChange={(event) => setNote(event.target.value)} required /></label>
          <label>Risk accepted while deferred<input value={deferRisk} onChange={(event) => setDeferRisk(event.target.value)} placeholder="Example: service remains exposed until approval" required /></label>
          <label>Review time<input type="datetime-local" value={reviewAt} onChange={(event) => setReviewAt(event.target.value)} required /></label>
          <button type="submit" disabled={saving}>Save deferral</button>
        </form>
      ) : null}

      {mode === 'waived' ? (
        <form className="quick-update" onSubmit={(event) => { event.preventDefault(); void save({ state: 'WAIVED', outcome: 'Waived', note, blockedReason: 'Authorized waiver', evidenceReference, performedAt: null, performedBy, reviewAt: reviewAt ? new Date(reviewAt).toISOString() : null, deferRisk }); }}>
          <label>Authorized waiver basis / scope-specific rationale<textarea value={note} onChange={(event) => setNote(event.target.value)} required /></label>
          <label>Residual risk accepted<input value={deferRisk} onChange={(event) => setDeferRisk(event.target.value)} placeholder="Example: low-risk test environment remains unisolated" /></label>
          <label>Review time — optional<input type="datetime-local" value={reviewAt} onChange={(event) => setReviewAt(event.target.value)} /></label>
          <button type="submit" disabled={saving}>Record waiver decision</button>
        </form>
      ) : null}

      <details className="action-details">
        <summary>Details and methodology</summary>
        {item.steps.length > 0 ? <ol>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol> : null}
        {item.evidenceRequirements.length > 0 ? <p><strong>Evidence expected:</strong> {item.evidenceRequirements.join(', ').replaceAll('_', ' ').toLowerCase()}</p> : null}
        {item.cautions.length > 0 ? <ul>{item.cautions.map((caution) => <li key={caution}>{caution}</li>)}</ul> : null}
        {item.recommendation ? <p><strong>Methodology provenance:</strong> pack {item.recommendation.explanation.methodologyPackId} {item.recommendation.explanation.methodologyPackVersion}; rule {item.recommendation.explanation.ruleId}.</p> : null}
      </details>
      <p role="status" className="save-status">{message}</p>
    </article>
  );
}
