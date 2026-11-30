import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { CaseSnapshot, Fact } from '@/domain/types';
import { actionStatusLabel, actionWorkArea, buildNavigatorModel, buildTimeline, CORE_FACT_QUESTIONS, NAVIGATOR_STAGES, type FactAnswer, type NavigatorActionItem, type NavigatorStageId, type NavigatorStageStatus } from '@/navigator/model';
import { loadBundledPack } from '@/packs';
import { renderMarkdownReport } from '@/reports/render';
import type { EvaluationResult } from '@/rules/engine';
import { makeCaseService } from '@/services/caseService';
import { recordActionUpdate } from '@/services/actionUpdates';
import { loadLocalJournalEvents } from '@/storage/cases';
import { SystemClock } from '@/time/clock';
import { exerciseClock } from '@/training/session';
import { ActionCard, completionState, type ActionUpdateInput } from '@/ui/components/ActionCard';
import { BulkWorkRecorder } from '@/ui/components/BulkWorkRecorder';
import { IncidentSnapshotPanel, MethodologyPanel, OpenItemsSummary, ParallelWorkPanel, QuickFactPanel, ResponseJourney, StageStatusControl, TimelineList, factAnswerLabel } from '@/ui/components/NavigatorPanels';
import { BlockerResolutionPanel, ClosureLearningPanel, CommunicationsPanel, CorrectionPanel, EvidencePanel, IncidentImpactEditor, RegulatorySummaryPanel, ServiceRecoveryPanel, TeamHandoverPanel, TimelineNotePanel, TrainingExercisePanel } from '@/ui/components/OperationalPanels';
import { DecisionRecorder } from '@/ui/components/WorkflowForms';
import { appendEntity } from '@/ui/journal';
import { makeFact } from '@/ui/facts';
import { guidanceForAction } from '@/navigator/guidance';

const pack = loadBundledPack();
type CaseView = 'navigator' | 'timeline' | 'actions' | 'report' | 'methodology';

