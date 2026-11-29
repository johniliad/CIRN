import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { ActionInstance, CaseSnapshot, Fact, ServiceTrack } from '@/domain/types';
import { actionStatusLabel, actionWorkArea, buildNavigatorModel, buildTimeline, CORE_FACT_QUESTIONS, NAVIGATOR_STAGES, type FactAnswer, type NavigatorActionItem, type NavigatorStageId, type NavigatorStageStatus } from '@/navigator/model';
import { loadBundledPack } from '@/packs';
import { renderMarkdownReport } from '@/reports/render';
import { instantiateAction } from '@/rules/instances';
import type { EvaluationResult } from '@/rules/engine';
import { makeCaseService } from '@/services/caseService';
import { loadLocalJournalEvents } from '@/storage/cases';
import { SystemClock } from '@/time/clock';
import { exerciseClock } from '@/training/session';
import { ActionCard, type ActionUpdateInput } from '@/ui/components/ActionCard';
import { DeadlineList } from '@/ui/components/DeadlineList';
import { IncidentSnapshotPanel, MethodologyPanel, OpenItemsSummary, ParallelWorkPanel, QuickFactPanel, ResponseJourney, StageStatusControl, TimelineList, factAnswerLabel } from '@/ui/components/NavigatorPanels';
import { CommunicationRecorder, CorrectiveActionRecorder, DecisionRecorder, EvidenceRecorder } from '@/ui/components/WorkflowForms';
import { appendEntity, entityBase } from '@/ui/journal';

const pack = loadBundledPack();
type CaseView = 'navigator' | 'timeline' | 'actions' | 'report' | 'methodology';

function actionResultText(input: ActionUpdateInput): string {
  return [
    input.outcome,
    input.note ? `Note: ${input.note}` : '',
    input.evidenceReference ? `Reference: ${input.evidenceReference}` : '',
    input.performedBy ? `Performed by: ${input.performedBy}` : ''
  ].filter(Boolean).join('\n');
}

function completionState(outcome: string): ActionInstance['state'] {
  return outcome === 'Partially done' ? 'IN_PROGRESS' : outcome === 'Could not complete' ? 'BLOCKED' : outcome === 'Not applicable' ? 'NOT_APPLICABLE' : 'COMPLETED';
}

