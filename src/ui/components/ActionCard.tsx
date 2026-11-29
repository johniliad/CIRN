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
}

const EMPTY_UPDATE: ActionUpdateInput = {
  state: 'IN_PROGRESS',
  outcome: 'Started',
  note: '',
  evidenceReference: '',
  performedAt: null,
  performedBy: '',
  blockedReason: '',
  reviewAt: null
};

function nowForInput(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

export function ActionCard({ item, prominent = false, onSave }: { item: NavigatorActionItem; prominent?: boolean; onSave: (item: NavigatorActionItem, input: ActionUpdateInput) => Promise<void> }): React.JSX.Element {
  const [mode, setMode] = useState<'none' | 'complete' | 'blocked' | 'deferred'>('none');
  const [outcome, setOutcome] = useState('Done successfully');
  const [note, setNote] = useState('');
  const [evidenceReference, setEvidenceReference] = useState('');
  const [performedAt, setPerformedAt] = useState(nowForInput());
  const [performedBy, setPerformedBy] = useState('');
  const [blockedReason, setBlockedReason] = useState('Missing information');
  const [reviewAt, setReviewAt] = useState('');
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
      setMessage('Saved.');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`.trim());
    } finally {
      setSaving(false);
    }
  }

  function saveCompletion(): Promise<void> {
    const state: ActionState = outcome === 'Partially done' ? 'IN_PROGRESS' : outcome === 'Could not complete' ? 'BLOCKED' : outcome === 'Not applicable' ? 'NOT_APPLICABLE' : 'COMPLETED';
    return save({
      state,
      outcome,
      note,
      evidenceReference,
      performedAt: performedAt ? new Date(performedAt).toISOString() : null,
      performedBy,
      blockedReason: state === 'BLOCKED' ? blockedReason : ''
    });
  }

  const terminal = ['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED'].includes(item.state);
  return (
    <article className={`action-card ${prominent ? 'action-card-prominent' : ''}`} data-testid="action-card">
      <div className="action-card-heading">
        <div>
          <p className="action-kicker">{item.urgency.toLowerCase()} priority · {item.ownerRole.replaceAll('_', ' ').toLowerCase()}</p>
          <h3>{item.title}</h3>
        </div>
        <span className={`status-label status-${item.state.toLowerCase()}`}>{item.statusLabel}</span>
      </div>
      <p className="action-why"><strong>Why:</strong> {item.staleReason ?? item.why}</p>
      <p><strong>Expected result:</strong> {item.expectedOutcome}</p>
      {item.preconditions.length > 0 ? <p className="attention-text"><strong>Before starting:</strong> {item.preconditions.join(' ')}</p> : null}

      <div className="action-buttons" aria-label={`Update ${item.title}`}>
        {!terminal && item.state !== 'IN_PROGRESS' ? <button type="button" className="button-secondary" disabled={saving} onClick={() => void save({ state: 'IN_PROGRESS', outcome: 'Started' })}>Start</button> : null}
        {!terminal ? <button type="button" disabled={saving} onClick={() => setMode(mode === 'complete' ? 'none' : 'complete')}>Mark complete</button> : null}
        {!terminal ? <button type="button" className="button-secondary" disabled={saving} onClick={() => setMode(mode === 'blocked' ? 'none' : 'blocked')}>Blocked</button> : null}
        {!terminal ? <button type="button" className="button-muted" disabled={saving} onClick={() => setMode(mode === 'deferred' ? 'none' : 'deferred')}>Defer</button> : null}
        {item.state === 'COMPLETED' ? <button type="button" className="button-secondary" disabled={saving} onClick={() => void save({ state: 'REVALIDATION_REQUIRED', outcome: 'Needs review', note: 'New information requires this action to be reviewed.' })}>Needs review</button> : null}
      </div>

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
          <label>Short note — optional<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Result, uncertainty, or follow-up" /></label>
          <label>Evidence or reference — optional<input value={evidenceReference} onChange={(event) => setEvidenceReference(event.target.value)} placeholder="Ticket, repository item, log location" /></label>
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
          <label>Short note — optional<textarea value={note} onChange={(event) => setNote(event.target.value)} /></label>
          <button type="submit" disabled={saving}>Save blocker</button>
        </form>
      ) : null}

      {mode === 'deferred' ? (
        <form className="quick-update" onSubmit={(event) => { event.preventDefault(); void save({ state: 'DEFERRED', outcome: 'Deferred', note, blockedReason: 'Intentionally deferred', evidenceReference, performedAt: null, performedBy, reviewAt: reviewAt ? new Date(reviewAt).toISOString() : null }); }}>
          <label>Why defer it?<textarea value={note} onChange={(event) => setNote(event.target.value)} required /></label>
          <label>Review time<input type="datetime-local" value={reviewAt} onChange={(event) => setReviewAt(event.target.value)} /></label>
          <button type="submit" disabled={saving}>Save deferral</button>
        </form>
      ) : null}

      <details className="action-details">
        <summary>Details and methodology</summary>
        {item.steps.length > 0 ? <ol>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol> : null}
        {item.evidenceRequirements.length > 0 ? <p><strong>Evidence expected:</strong> {item.evidenceRequirements.join(', ').replaceAll('_', ' ').toLowerCase()}</p> : null}
        {item.recommendation ? <p><strong>Methodology provenance:</strong> pack {item.recommendation.explanation.methodologyPackId} {item.recommendation.explanation.methodologyPackVersion}; rule {item.recommendation.explanation.ruleId}.</p> : null}
      </details>
      <p role="status" className="save-status">{message}</p>
    </article>
  );
}