function localTimeInput(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

function manualItem(snapshot: CaseSnapshot, actionId: string): NavigatorActionItem | null {
  const definition = pack.actions.find((action) => action.id === actionId);
  if (!definition) return null;
  const existing = snapshot.actionInstances.find((candidate) => candidate.actionDefinitionId === definition.id) ?? null;
  return {
    key: existing?.occurrenceKey ?? `recording:${definition.id}`,
    actionDefinitionId: definition.id,
    title: definition.title,
    stage: actionWorkArea(definition),
    state: existing?.state ?? 'PROPOSED',
    statusLabel: actionStatusLabel(existing?.state ?? 'PROPOSED'),
    urgency: definition.urgency,
    ownerRole: definition.ownerRole,
    why: 'Recorded manually by the responder.',
    expectedOutcome: definition.completionChecks[0] ?? 'A recorded operational result.',
    steps: guidanceForAction(definition).steps,
    completionProof: guidanceForAction(definition).completionProof,
    cautions: guidanceForAction(definition).cautions,
    preconditions: [],
    evidenceRequirements: definition.evidenceKinds,
    instance: existing,
    recommendation: null,
    staleReason: null
  };
}

function RapidActionRecorder({ snapshot, onSave }: { snapshot: CaseSnapshot; onSave: (item: NavigatorActionItem, input: ActionUpdateInput) => Promise<void> }): React.JSX.Element {
  const [stage, setStage] = useState<NavigatorStageId>('recognize');
  const [actionId, setActionId] = useState('');
  const [outcome, setOutcome] = useState('Done successfully');
  const [note, setNote] = useState('');
  const [evidenceReference, setEvidenceReference] = useState('');
  const [performedAt, setPerformedAt] = useState(localTimeInput());
  const [performedBy, setPerformedBy] = useState('');
  const [blockedReason, setBlockedReason] = useState('Missing information');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const stageActions = pack.actions.filter((action) => actionWorkArea(action) === stage);
  const definition = stageActions.find((action) => action.id === actionId) ?? null;

  async function save(): Promise<void> {
    if (!definition) return;
    const item = manualItem(snapshot, definition.id);
    if (!item) return;
    setSaving(true);
    setMessage('');
    try {
      await onSave(item, {
        state: completionState(outcome),
        outcome,
        note,
        evidenceReference,
        performedAt: performedAt ? new Date(performedAt).toISOString() : null,
        performedBy,
        blockedReason: outcome === 'Could not complete' ? blockedReason : '',
        reviewAt: null,
        deferRisk: '',
        followUpRequired: outcome === 'Done — follow-up required'
      });
      setMessage('Saved. CIRN recalculated the current position.');
      setNote('');
      setEvidenceReference('');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`.trim());
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="quick-update" aria-labelledby="rapid-record-title" onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <h3 id="rapid-record-title">Record what has already happened</h3>
      <p>Use this when work was performed before opening CIRN or outside the current recommendation list. Partial completion, failure, uncertainty and not-applicable outcomes are all valid operational records.</p>
      <div className="form-grid">
        <label>Response area
          <select value={stage} onChange={(event) => { setStage(event.target.value as NavigatorStageId); setActionId(''); }}>
            {NAVIGATOR_STAGES.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label>
        <label>Action or work performed
          <select value={actionId} onChange={(event) => setActionId(event.target.value)} required>
            <option value="">Select work to record</option>
            {stageActions.map((action) => <option key={action.id} value={action.id}>{action.title}</option>)}
          </select>
        </label>
      </div>
      <div className="form-grid">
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
      </div>
      {outcome === 'Not applicable' ? <p className="attention-text">Use the note to explain why this is not applicable to this incident or scope.</p> : null}
      {outcome === 'Done — follow-up required' ? <p className="attention-text">Use the note to describe the remaining follow-up; CIRN will expose it in facts, timeline and report.</p> : null}
      <label>Short note — optional<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Result, uncertainty, scope or follow-up" /></label>
      <label>Evidence or reference — optional<input value={evidenceReference} onChange={(event) => setEvidenceReference(event.target.value)} placeholder="Ticket, repository item, log location" /></label>
      <div className="form-grid">
        <label>Time<input type="datetime-local" value={performedAt} onChange={(event) => setPerformedAt(event.target.value)} /></label>
        <label>Who performed it? — optional<input value={performedBy} onChange={(event) => setPerformedBy(event.target.value)} placeholder="Role or name" /></label>
      </div>
      <button type="submit" disabled={!definition || saving}>Save completed work</button>
      <p role="status" className="save-status">{message}</p>
    </form>
  );
}

function OperationalRecords({ stage, snapshot, evaluation, onSaved }: { stage: NavigatorStageId; snapshot: CaseSnapshot; evaluation: EvaluationResult | null; onSaved: (next: CaseSnapshot) => void }): React.JSX.Element {
  return (
    <div className="operational-details">
      {stage === 'recognize' ? (
        <>
          <IncidentImpactEditor snapshot={snapshot} evaluation={evaluation} onSaved={onSaved} />
          <TeamHandoverPanel snapshot={snapshot} onSaved={onSaved} />
          <details className="operational-section"><summary>Record incident declaration</summary><DecisionRecorder snapshot={snapshot} kind="DECLARATION" title="Declare the incident" help="A declaration starts coordinated response and activates the incident when the required triage conditions are met." onSaved={onSaved} /></details>
          <details className="operational-section"><summary>Record dismissal as false positive or non-incident</summary><DecisionRecorder snapshot={snapshot} kind="DISMISSAL" title="Dismiss the incident" help="Use this only when the reported event is ruled out or does not meet the organization's incident definition. Record why rather than silently abandoning the case." onSaved={onSaved} /></details>
        </>
      ) : null}
      {stage === 'triage' ? (
        <>
          <CommunicationsPanel snapshot={snapshot} onSaved={onSaved} />
          <RegulatorySummaryPanel snapshot={snapshot} evaluation={evaluation} />
        </>
      ) : null}
      {stage === 'understand' ? <EvidencePanel snapshot={snapshot} onSaved={onSaved} /> : null}
      {stage === 'contain' ? (
        <details className="operational-section"><summary>Record containment authority</summary><DecisionRecorder snapshot={snapshot} kind="CONTAINMENT_AUTHORIZATION" title="Authorize containment" help="Containment can disrupt operations or destroy evidence. Record authority, trade-offs and when the decision must be reviewed." onSaved={onSaved} /></details>
      ) : null}
      {stage === 'eradicate' ? (
        <details className="operational-section"><summary>Record eradication basis</summary><DecisionRecorder snapshot={snapshot} kind="OTHER" title="Record eradication basis" help="Document why the team believes attacker access, malware, malicious configuration or another root cause has been removed — or what remains uncertain." onSaved={onSaved} /></details>
      ) : null}
      {stage === 'recover' ? <ServiceRecoveryPanel snapshot={snapshot} onSaved={onSaved} /> : null}
      {stage === 'learn' ? <ClosureLearningPanel snapshot={snapshot} onSaved={onSaved} /> : null}
    </div>
  );
}

function priorityQuestionKeys(evaluation: EvaluationResult | null, snapshot: CaseSnapshot): readonly string[] {
  const coreKeys = new Set<string>(CORE_FACT_QUESTIONS.map((question) => question.key));
  const activeKeys = new Set(snapshot.facts.filter((fact) => fact.status !== 'SUPERSEDED').map((fact) => fact.key));
  const fromEngine = (evaluation?.questions ?? []).flatMap((question) => question.factPaths)
    .map((path) => path.replace(/^facts\./, ''))
    .filter((key) => coreKeys.has(key));
  const unansweredCore = CORE_FACT_QUESTIONS.map((question) => question.key).filter((key) => !activeKeys.has(key));
  return [...new Set([...fromEngine, ...unansweredCore])].slice(0, 3);
}

function markdownToPlain(markdown: string): string {
  return markdown
    .replace(/^> ?/gm, '')
    .replace(/^#{1,6} /gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/^- /gm, '• ');
}

export function IncidentPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const [snapshot, setSnapshot] = useState<CaseSnapshot | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [events, setEvents] = useState<Awaited<ReturnType<typeof loadLocalJournalEvents>>>([]);
  const [message, setMessage] = useState('');
  const [activeView, setActiveView] = useState<CaseView>('navigator');
  const [selectedStage, setSelectedStage] = useState<NavigatorStageId>('recognize');
  const [focusedActionKey, setFocusedActionKey] = useState<string | null>(null);
  const [report, setReport] = useState('');
  const [reportGeneratedAt, setReportGeneratedAt] = useState<string | null>(null);

  async function refresh(caseId: string): Promise<void> {
    const service = makeCaseService(pack);
    const loaded = await service.load(caseId);
    const clock = loaded.incident.caseMode === 'TRAINING' ? exerciseClock : new SystemClock();
    const evaluated = await service.evaluate(caseId, clock);
    const journal = await loadLocalJournalEvents(caseId);
    setSnapshot(loaded);
    setEvaluation(evaluated);
    setEvents(journal);
  }

  useEffect(() => {
    if (id) void refresh(id).catch((error: Error) => setMessage(error.message));
  }, [id]);

  useEffect(() => {
    if (!snapshot) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [snapshot]);

  function saved(next: CaseSnapshot): void {
    setSnapshot(next);
    void refresh(next.incident.id).catch((error: Error) => setMessage(error.message));
  }

  async function saveAction(item: NavigatorActionItem, input: ActionUpdateInput): Promise<void> {
    if (!snapshot) throw new Error('Incident is not loaded.');
    const next = await recordActionUpdate(snapshot, item, input, pack.actions);
    if (input.state === 'IN_PROGRESS' && input.outcome === 'Started') setFocusedActionKey(item.key);
    if (input.state !== 'IN_PROGRESS' && focusedActionKey === item.key) setFocusedActionKey(null);
    saved(next);
  }

  async function answerFact(key: string, answer: FactAnswer): Promise<void> {
    if (!snapshot) return;
    const now = new Date().toISOString();
    const question = CORE_FACT_QUESTIONS.find((item) => item.key === key);
    const factValue = answer === 'unknown' ? null : answer === 'false' ? false : true;
    const fact: Fact = makeFact(snapshot, {
      key,
      value: factValue,
      status: answer === 'unknown' ? 'UNKNOWN' : answer === 'suspected' ? 'ASSERTED' : 'CONFIRMED',
      confidence: answer === 'unknown' ? 'UNKNOWN' : answer === 'suspected' ? 'LOW' : 'MEDIUM',
      observation: `${question?.label ?? key}: ${factAnswerLabel(answer)}.`,
      now
    });
    const next = await appendEntity(snapshot, { eventType: 'FACT_RECORDED', key: 'fact', entity: fact });
    saved(next);
  }

  async function setStageStatus(stage: NavigatorStageId, status: NavigatorStageStatus): Promise<void> {
    if (!snapshot) return;
    const now = new Date().toISOString();
    const fact = makeFact(snapshot, {
      key: `navigator.stage.${stage}.status`,
      value: status,
      status: 'CONFIRMED',
      confidence: 'HIGH',
      observation: `Responder explicitly marked ${stage} as ${status.replaceAll('_', ' ').toLowerCase()}.`,
      now
    });
    const next = await appendEntity(snapshot, { eventType: 'FACT_RECORDED', key: 'fact', entity: fact });
    saved(next);
  }

  const model = useMemo(() => snapshot ? buildNavigatorModel(snapshot, evaluation, pack.actions) : null, [snapshot, evaluation]);
  const timeline = useMemo(() => snapshot ? buildTimeline(snapshot, events, pack.actions) : [], [snapshot, events]);

  function generateReport(): void {
    if (!snapshot || !model) return;
    setReport(renderMarkdownReport(snapshot, evaluation, model, pack.actions, timeline));
    setReportGeneratedAt(new Date().toISOString());
    setActiveView('report');
  }

  async function copyReport(plain = false): Promise<void> {
    if (!report) return;
    await navigator.clipboard.writeText(plain ? markdownToPlain(report) : report);
    setMessage(`${plain ? 'Plain-text' : 'Markdown'} status report copied to clipboard. CIRN did not transmit it anywhere.`);
  }

  if (!snapshot || !model) {
    return <main className="cirn-main"><h1>Session incident unavailable</h1><p role="status">{message || 'The incident is not present in this browser tab session. Session-only data cannot be opened in a new tab or after the session ends.'}</p><p><Link to="/start">Return to start</Link></p></main>;
  }

  const selected = model.stages.find((stage) => stage.definition.id === selectedStage) ?? model.stages[0]!;
  const selectedActions = model.actions.filter((item) => item.stage === selected.definition.id);
  const selectedOpen = selectedActions.filter((item) => !['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED', 'DEFERRED'].includes(item.state));
  const selectedFinished = selectedActions.filter((item) => !selectedOpen.includes(item));
  const focusedAction = focusedActionKey ? model.actions.find((item) => item.key === focusedActionKey) ?? null : null;
  const primaryAction = model.currentAction ?? model.nextBestAction;
  const upNextAction = model.currentAction && model.nextBestAction && model.nextBestAction.key !== model.currentAction.key ? model.nextBestAction : null;
  const prioritizedFacts = priorityQuestionKeys(evaluation, snapshot);
  const meaningfulWork = snapshot.actionInstances.length + snapshot.facts.length + snapshot.decisions.length;

  return (
    <main className="cirn-main navigator-main" aria-labelledby="case-title">
      {snapshot.incident.caseMode === 'TRAINING' ? <p className="training-banner">TRAINING — SYNTHETIC DATA</p> : null}
      <header className="incident-header">
        <div>
          <p className="cirn-eyebrow">Incident response · session-only workspace</p>
          <h1 id="case-title">{snapshot.incident.title}</h1>
          <p className="incident-observation">{snapshot.incident.shortObservation}</p>
        </div>
        <dl className="incident-status-grid" aria-label="Incident status">
          <div><dt>Status</dt><dd>{model.incidentStatus.toLowerCase()}</dd></div>
          <div><dt>Severity</dt><dd>{model.severity.toString().toLowerCase()}</dd></div>
          <div><dt>Confidence</dt><dd>{model.severityConfidence.toLowerCase()}</dd></div>
          <div><dt>Updated</dt><dd>{new Date(snapshot.incident.updatedAt).toLocaleTimeString()}</dd></div>
        </dl>
      </header>

      <p className="session-strip"><strong>Session-only:</strong> incident data exists only in this browser tab session. {meaningfulWork > 1 && !reportGeneratedAt ? 'You have recorded incident work but have not generated a fresh report in this session.' : 'Generate and copy or print a status report before ending the session if retention is required.'} <button type="button" className="button-muted" onClick={generateReport}>Prepare report now</button></p>

      <nav className="case-nav" aria-label="Incident workspace">
        {(['navigator', 'timeline', 'actions', 'report', 'methodology'] as const).map((view) => <button type="button" key={view} className={activeView === view ? 'current' : ''} onClick={() => setActiveView(view)}>{view === 'report' ? 'Status Report' : view[0]!.toUpperCase() + view.slice(1)}</button>)}
      </nav>

      {activeView === 'navigator' ? (
        focusedAction ? (
          <section className="focus-mode" aria-labelledby="focus-mode-title" data-testid="focus-mode">
            <div className="focus-heading">
              <div>
                <p className="cirn-eyebrow">You are working on</p>
                <h2 id="focus-mode-title">{focusedAction.title}</h2>
                <p>{focusedAction.stage === 'parallel' ? 'Parallel response work' : `${focusedAction.stage} stage`} · {focusedAction.statusLabel.toLowerCase()}</p>
              </div>
              <button type="button" className="button-muted" onClick={() => setFocusedActionKey(null)}>Return to full navigator</button>
            </div>
            <p className="focus-help">Everything else is hidden while you finish or update this task. Record partial completion honestly; partial progress is useful operational information.</p>
            <ActionCard item={focusedAction} prominent focused onSave={saveAction} />
          </section>
        ) : (
        <>
          <section className="you-are-here" aria-labelledby="current-stage-title">
            <p>YOU ARE HERE</p>
            <h2 id="current-stage-title">{model.currentStage.title}</h2>
            <span>{model.currentStage.description}</span>
            <strong>Current stage status: {model.currentStageStatus.replaceAll('_', ' ').toLowerCase()}</strong>
          </section>

          <ResponseJourney model={model} selectedStage={selectedStage} onSelect={setSelectedStage} />

          {model.currentAction ? (
            <section className="current-task-strip" aria-label="Current task">
              <div>
                <span>Currently working on</span>
                <strong>{model.currentAction.title}</strong>
              </div>
              <button type="button" className="button-secondary" onClick={() => setFocusedActionKey(model.currentAction?.key ?? null)}>Resume focused work</button>
            </section>
          ) : null}

          <section className="next-best-section" aria-labelledby="next-best-title">
            <div className="next-best-heading">
              <div>
                <h2 id="next-best-title">{model.currentAction ? 'Current task — finish or update it' : 'Next best action'}</h2>
                {upNextAction ? <p className="up-next">Up next: {upNextAction.title}</p> : null}
              </div>
              <button type="button" className="button-secondary" onClick={() => setActiveView('actions')}>Already done something? Record it</button>
            </div>
            {primaryAction ? <ActionCard item={primaryAction} prominent onSave={saveAction} onFocus={(item) => setFocusedActionKey(item.key)} /> : <p className="muted-panel">No deterministic action is currently outstanding. Review the incident status, record new information, or generate a status report.</p>}
          </section>

          <OpenItemsSummary model={model} />
          <BlockerResolutionPanel model={model} />
          <QuickFactPanel snapshot={snapshot} onAnswer={answerFact} priorityKeys={prioritizedFacts} />
          <IncidentSnapshotPanel model={model} />
          <TrainingExercisePanel snapshot={snapshot} onSaved={saved} />
          <ParallelWorkPanel model={model} />

          <section className="stage-inspector" aria-labelledby="stage-inspector-title">
            <div className="stage-inspector-heading">
              <div>
                <h2 id="stage-inspector-title">Inspect: {selected.definition.title}</h2>
                <p>{selected.definition.description}</p>
              </div>
              <StageStatusControl snapshot={snapshot} stage={selected.definition.id} onSetStatus={setStageStatus} />
            </div>
            {selectedOpen.length ? selectedOpen.slice(0, 2).map((item) => <ActionCard key={item.key} item={item} compact onSave={saveAction} onFocus={(action) => setFocusedActionKey(action.key)} />) : <p className="muted-panel">No open actions are currently shown for this area. If work has already been performed, use Actions to record it.</p>}
            {selectedOpen.length > 2 ? <p className="more-work-note">{selectedOpen.length - 2} additional open action{selectedOpen.length - 2 === 1 ? '' : 's'} intentionally hidden here. Use Actions when you need the full list.</p> : null}
            {selectedFinished.length ? <details className="finished-actions"><summary>Completed, deferred and inactive work in this area ({selectedFinished.length})</summary>{selectedFinished.map((item) => <ActionCard key={item.key} item={item} compact onSave={saveAction} />)}</details> : null}
            <OperationalRecords stage={selected.definition.id} snapshot={snapshot} evaluation={evaluation} onSaved={saved} />
          </section>
        </>
        )
      ) : null}

      {activeView === 'timeline' ? (
        <>
          <TimelineList entries={timeline} />
          <TimelineNotePanel snapshot={snapshot} onSaved={saved} />
        </>
      ) : null}

      {activeView === 'actions' ? (
        <section className="navigator-panel" aria-labelledby="actions-title">
          <h2 id="actions-title">Actions and rapid recording</h2>
          <p>Record work performed before opening CIRN, update active work, or mark uncertainty. Completed work immediately recalculates the Navigator.</p>
          <BulkWorkRecorder snapshot={snapshot} definitions={pack.actions} onSaved={saved} />
          <RapidActionRecorder snapshot={snapshot} onSave={saveAction} />
          <CorrectionPanel snapshot={snapshot} onSaved={saved} />
          <QuickFactPanel snapshot={snapshot} onAnswer={answerFact} priorityKeys={prioritizedFacts} />
          <h3>Outstanding work</h3>
          {model.outstandingActions.length ? model.outstandingActions.slice(0, 6).map((item) => <ActionCard key={item.key} item={item} onSave={saveAction} onFocus={(action) => { setFocusedActionKey(action.key); setActiveView('navigator'); }} />) : <p className="muted-panel">No outstanding deterministic actions are currently visible.</p>}
          {model.outstandingActions.length > 6 ? <details><summary>Show remaining outstanding work ({model.outstandingActions.length - 6})</summary>{model.outstandingActions.slice(6).map((item) => <ActionCard key={item.key} item={item} onSave={saveAction} />)}</details> : null}
          <details className="finished-actions"><summary>Completed and inactive work ({model.actions.length - model.outstandingActions.length})</summary>{model.actions.filter((item) => !model.outstandingActions.includes(item)).map((item) => <ActionCard key={item.key} item={item} onSave={saveAction} />)}</details>
        </section>
      ) : null}

      {activeView === 'report' ? (
        <section className="navigator-panel report-panel" aria-labelledby="report-title">
          <h2 id="report-title">Status report</h2>
          <p>The report is generated only from this session. Copying or printing is controlled by you; CIRN never emails, uploads, publishes or transmits it automatically.</p>
          <div className="action-buttons">
            <button type="button" onClick={generateReport}>Generate status report</button>
            <button type="button" className="button-secondary" disabled={!report} onClick={() => void copyReport(false).catch((error: Error) => setMessage(error.message))}>Copy Markdown</button>
            <button type="button" className="button-secondary" disabled={!report} onClick={() => void copyReport(true).catch((error: Error) => setMessage(error.message))}>Copy plain text</button>
            <button type="button" className="button-secondary" disabled={!report} onClick={() => window.print()}>Print</button>
          </div>
          {report ? (
            <>
              {reportGeneratedAt ? <p className="muted">Generated at {new Date(reportGeneratedAt).toLocaleString()}. Review and edit before copying if needed.</p> : null}
              <label className="report-editor">Editable report text<textarea value={report} onChange={(event) => setReport(event.target.value)} rows={18} /></label>
              <pre data-testid="markdown-report">{report}</pre>
            </>
          ) : <p className="muted-panel">No report generated yet. Generate one whenever you need a current status summary.</p>}
        </section>
      ) : null}

      {activeView === 'methodology' ? <MethodologyPanel caseId={snapshot.incident.id} actions={pack.actions} /> : null}

      <div className="navigator-footer">
        {activeView !== 'report' ? <button type="button" onClick={generateReport}>Generate status report</button> : <span />}
        <Link className="link-button" to="/start">Start / session list</Link>
      </div>
      <p role="status" className="save-status">{message}</p>
    </main>
  );
}
