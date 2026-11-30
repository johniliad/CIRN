import { useRef, useState } from 'react';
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
  readonly explicitUncertainties?: readonly string[];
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

const BLOCKED_REASONS = [
  'Missing information',
  'Waiting for approval',
  'Waiting for another team',
  'Lack of access',
  'Vendor dependency',
  'Legal/regulatory decision',
  'Technical limitation',
  'Other'
];

export function ActionCard({ item, prominent = false, assessment, onSave }: {
  readonly item: NavigatorActionItem;
  readonly prominent?: boolean;
  readonly assessment?: React.ReactNode;
  readonly onSave: (item: NavigatorActionItem, input: ActionUpdateInput) => Promise<void>;
}): React.JSX.Element {
  const [mode, setMode] = useState<'none' | 'already-completed' | 'blocked' | 'deferred' | 'waived'>('none');
  const [note, setNote] = useState('');
  const [evidenceReference, setEvidenceReference] = useState('');
  const [performedAt, setPerformedAt] = useState(nowForInput());
  const [performedAtTouched, setPerformedAtTouched] = useState(false);
  const [performedBy, setPerformedBy] = useState('');
  const [blockedReason, setBlockedReason] = useState('Missing information');
  const [reviewAt, setReviewAt] = useState('');
  const [deferRisk, setDeferRisk] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  async function save(input: Partial<ActionUpdateInput>): Promise<boolean> {
    setSaving(true);
    setMessage('');
    try {
      await onSave(item, { ...EMPTY_UPDATE, ...input });
      setMode('none');
      setNote('');
      setEvidenceReference('');
      setDeferRisk('');
      setMessage('Saved.');
      return true;
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`.trim());
      return false;
    } finally {
      setSaving(false);
    }
  }

  function effectivePerformedAt(): string {
    return performedAtTouched && performedAt ? new Date(performedAt).toISOString() : new Date().toISOString();
  }

  function completionInput(outcome: string): Partial<ActionUpdateInput> {
    const state = completionState(outcome);
    return {
      state,
      outcome,
      note,
      evidenceReference,
      performedAt: effectivePerformedAt(),
      performedBy,
      blockedReason: state === 'BLOCKED' ? blockedReason : '',
      followUpRequired: outcomeFollowUp(outcome)
    };
  }

  const terminal = ['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED'].includes(item.state);
  const inProgress = item.state === 'IN_PROGRESS';
  const workStarted = ['IN_PROGRESS', 'BLOCKED', 'REVALIDATION_REQUIRED'].includes(item.state);
  const alreadyCompletedMode = mode === 'already-completed';
  const captureVisible = workStarted || alreadyCompletedMode;
  const statusText = prominent && !terminal && !workStarted ? 'Current' : item.statusLabel;

  function progressInput(): Partial<ActionUpdateInput> {
    return {
      state: 'IN_PROGRESS',
      outcome: 'Progress update',
      note,
      evidenceReference,
      performedAt: effectivePerformedAt(),
      performedBy,
      blockedReason: '',
      followUpRequired: false
    };
  }

  function startWork(): void {
    void save({ state: 'IN_PROGRESS', outcome: 'Started', note: '', evidenceReference: '', performedAt: new Date().toISOString(), performedBy: '', blockedReason: '', followUpRequired: false }).then((saved) => {
      if (saved) requestAnimationFrame(() => noteRef.current?.focus());
    });
  }

  function flowHint(): string {
    if (alreadyCompletedMode) return 'Use this path only when the work was already performed. Record what happened, then choose Record completion.';
    if (!workStarted) return 'Choose Start working when you begin. The progress note and completion controls will then appear.';
    if (item.state === 'BLOCKED') return 'This task is blocked. Update the blocker, or complete the task if the blockage has been resolved.';
    if (item.state === 'REVALIDATION_REQUIRED') return 'Review what changed, save a progress note if needed, then complete the task when finished.';
    return 'Add progress notes while working. When the task is finished, choose Complete and move on.';
  }

  const resultButtons = !terminal ? (
    <div className="action-buttons" aria-label={`Record result for ${item.title}`}>
      {!workStarted && !alreadyCompletedMode ? <button type="button" disabled={saving} onClick={startWork}>Start working</button> : null}
      {!workStarted && !alreadyCompletedMode ? <button type="button" className="button-muted" disabled={saving} onClick={() => setMode('already-completed')}>Already completed</button> : null}
      {alreadyCompletedMode ? <button type="button" disabled={saving} onClick={() => void save(completionInput('Done successfully'))}>Record completion</button> : null}
      {alreadyCompletedMode ? <button type="button" className="button-muted" disabled={saving} onClick={() => setMode('none')}>Cancel</button> : null}
      {workStarted ? <button type="button" disabled={saving} onClick={() => void save(completionInput('Done successfully'))}>Complete and move on</button> : null}
      {inProgress || item.state === 'REVALIDATION_REQUIRED' ? <button type="button" className="button-secondary" disabled={saving} onClick={() => void save(progressInput())}>Save progress note</button> : null}
      {!alreadyCompletedMode ? <button type="button" className="button-muted" disabled={saving} onClick={() => setMode(mode === 'blocked' ? 'none' : 'blocked')}>{item.state === 'BLOCKED' ? 'Update blocker' : 'Blocked'}</button> : null}
    </div>
  ) : null;

  return (
    <article className={`action-card ${prominent ? 'action-card-prominent' : ''}`} data-testid="action-card">
      <div className="action-card-heading">
        <div>
          <p className="action-kicker">{item.urgency.toLowerCase()} priority · {item.ownerRole.replaceAll('_', ' ').toLowerCase()}</p>
          <h3>{item.title}</h3>
        </div>
        <span className={`status-label status-${item.state.toLowerCase()}`}>{statusText}</span>
      </div>

      {workStarted && item.instance?.startedAt ? <p className="work-started-note">Started {new Date(item.instance.startedAt).toLocaleTimeString()}</p> : null}
      <p className="action-why"><strong>Why now:</strong> {item.staleReason ?? item.why}</p>
      {item.cautions.length > 0 ? <p className="attention-text"><strong>Caution:</strong> {item.cautions[0]}</p> : null}
      {!terminal ? <p className="completion-contract"><strong>Done means:</strong> {item.expectedOutcome}</p> : null}

      {assessment}

      {!terminal ? (
        <div className="task-flow">
          <ol aria-label="Task recording sequence">
            <li className={!workStarted && !alreadyCompletedMode ? 'task-flow-current' : workStarted ? 'task-flow-done' : ''}><span aria-hidden="true">1</span> Start</li>
            <li className={workStarted ? 'task-flow-current' : ''}><span aria-hidden="true">2</span> Work / note</li>
            <li className={alreadyCompletedMode ? 'task-flow-current' : ''}><span aria-hidden="true">3</span> Complete</li>
          </ol>
          <p className="task-flow-hint">{flowHint()}</p>
        </div>
      ) : null}

      {prominent && item.steps.length > 0 ? (
        <div className="action-steps-inline">
          <strong>Do this:</strong>
          <ol>{item.steps.slice(0, 3).map((step) => <li key={step}>{step}</li>)}</ol>
        </div>
      ) : null}

      {!terminal ? (
        <div className="result-capture" data-testid="result-capture">
          {captureVisible ? (
            <label className="result-note">Progress or result note — optional
              <textarea ref={noteRef} value={note} onChange={(event) => setNote(event.target.value)} rows={2} placeholder="What was done, what remains uncertain, or what the next person needs" />
              <small>Optional, but useful if someone else may need to continue this work.</small>
            </label>
          ) : null}
          {resultButtons}
          {captureVisible ? (
            <details className="completion-metadata">
              <summary>Optional evidence, time and performer</summary>
              <label>Evidence or reference — optional<input value={evidenceReference} onChange={(event) => setEvidenceReference(event.target.value)} placeholder="Ticket, evidence repository item, or test result location" /></label>
              <div className="form-grid">
                <label>Time<input type="datetime-local" value={performedAt} onChange={(event) => { setPerformedAt(event.target.value); setPerformedAtTouched(true); }} /></label>
                <label>Who performed it? — optional<input value={performedBy} onChange={(event) => setPerformedBy(event.target.value)} placeholder="Role or name" /></label>
              </div>
            </details>
          ) : null}
        </div>
      ) : null}

      {!terminal ? (
        <details className="secondary-outcomes">
          <summary>Other outcomes</summary>
          <p className="muted">{captureVisible ? 'Use the note above for required rationale or follow-up detail before selecting one of these less common outcomes.' : 'These outcomes do not require the task to be started first. Record any required rationale here.'}</p>
          {!captureVisible ? <label>Rationale or follow-up note<textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} /></label> : null}
          <div className="action-buttons">
            <button type="button" className="button-muted" disabled={saving || !note.trim()} onClick={() => void save(completionInput('Done — follow-up required'))}>Done — follow-up required</button>
            <button type="button" className="button-muted" disabled={saving || !note.trim()} onClick={() => void save(completionInput('Not applicable'))}>Not applicable</button>
            <button type="button" className="button-muted" disabled={saving} onClick={() => setMode(mode === 'deferred' ? 'none' : 'deferred')}>Defer</button>
            <button type="button" className="button-muted" disabled={saving} onClick={() => setMode(mode === 'waived' ? 'none' : 'waived')}>Waive</button>
          </div>
        </details>
      ) : null}

      {mode === 'blocked' ? (
        <form className="quick-update" onSubmit={(event) => { event.preventDefault(); void save({ state: 'BLOCKED', outcome: 'Blocked', note, blockedReason, evidenceReference, performedAt: null, performedBy }); }}>
          <label>What is blocking this?
            <select value={blockedReason} onChange={(event) => setBlockedReason(event.target.value)}>{BLOCKED_REASONS.map((reason) => <option key={reason}>{reason}</option>)}</select>
          </label>
          {captureVisible ? <p className="muted">Use the note above to record what would unblock it.</p> : <label>What would unblock it? — optional<textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} /></label>}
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

      {item.state === 'COMPLETED' ? <div className="action-buttons"><button type="button" className="button-secondary" disabled={saving} onClick={() => void save({ state: 'REVALIDATION_REQUIRED', outcome: 'Needs review', note: 'New information requires this action to be reviewed.' })}>Needs review</button></div> : null}

      <details className="action-details">
        <summary>Details and methodology</summary>
        <p><strong>Expected result:</strong> {item.expectedOutcome}</p>
        {item.completionProof.length > 0 ? <p><strong>Completion proof:</strong> {item.completionProof.join('; ')}</p> : null}
        {item.preconditions.length > 0 ? <p className="attention-text"><strong>Before starting:</strong> {item.preconditions.join(' ')}</p> : null}
        {item.steps.length > 0 ? <ol>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol> : null}
        {item.evidenceRequirements.length > 0 ? <p><strong>Evidence expected:</strong> {item.evidenceRequirements.join(', ').replaceAll('_', ' ').toLowerCase()}</p> : null}
        {item.cautions.length > 0 ? <ul>{item.cautions.map((caution) => <li key={caution}>{caution}</li>)}</ul> : null}
        {item.recommendation ? <p><strong>Methodology provenance:</strong> pack {item.recommendation.explanation.methodologyPackId} {item.recommendation.explanation.methodologyPackVersion}; rule {item.recommendation.explanation.ruleId}.</p> : null}
      </details>
      <p role="status" className="save-status">{message}</p>
    </article>
  );
}