function localTimeInput(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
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
    setSaving(true);
    setMessage('');
    try {
      const existing = snapshot.actionInstances.find((candidate) => candidate.actionDefinitionId === definition.id) ?? null;
      const item: NavigatorActionItem = {
        key: existing?.occurrenceKey ?? `manual:${definition.id}`,
        actionDefinitionId: definition.id,
        title: definition.title,
        stage: actionWorkArea(definition),
        state: existing?.state ?? 'PROPOSED',
        statusLabel: actionStatusLabel(existing?.state ?? 'PROPOSED'),
        urgency: definition.urgency,
        ownerRole: definition.ownerRole,
        why: 'Recorded manually by the responder.',
        expectedOutcome: definition.completionChecks[0] ?? 'A recorded operational result.',
        steps: definition.steps,
        preconditions: [],
        evidenceRequirements: definition.evidenceKinds,
        instance: existing,
        recommendation: null,
        staleReason: null
      };
      await onSave(item, {
        state: completionState(outcome),
        outcome,
        note,
        evidenceReference,
        performedAt: performedAt ? new Date(performedAt).toISOString() : null,
        performedBy,
        blockedReason: outcome === 'Could not complete' ? blockedReason : '',
        reviewAt: null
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
      <p>Use this when work was performed before opening CIRN or outside the current recommendation list. You can record partial completion, failure, uncertainty or not-applicable work.</p>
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

function ServiceRecoveryPanel({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: (next: CaseSnapshot) => void }): React.JSX.Element {
  const [serviceName, setServiceName] = useState('');
  const [trackId, setTrackId] = useState('');
  const [trackState, setTrackState] = useState<ServiceTrack['state']>('RECOVERY_IN_PROGRESS');
  const [acceptanceNote, setAcceptanceNote] = useState('');
  const [message, setMessage] = useState('');

  async function addServiceTrack(): Promise<void> {
    if (!serviceName.trim()) return;
    const base = entityBase(snapshot);
    const serviceTrack: ServiceTrack = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: snapshot.incident.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, serviceName: serviceName.trim(), serviceReference: null, criticality: 'UNKNOWN', state: 'IDENTIFIED', containmentPosition: 'Not yet assessed.', restorationBasis: 'Not yet assessed.', identityTrustAssessment: 'Unknown.', functionalCheckResult: 'Not tested.', securityControlCheckResult: 'Not tested.', reconciliationResult: 'Not assessed.', monitoringOwnerActorId: null, technicalAcceptanceDecisionId: null, businessAcceptanceDecisionId: null, residualRisk: 'Unknown.', rollbackPlan: 'Not defined.', escalationTriggers: []
    };
    const next = await appendEntity(snapshot, { eventType: 'SERVICE_TRACK_UPSERTED', key: 'serviceTrack', entity: serviceTrack });
    onSaved(next);
    setServiceName('');
    setMessage(`Service ${serviceTrack.serviceName} added.`);
  }

  async function updateServiceTrack(): Promise<void> {
    const track = snapshot.serviceTracks.find((candidate) => candidate.id === trackId);
    if (!track) return;
    const nextTrack: ServiceTrack = { ...track, state: trackState, functionalCheckResult: acceptanceNote || track.functionalCheckResult, securityControlCheckResult: acceptanceNote || track.securityControlCheckResult, reconciliationResult: acceptanceNote || track.reconciliationResult, updatedAt: new Date().toISOString() };
    const next = await appendEntity(snapshot, { eventType: 'SERVICE_TRACK_UPSERTED', key: 'serviceTrack', entity: nextTrack });
    onSaved(next);
    setMessage(`Service ${track.serviceName} updated to ${trackState.replaceAll('_', ' ')}.`);
  }

  return (
    <div className="operational-records">
      <div className="form-grid">
        <label>Service name<input value={serviceName} onChange={(event) => setServiceName(event.target.value)} placeholder="Identity, email, customer portal" /></label>
        <button type="button" disabled={!serviceName.trim()} onClick={() => void addServiceTrack().catch((error: Error) => setMessage(error.message))}>Add service</button>
      </div>
      {snapshot.serviceTracks.length ? (
        <div className="quick-update">
          <label>Service<select data-testid="service-select" value={trackId} onChange={(event) => setTrackId(event.target.value)}><option value="">Select service</option>{snapshot.serviceTracks.map((track) => <option key={track.id} value={track.id}>{track.serviceName}</option>)}</select></label>
          <label>Recovery state<select value={trackState} onChange={(event) => setTrackState(event.target.value as ServiceTrack['state'])}><option value="RECOVERY_IN_PROGRESS">Recovery in progress</option><option value="MONITORING">Monitoring</option><option value="ACCEPTED">Accepted</option><option value="HANDED_OVER">Handed over</option><option value="CONTAINED">Contained</option><option value="NOT_APPLICABLE">Not applicable</option></select></label>
          <label>Validation evidence<input value={acceptanceNote} onChange={(event) => setAcceptanceNote(event.target.value)} placeholder="Functional, security and reconciliation checks" /></label>
          <button type="button" disabled={!trackId} onClick={() => void updateServiceTrack().catch((error: Error) => setMessage(error.message))}>Save recovery state</button>
        </div>
      ) : null}
      {snapshot.serviceTracks.length ? <ul className="compact-list">{snapshot.serviceTracks.map((track) => <li key={track.id}>{track.serviceName}: {track.state.replaceAll('_', ' ').toLowerCase()}</li>)}</ul> : null}
      <p role="status">{message}</p>
    </div>
  );
}

function OperationalRecords({ stage, snapshot, evaluation, onSaved }: { stage: NavigatorStageId; snapshot: CaseSnapshot; evaluation: EvaluationResult | null; onSaved: (next: CaseSnapshot) => void }): React.JSX.Element {
  return (
    <div className="operational-details">
      {stage === 'recognize' ? (
        <details><summary>Record declaration or dismissal</summary><DecisionRecorder snapshot={snapshot} kind="DECLARATION" title="Declare or dismiss the incident" help="A declaration starts coordinated response. If this is a false positive, record why instead of silently abandoning the case." onSaved={onSaved} /></details>
      ) : null}
      {stage === 'triage' ? (
        <>
          <details><summary>Record stakeholder communication</summary><CommunicationRecorder snapshot={snapshot} onSaved={onSaved} /></details>
          <details><summary>Regulatory clocks and worksheet</summary><DeadlineList clocks={evaluation?.clocks ?? []} zone="UTC" /><p><Link to={`/case/${snapshot.incident.id}/legal`}>Open detailed regulatory worksheet</Link></p></details>
        </>
      ) : null}
      {stage === 'understand' ? (
        <>
          <details><summary>Register evidence preservation</summary><EvidenceRecorder snapshot={snapshot} onSaved={onSaved} /></details>
          {snapshot.evidence.length ? <ul className="compact-list">{snapshot.evidence.map((item) => <li key={item.id}>{item.title} — {item.preservationStatus.replaceAll('_', ' ').toLowerCase()}</li>)}</ul> : null}
        </>
      ) : null}
      {stage === 'contain' ? (
        <details><summary>Record containment authority</summary><DecisionRecorder snapshot={snapshot} kind="CONTAINMENT_AUTHORIZATION" title="Authorize containment" help="Containment can disrupt operations or destroy evidence. Record authority, trade-offs and when the decision must be reviewed." onSaved={onSaved} /></details>
      ) : null}
      {stage === 'eradicate' ? (
        <details><summary>Record eradication basis</summary><DecisionRecorder snapshot={snapshot} kind="OTHER" title="Record eradication basis" help="Document why the team believes attacker access, malware, malicious configuration or another root cause has been removed — or what remains uncertain." onSaved={onSaved} /></details>
      ) : null}
      {stage === 'recover' ? <ServiceRecoveryPanel snapshot={snapshot} onSaved={onSaved} /> : null}
      {stage === 'learn' ? (
        <>
          <details><summary>Create improvement action</summary><CorrectiveActionRecorder snapshot={snapshot} onSaved={onSaved} /></details>
          <details><summary>Record closure decision</summary><DecisionRecorder snapshot={snapshot} kind="CLOSURE" title="Record closure decision" help="Closure should be an accountable decision after recovery acceptance, evidence handling and review obligations are understood." onSaved={onSaved} /></details>
        </>
      ) : null}
    </div>
  );
}

export function IncidentPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const [snapshot, setSnapshot] = useState<CaseSnapshot | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [events, setEvents] = useState<Awaited<ReturnType<typeof loadLocalJournalEvents>>>([]);
  const [message, setMessage] = useState('');
  const [activeView, setActiveView] = useState<CaseView>('navigator');
  const [selectedStage, setSelectedStage] = useState<NavigatorStageId>('recognize');
  const [report, setReport] = useState('');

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
    const now = new Date().toISOString();
    const base = entityBase(snapshot, now);
    const definition = item.recommendation?.actionDefinition ?? pack.actions.find((action) => action.id === item.actionDefinitionId) ?? null;
    const source = item.instance ?? (definition ? instantiateAction(definition, item.recommendation?.scopeId ?? snapshot.incident.id, 'default', now, snapshot.incident.id, snapshot.incident.caseMode) : null);
    if (!source) throw new Error('No action instance is available to update.');
    const performedAt = input.performedAt ?? now;
    const result = actionResultText(input);
    const blockedText = input.blockedReason ? `${input.blockedReason}${input.note ? `: ${input.note}` : ''}` : input.note || null;
    const nextInstance: ActionInstance = {
      ...source,
      state: input.state,
      ownerActorId: base.actor.id,
      startedAt: ['READY', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED'].includes(input.state) ? source.startedAt ?? performedAt : source.startedAt,
      completedAt: input.state === 'COMPLETED' ? performedAt : null,
      completionResult: result || source.completionResult,
      completionEvidenceIds: source.completionEvidenceIds,
      deferredReason: input.state === 'BLOCKED' || input.state === 'DEFERRED' ? blockedText : null,
      deferredReviewAt: input.state === 'DEFERRED' ? input.reviewAt : null,
      revalidationReason: input.state === 'REVALIDATION_REQUIRED' ? input.note || input.outcome : null,
      updatedAt: now
    };
    const next = await appendEntity(snapshot, { eventType: 'ACTION_INSTANCE_UPSERTED', key: 'actionInstance', entity: nextInstance });
    saved(next);
  }

  async function answerFact(key: string, answer: FactAnswer): Promise<void> {
    if (!snapshot) return;
    const now = new Date().toISOString();
    const base = entityBase(snapshot, now);
    const question = CORE_FACT_QUESTIONS.find((item) => item.key === key);
    const factValue = answer === 'unknown' ? null : answer === 'false' ? false : true;
    const fact: Fact = {
      id: base.id, schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, key, value: factValue, unit: null,
      status: answer === 'unknown' ? 'UNKNOWN' : answer === 'suspected' ? 'ASSERTED' : answer === 'false' ? 'REFUTED' : 'CONFIRMED',
      scopeId: null, observation: `${question?.label ?? key}: ${factAnswerLabel(answer)}.`, source: 'CIRN operator', evidenceIds: [],
      confidence: answer === 'unknown' ? 'UNKNOWN' : answer === 'suspected' ? 'LOW' : 'MEDIUM',
      observedAt: now, recordedAt: now, authorActorId: base.actor.id, expiresAt: null, recheckAt: null, revision: 1, supersededByFactId: null
    };
    const next = await appendEntity(snapshot, { eventType: 'FACT_RECORDED', key: 'fact', entity: fact });
    saved(next);
  }

  async function setStageStatus(stage: NavigatorStageId, status: NavigatorStageStatus): Promise<void> {
    if (!snapshot) return;
    const now = new Date().toISOString();
    const base = entityBase(snapshot, now);
    const fact: Fact = {
      id: base.id, schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, key: `navigator.stage.${stage}.status`, value: status, unit: null, status: 'CONFIRMED', scopeId: null,
      observation: `Responder explicitly marked ${stage} as ${status.replaceAll('_', ' ').toLowerCase()}.`, source: 'CIRN operator', evidenceIds: [], confidence: 'HIGH',
      observedAt: now, recordedAt: now, authorActorId: base.actor.id, expiresAt: null, recheckAt: null, revision: 1, supersededByFactId: null
    };
    const next = await appendEntity(snapshot, { eventType: 'FACT_RECORDED', key: 'fact', entity: fact });
    saved(next);
  }

  const model = useMemo(() => snapshot ? buildNavigatorModel(snapshot, evaluation, pack.actions) : null, [snapshot, evaluation]);
  const timeline = useMemo(() => snapshot ? buildTimeline(snapshot, events, pack.actions) : [], [snapshot, events]);

  function generateReport(): void {
    if (!snapshot || !model) return;
    setReport(renderMarkdownReport(snapshot, evaluation, model, pack.actions, timeline));
    setActiveView('report');
  }

  async function copyReport(): Promise<void> {
    if (!report) return;
    await navigator.clipboard.writeText(report);
    setMessage('Status report copied to clipboard. CIRN did not transmit it anywhere.');
  }

  if (!snapshot || !model) {
    return <main className="cirn-main"><h1>Session incident unavailable</h1><p role="status">{message || 'The incident is not present in this browser tab session. Session-only data cannot be opened in a new tab or after the session ends.'}</p><p><Link to="/start">Return to start</Link></p></main>;
  }

  const selected = model.stages.find((stage) => stage.definition.id === selectedStage) ?? model.stages[0]!;
  const selectedActions = model.actions.filter((item) => item.stage === selected.definition.id);
  const selectedOpen = selectedActions.filter((item) => !['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED', 'DEFERRED'].includes(item.state));
  const selectedFinished = selectedActions.filter((item) => !selectedOpen.includes(item));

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

      <p className="session-strip"><strong>Session-only:</strong> incident data exists only in this browser tab session. Generate and copy or print a status report before ending the session if retention is required.</p>

      <nav className="case-nav" aria-label="Incident workspace">
        {(['navigator', 'timeline', 'actions', 'report', 'methodology'] as const).map((view) => <button type="button" key={view} className={activeView === view ? 'current' : ''} onClick={() => setActiveView(view)}>{view === 'report' ? 'Status Report' : view[0]!.toUpperCase() + view.slice(1)}</button>)}
      </nav>

      {activeView === 'navigator' ? (
        <>
          <section className="you-are-here" aria-labelledby="current-stage-title">
            <p>YOU ARE HERE</p>
            <h2 id="current-stage-title">{model.currentStage.title}</h2>
            <span>{model.currentStage.description}</span>
            <strong>Current stage status: {model.currentStageStatus.replaceAll('_', ' ').toLowerCase()}</strong>
          </section>

          <ResponseJourney model={model} selectedStage={selectedStage} onSelect={setSelectedStage} />

          <section className="next-best-section" aria-labelledby="next-best-title">
            <div className="next-best-heading">
              <h2 id="next-best-title">Next best action</h2>
              <button type="button" className="button-secondary" onClick={() => setActiveView('actions')}>Already done something? Record it</button>
            </div>
            {model.nextBestAction ? <ActionCard item={model.nextBestAction} prominent onSave={saveAction} /> : <p className="muted-panel">No deterministic action is currently outstanding. Review the incident status, record new information, or generate a status report.</p>}
          </section>

          <OpenItemsSummary model={model} />

          <section className="stage-inspector" aria-labelledby="stage-inspector-title">
            <div className="stage-inspector-heading">
              <div>
                <h2 id="stage-inspector-title">Inspect: {selected.definition.title}</h2>
                <p>{selected.definition.description}</p>
              </div>
              <StageStatusControl snapshot={snapshot} stage={selected.definition.id} onSetStatus={setStageStatus} />
            </div>
            {selectedOpen.length ? selectedOpen.slice(0, 4).map((item) => <ActionCard key={item.key} item={item} onSave={saveAction} />) : <p className="muted-panel">No open actions are currently shown for this area. If work has already been performed, use Actions to record it.</p>}
            {selectedOpen.length > 4 ? <p>{selectedOpen.length - 4} additional open action{selectedOpen.length - 4 === 1 ? '' : 's'} available in Actions.</p> : null}
            {selectedFinished.length ? <details className="finished-actions"><summary>Completed, deferred and inactive work in this area ({selectedFinished.length})</summary>{selectedFinished.map((item) => <ActionCard key={item.key} item={item} onSave={saveAction} />)}</details> : null}
            <OperationalRecords stage={selected.definition.id} snapshot={snapshot} evaluation={evaluation} onSaved={saved} />
          </section>

          <QuickFactPanel snapshot={snapshot} onAnswer={answerFact} />
          <IncidentSnapshotPanel model={model} />
          <ParallelWorkPanel model={model} />
        </>
      ) : null}

      {activeView === 'timeline' ? <TimelineList entries={timeline} /> : null}

      {activeView === 'actions' ? (
        <section className="navigator-panel" aria-labelledby="actions-title">
          <h2 id="actions-title">Actions and rapid recording</h2>
          <p>Record work performed before opening CIRN, update active work, or mark uncertainty. Completed work immediately recalculates the Navigator.</p>
          <RapidActionRecorder snapshot={snapshot} onSave={saveAction} />
          <QuickFactPanel snapshot={snapshot} onAnswer={answerFact} />
          <h3>Outstanding work</h3>
          {model.outstandingActions.length ? model.outstandingActions.slice(0, 6).map((item) => <ActionCard key={item.key} item={item} onSave={saveAction} />) : <p className="muted-panel">No outstanding deterministic actions are currently visible.</p>}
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
            <button type="button" className="button-secondary" disabled={!report} onClick={() => void copyReport().catch((error: Error) => setMessage(error.message))}>Copy report</button>
            <button type="button" className="button-secondary" disabled={!report} onClick={() => window.print()}>Print</button>
          </div>
          {report ? <pre data-testid="markdown-report">{report}</pre> : <p className="muted-panel">No report generated yet. Generate one whenever you need a current status summary.</p>}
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
