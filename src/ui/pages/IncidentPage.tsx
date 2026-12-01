import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import type { CaseSnapshot, Fact } from '@/domain/types';
import { actionFactInputKeys, actionStatusLabel, actionWorkArea, buildNavigatorModel, buildTimeline, CORE_FACT_QUESTIONS, factLabel, incidentLifecycleLabel, latestFact, NAVIGATOR_STAGES, type FactAnswer, type NavigatorActionItem, type NavigatorModel, type NavigatorStageId, type NavigatorStageStatus } from '@/navigator/model';
import { loadBundledPack } from '@/packs';
import { renderMarkdownReport } from '@/reports/render';
import { evaluate as evaluateCase, type EvaluationResult } from '@/rules/engine';
import { makeCaseService } from '@/services/caseService';
import { recordActionUpdate } from '@/services/actionUpdates';
import { loadLocalJournalEvents } from '@/storage/cases';
import { SystemClock } from '@/time/clock';
import { exerciseClock } from '@/training/session';
import { ActionCard, completionState, type ActionUpdateInput } from '@/ui/components/ActionCard';
import { BulkWorkRecorder } from '@/ui/components/BulkWorkRecorder';
import { TaskQueue } from '@/ui/components/TaskQueue';
import { EmbeddedFactAssessment, IncidentSnapshotPanel, MethodologyPanel, OpenItemsSummary, ParallelWorkPanel, QuickFactPanel, ResponseJourney, StageStatusControl, TimelineList, factAnswerLabel } from '@/ui/components/NavigatorPanels';
import { BlockerResolutionPanel, ClosureLearningPanel, CommunicationsPanel, CorrectionPanel, EvidencePanel, IncidentImpactEditor, RegulatorySummaryPanel, ServiceRecoveryPanel, TeamHandoverPanel, TimelineNotePanel, TrainingExercisePanel } from '@/ui/components/OperationalPanels';
import { DecisionRecorder } from '@/ui/components/WorkflowForms';
import { appendEntity } from '@/ui/journal';
import { makeFact } from '@/ui/facts';
import { guidanceForAction } from '@/navigator/guidance';

const pack = loadBundledPack();
const CASE_VIEWS = ['navigator', 'timeline', 'actions', 'report', 'methodology'] as const;
const CASE_VIEW_ORDER = ['navigator', 'actions', 'timeline', 'report', 'methodology'] as const;
const CASE_VIEW_LABELS: Record<CaseView, string> = {
  navigator: 'Navigator',
  actions: 'Record',
  timeline: 'Timeline',
  report: 'Status Report',
  methodology: 'Reference'
};
type CaseView = typeof CASE_VIEWS[number];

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

function NavigatorOrientation({ model, decisionCount }: { readonly model: NonNullable<ReturnType<typeof buildNavigatorModel>>; readonly decisionCount: number }): React.JSX.Element {
  const currentIndex = NAVIGATOR_STAGES.findIndex((stage) => stage.id === model.currentStage.id);
  return (
    <section className="navigator-orientation" aria-labelledby="orientation-title" data-testid="navigator-orientation">
      <div className="orientation-summary">
        <p className="orientation-kicker" id="orientation-title">Current position</p>
        <strong>{currentIndex + 1} of {NAVIGATOR_STAGES.length} · {model.currentStage.title}</strong>
        <span>{model.currentStageStatus.replaceAll('_', ' ').toLowerCase()}</span>
      </div>
      <dl className="orientation-counts" aria-label="Open work summary">
        <div><dt>open</dt><dd>{model.openCount}</dd></div>
        <div><dt>blocked</dt><dd>{model.blockedCount}</dd></div>
        <div><dt>decisions</dt><dd>{decisionCount}</dd></div>
      </dl>
      <ol className="journey-strip" aria-label="Response journey summary">
        {model.stages.map((stage, index) => (
          <li key={stage.definition.id} className={`journey-strip-step ${stage.definition.id === model.currentStage.id ? 'current' : ''} ${stage.status === 'COMPLETE' ? 'complete' : ''}`} aria-current={stage.definition.id === model.currentStage.id ? 'step' : undefined}>
            <span className="journey-strip-index">{stage.status === 'COMPLETE' ? '✓' : index + 1}</span>
            <span>{stage.definition.shortTitle}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function NeedsAttentionPanel({ model }: { readonly model: NonNullable<ReturnType<typeof buildNavigatorModel>> }): React.JSX.Element | null {
  const items = model.parallelWork.filter((item) => item.attention).slice(0, 3);
  if (!items.length) return null;
  return (
    <section className="attention-queue" aria-labelledby="attention-queue-title" data-testid="attention-queue">
      <h2 id="attention-queue-title">Needs attention</h2>
      <ul>
        {items.map((item) => <li key={item.id}><strong>{item.title}</strong><span>{item.status}</span><p>{item.detail}</p></li>)}
      </ul>
    </section>
  );
}

function declarationDivergence(snapshot: CaseSnapshot, model: NavigatorModel): boolean {
  return snapshot.incident.status === 'TRIAGE' && ['contain', 'eradicate', 'recover'].includes(model.currentStage.id);
}

function priorityQuestionKeys(evaluation: EvaluationResult | null, snapshot: CaseSnapshot, model: NavigatorModel): readonly string[] {
  const coreKeys = new Set<string>(CORE_FACT_QUESTIONS.map((question) => question.key));
  const answeredKeys = new Set(snapshot.facts.filter((fact) => ['CONFIRMED', 'REFUTED'].includes(fact.status)).map((fact) => fact.key));
  const candidates = CORE_FACT_QUESTIONS.map((question) => question.key).filter((key) => !answeredKeys.has(key));
  const candidateSet = new Set<string>(candidates);
  const terminal = new Set(['COMPLETED', 'WAIVED', 'NOT_APPLICABLE', 'CANCELLED']);
  const isOpen = (actionId: string): boolean => model.actions.some((item) => item.actionDefinitionId === actionId && !terminal.has(item.state));
  const scores = new Map<string, number>();
  const add = (key: string, score: number): void => {
    if (coreKeys.has(key) && candidateSet.has(key)) scores.set(key, (scores.get(key) ?? 0) + score);
  };

  for (const question of evaluation?.questions ?? []) {
    for (const path of question.factPaths) add(path.replace(/^facts\./, ''), 100);
  }
  for (const key of evaluation?.severity.unknownInputs ?? []) add(key, 24);

  add('safetyConsequenceCredible', 28);
  add('criticalServiceAffected', 22);
  add('controlPlaneCompromised', 18);
  add('relevantLogsNearExpiry', 16);
  add('possibleSignificantIncident', 14);
  if (isOpen('D02')) add('safetyConsequenceCredible', 40);
  if (isOpen('D09')) add('relevantLogsNearExpiry', 36);
  if (isOpen('D12')) add('criticalServiceAffected', 28);
  if (isOpen('D08')) add('possibleSignificantIncident', 24);
  if (isOpen('D03')) add('leadAssigned', 10);
  if (model.currentStage.id === 'recover') add('recoveryRequested', 50);
  if (model.currentStage.id === 'learn') add('closureRequested', 50);
  const primaryAction = model.currentAction ?? model.nextBestAction;
  for (const key of actionFactInputKeys(primaryAction?.actionDefinitionId)) add(key, 80);

  const order = new Map(CORE_FACT_QUESTIONS.map((question, index) => [question.key, index]));
  return candidates
    .filter((key) => (scores.get(key) ?? 0) > 0)
    .toSorted((left, right) => (scores.get(right) ?? 0) - (scores.get(left) ?? 0) || (order.get(left) ?? 99) - (order.get(right) ?? 99));
}

function recommendationSignature(evaluation: EvaluationResult | null): string {
  return (evaluation?.recommendations ?? []).slice(0, 5).map((recommendation) => recommendation.occurrenceKey).join('|');
}

function describeAnswerConsequence(beforeEvaluation: EvaluationResult | null, afterEvaluation: EvaluationResult, beforePrimaryKey: string | null, afterPrimaryKey: string | null, factKey?: string, answer?: FactAnswer): string {
  const consequences: string[] = [];
  const beforeClocks = new Map((beforeEvaluation?.clocks ?? []).map((clock) => [clock.clockId, clock]));
  const legalChanged = afterEvaluation.clocks.length !== (beforeEvaluation?.clocks.length ?? 0) || afterEvaluation.clocks.some((clock) => {
    const before = beforeClocks.get(clock.clockId);
    return !before || before.currentState !== clock.currentState || before.reviewRequired !== clock.reviewRequired;
  });
  if (legalChanged || (factKey === 'personalDataExposureCredible' && answer !== 'false')) consequences.push('legal/regulatory review indicated');

  const beforeSeverity = beforeEvaluation?.severity.severity;
  if (beforeSeverity && beforeSeverity !== afterEvaluation.severity.severity) {
    consequences.push(`severity affected: ${beforeSeverity.toLowerCase()} → ${afterEvaluation.severity.severity.toLowerCase()}`);
  }

  const beforeRecommendations = new Set((beforeEvaluation?.recommendations ?? []).map((recommendation) => recommendation.occurrenceKey));
  const unlocked = afterEvaluation.recommendations.filter((recommendation) => !beforeRecommendations.has(recommendation.occurrenceKey));
  if (unlocked.length > 0) consequences.push(`${unlocked.length} new work item${unlocked.length === 1 ? '' : 's'} unlocked`);

  if (beforePrimaryKey !== afterPrimaryKey || recommendationSignature(beforeEvaluation) !== recommendationSignature(afterEvaluation)) {
    consequences.push('existing work reprioritized');
  }

  return consequences.length ? `Assessment recorded: ${consequences.join('; ')}.` : 'Assessment recorded: no immediate plan change.';
}

function withCompletionUncertainty(snapshot: CaseSnapshot, item: NavigatorActionItem, input: ActionUpdateInput): ActionUpdateInput {
  if (input.state !== 'COMPLETED') return input;
  const explicitUnknowns = actionFactInputKeys(item.actionDefinitionId)
    .map((key) => ({ key, fact: latestFact(snapshot, key) }))
    .filter(({ fact }) => fact && (fact.status === 'UNKNOWN' || fact.value === null))
    .map(({ key }) => factLabel(key).toLowerCase());
  if (!explicitUnknowns.length || input.explicitUncertainties?.length) return input;
  return { ...input, explicitUncertainties: explicitUnknowns };
}

function markdownToPlain(markdown: string): string {
  return markdown
    .replace(/^> ?/gm, '')
    .replace(/^#{1,6} /gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/^- /gm, '• ');
}

function inlineMarkdown(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, '$1');
}

function ReportPreview({ markdown }: { readonly markdown: string }): React.JSX.Element {
  const blocks: React.JSX.Element[] = [];
  let listItems: string[] = [];
  const flushList = (): void => {
    if (!listItems.length) return;
    const items = listItems;
    blocks.push(<ul key={`list-${blocks.length}`}>{items.map((item, index) => <li key={`${index}-${item.slice(0, 24)}`}>{inlineMarkdown(item)}</li>)}</ul>);
    listItems = [];
  };
  markdown.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      return;
    }
    if (trimmed.startsWith('- ')) {
      listItems.push(trimmed.slice(2));
      return;
    }
    flushList();
    if (trimmed.startsWith('> ')) blocks.push(<p className="report-warning" key={`quote-${blocks.length}`}>{inlineMarkdown(trimmed.slice(2))}</p>);
    else if (trimmed.startsWith('# ')) blocks.push(<h3 key={`h1-${blocks.length}`}>{inlineMarkdown(trimmed.slice(2))}</h3>);
    else if (trimmed.startsWith('## ')) blocks.push(<h4 key={`h2-${blocks.length}`}>{inlineMarkdown(trimmed.slice(3))}</h4>);
    else if (trimmed.startsWith('### ')) blocks.push(<h5 key={`h3-${blocks.length}`}>{inlineMarkdown(trimmed.slice(4))}</h5>);
    else blocks.push(<p key={`p-${blocks.length}`}>{inlineMarkdown(trimmed)}</p>);
  });
  flushList();
  return <div className="report-preview" data-testid="markdown-report">{blocks}</div>;
}

export function IncidentPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const [snapshot, setSnapshot] = useState<CaseSnapshot | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [events, setEvents] = useState<Awaited<ReturnType<typeof loadLocalJournalEvents>>>([]);
  const [message, setMessage] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const viewParam = searchParams.get('view');
  const activeView: CaseView = CASE_VIEWS.includes(viewParam as CaseView) ? viewParam as CaseView : 'navigator';
  const [selectedStage, setSelectedStage] = useState<NavigatorStageId>('recognize');
  const [report, setReport] = useState('');
  const [reportGeneratedAt, setReportGeneratedAt] = useState<string | null>(null);
  const [reportMode, setReportMode] = useState<'preview' | 'edit'>('preview');
  const [answerFeedback, setAnswerFeedback] = useState('');

  function setActiveView(view: CaseView): void {
    const next = new URLSearchParams(searchParams);
    if (view === 'navigator') next.delete('view');
    else next.set('view', view);
    setSearchParams(next);
  }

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
    const next = await recordActionUpdate(snapshot, item, withCompletionUncertainty(snapshot, item, input), pack.actions);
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
    const beforePrimaryKey = model ? (model.currentAction ?? model.nextBestAction)?.key ?? null : null;
    const next = await appendEntity(snapshot, { eventType: 'FACT_RECORDED', key: 'fact', entity: fact });
    const clock = next.incident.caseMode === 'TRAINING' ? exerciseClock : new SystemClock();
    const nextEvaluation = evaluateCase(next, pack, undefined, clock);
    const nextModel = buildNavigatorModel(next, nextEvaluation, pack.actions);
    const afterPrimaryKey = (nextModel.currentAction ?? nextModel.nextBestAction)?.key ?? null;
    setAnswerFeedback(describeAnswerConsequence(evaluation, nextEvaluation, beforePrimaryKey, afterPrimaryKey, key, answer));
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
    setReportMode('preview');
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
  const currentStageIndex = NAVIGATOR_STAGES.findIndex((stage) => stage.id === model.currentStage.id);
  const selectedActions = model.actions.filter((item) => item.stage === selected.definition.id);
  const selectedOpen = selectedActions.filter((item) => !['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED', 'DEFERRED'].includes(item.state));
  const selectedFinished = selectedActions.filter((item) => !selectedOpen.includes(item));
  const primaryAction = model.currentAction ?? model.nextBestAction;
  const upcomingActions = model.outstandingActions.filter((item) => item.key !== primaryAction?.key);
  const prioritizedFacts = priorityQuestionKeys(evaluation, snapshot, model);
  const embeddedFactKeys = primaryAction ? actionFactInputKeys(primaryAction.actionDefinitionId).filter((key) => prioritizedFacts.includes(key)) : [];
  const sidebarFactKeys = prioritizedFacts.filter((key) => !embeddedFactKeys.includes(key));
  const meaningfulWork = snapshot.actionInstances.length + snapshot.facts.length + snapshot.decisions.length;
  const reportStale = reportGeneratedAt !== null && Date.parse(snapshot.incident.updatedAt) > Date.parse(reportGeneratedAt);
  const showDeclarationWarning = declarationDivergence(snapshot, model);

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
          <div aria-describedby="activation-state-note"><dt>Activation state</dt><dd>{incidentLifecycleLabel(snapshot.incident.status)}</dd></div>
          <div><dt>Severity</dt><dd>{model.severity.toString().toLowerCase()}</dd></div>
          <div><dt>Confidence</dt><dd>{model.severityConfidence.toLowerCase()}</dd></div>
          <div><dt>Updated</dt><dd>{new Date(snapshot.incident.updatedAt).toLocaleTimeString()}</dd></div>
        </dl>
        <p className="activation-state-caption" id="activation-state-note">Activation state is the formal incident lifecycle; it may differ from the current response area.</p>
      </header>

      {showDeclarationWarning ? (
        <section className="activation-warning" aria-labelledby="activation-warning-title" data-testid="activation-warning">
          <div>
            <strong id="activation-warning-title">{model.currentStage.title} work is underway, but the incident is not formally declared active.</strong>
            <p>Operational work can legitimately begin before formal activation. Record the incident declaration if coordinated response is underway, or correct the operational record if this work was recorded prematurely.</p>
          </div>
          <details className="activation-declaration">
            <summary>Record incident declaration</summary>
            <DecisionRecorder snapshot={snapshot} kind="DECLARATION" title="Declare the incident" help="A declaration starts coordinated response and activates the incident when the required triage conditions are met." onSaved={saved} />
          </details>
        </section>
      ) : null}

      <NavigatorOrientation model={model} decisionCount={prioritizedFacts.length} />

      <p className="session-strip"><strong>Session-only:</strong> copy or print a report before closing this tab. {reportStale ? 'Recorded work is newer than the current report.' : meaningfulWork > 1 && !reportGeneratedAt ? 'Recorded work does not have a fresh report yet.' : 'CIRN cannot recover the session later.'} <button type="button" className="button-muted" onClick={generateReport}>{reportStale ? 'Refresh report' : 'Prepare report'}</button></p>

      <nav className="case-nav" aria-label="Incident workspace">
        {CASE_VIEW_ORDER.map((view) => <button type="button" key={view} className={activeView === view ? 'current' : ''} aria-current={activeView === view ? 'page' : undefined} onClick={() => setActiveView(view)}>{CASE_VIEW_LABELS[view]}</button>)}
      </nav>

      {activeView === 'navigator' ? (
        <>
          <div className="command-layout">
            <div className="command-main">
              <section className="next-best-section command-panel" aria-labelledby="next-best-title">
                <div className="next-best-heading command-heading">
                  <div>
                    <p className="command-kicker">Now</p>
                    <h2 id="next-best-title">{model.currentAction ? 'Continue current task' : 'Do this now'}</h2>
                    <p className="command-context"><span className="response-area-label">Current response area</span><strong>{model.currentStage.title}</strong><span className="response-area-count">{currentStageIndex + 1} of {NAVIGATOR_STAGES.length}</span></p>
                  </div>
                </div>
                {answerFeedback ? <p className="answer-consequence" role="status">{answerFeedback}</p> : null}
                {primaryAction ? <ActionCard item={primaryAction} prominent assessment={<EmbeddedFactAssessment snapshot={snapshot} onAnswer={answerFact} questionKeys={embeddedFactKeys} />} onSave={saveAction} /> : <p className="muted-panel">No deterministic action is currently outstanding. Review the incident status, record new information, or generate a status report.</p>}
              </section>
              <BlockerResolutionPanel model={model} />
            </div>

            <aside className="command-side" aria-label="Upcoming response work and plan-affecting decisions">
              <section className="upcoming-panel" aria-labelledby="upcoming-title">
                <div className="section-heading-row">
                  <div>
                    <h2 id="upcoming-title">Up next</h2>
                    <p>The next few tasks after the current one.</p>
                  </div>
                </div>
                <TaskQueue items={upcomingActions.slice(0, 3)} emptyMessage="No further deterministic work is currently queued." />
                {upcomingActions.length > 3 ? (
                  <details className="more-upcoming">
                    <summary>Show remaining queued work ({upcomingActions.length - 3})</summary>
                    <TaskQueue items={upcomingActions.slice(3)} numbered={false} />
                  </details>
                ) : null}
              </section>
              <QuickFactPanel snapshot={snapshot} onAnswer={answerFact} priorityKeys={sidebarFactKeys} visibleCount={1} excludeKeys={embeddedFactKeys} title="Plan-affecting unknowns" />
              <NeedsAttentionPanel model={model} />
            </aside>
          </div>

          <details className="secondary-navigation" data-testid="journey-details">
            <summary>Response journey, stage detail and specialist tools</summary>
            <p className="muted">Open this only when you need the DAIR journey, stage controls or specialist records. It is not required to complete the current task.</p>
            <OpenItemsSummary model={model} />
            <ResponseJourney model={model} selectedStage={selectedStage} onSelect={setSelectedStage} />

          <section className="stage-inspector" aria-labelledby="stage-inspector-title">
            <div className="stage-inspector-heading">
              <div>
                <h2 id="stage-inspector-title">Inspect: {selected.definition.title}</h2>
                <p>{selected.definition.description}</p>
              </div>
              <StageStatusControl snapshot={snapshot} stage={selected.definition.id} onSetStatus={setStageStatus} />
            </div>
            <TaskQueue items={selectedOpen.slice(0, 4)} emptyMessage="No open actions are currently shown for this area. If work has already been performed, use Record to record it." />
            {selectedOpen.length > 4 ? (
              <details className="more-upcoming">
                <summary>Show remaining open work in this area ({selectedOpen.length - 4})</summary>
                <TaskQueue items={selectedOpen.slice(4)} numbered={false} />
              </details>
            ) : null}
            {selectedFinished.length ? <details className="finished-actions"><summary>Completed, deferred and inactive work in this area ({selectedFinished.length})</summary><TaskQueue items={selectedFinished} numbered={false} /></details> : null}
            <details className="operational-records">
              <summary>Operational records and specialist tools for {selected.definition.title}</summary>
              <p className="muted">These tools are intentionally secondary to the current task queue. Open them when you need role, evidence, communication, recovery, legal or closure records.</p>
              <OperationalRecords stage={selected.definition.id} snapshot={snapshot} evaluation={evaluation} onSaved={saved} />
            </details>
          </section>
          </details>

          <details className="secondary-navigation" data-testid="context-details">
            <summary>Incident context, parallel work and exercise controls</summary>
            <p className="muted">Background information stays available without competing with the current task.</p>
            <IncidentSnapshotPanel model={model} />
            <TrainingExercisePanel snapshot={snapshot} onSaved={saved} />
            <ParallelWorkPanel model={model} />
          </details>
        </>
      ) : null}

      {activeView === 'timeline' ? (
        <>
          <TimelineList entries={timeline} />
          <TimelineNotePanel snapshot={snapshot} onSaved={saved} />
        </>
      ) : null}

      {activeView === 'actions' ? (
        <section className="navigator-panel" aria-labelledby="actions-title">
          <h2 id="actions-title">Record and correct work</h2>
          <p>Record work performed before opening CIRN, update active work, or correct earlier information. Completed work immediately recalculates the Navigator.</p>
          <BulkWorkRecorder snapshot={snapshot} definitions={pack.actions} onSaved={saved} />
          <RapidActionRecorder snapshot={snapshot} onSave={saveAction} />
          <CorrectionPanel snapshot={snapshot} onSaved={saved} />
          <QuickFactPanel snapshot={snapshot} onAnswer={answerFact} priorityKeys={prioritizedFacts} visibleCount={3} showAllWhenNoPriority />
          <h3>Outstanding work queue</h3>
          <p className="muted">Compact rows intentionally omit instructions and forms. Execute the current task in Navigator, or use rapid recording above for work already performed.</p>
          <TaskQueue items={model.outstandingActions.slice(0, 8)} emptyMessage="No outstanding deterministic actions are currently visible." />
          {model.outstandingActions.length > 8 ? (
            <details className="more-upcoming">
              <summary>Show remaining outstanding work ({model.outstandingActions.length - 8})</summary>
              <TaskQueue items={model.outstandingActions.slice(8)} numbered={false} />
            </details>
          ) : null}
          <details className="finished-actions"><summary>Completed and inactive work ({model.actions.length - model.outstandingActions.length})</summary><TaskQueue items={model.actions.filter((item) => !model.outstandingActions.includes(item))} numbered={false} /></details>
        </section>
      ) : null}

      {activeView === 'report' ? (
        <section className="navigator-panel report-panel" aria-labelledby="report-title">
          <h2 id="report-title">Status report</h2>
          <p>The report is generated only from this session. Copying or printing is controlled by you; CIRN never emails, uploads, publishes or transmits it automatically.</p>
          <div className="action-buttons">
            <button type="button" onClick={generateReport}>{report ? 'Regenerate status report' : 'Generate status report'}</button>
            <button type="button" className="button-secondary" disabled={!report} onClick={() => void copyReport(false).catch((error: Error) => setMessage(error.message))}>Copy Markdown</button>
            <button type="button" className="button-secondary" disabled={!report} onClick={() => void copyReport(true).catch((error: Error) => setMessage(error.message))}>Copy plain text</button>
            <button type="button" className="button-secondary" disabled={!report} onClick={() => window.print()}>Print</button>
          </div>
          {report ? (
            <>
              {reportGeneratedAt ? <p className="muted">Generated at {new Date(reportGeneratedAt).toLocaleString()}. Review before copying; use edit mode only when the wording itself needs correction.</p> : null}
              {reportStale ? <p className="report-warning" role="status">New incident work was recorded after this report was generated. Regenerate before using it as a handoff.</p> : null}
              <div className="report-mode" role="group" aria-label="Report display mode">
                <button type="button" className={reportMode === 'preview' ? 'button-secondary report-mode-current' : 'button-secondary'} onClick={() => setReportMode('preview')}>Preview</button>
                <button type="button" className={reportMode === 'edit' ? 'button-secondary report-mode-current' : 'button-secondary'} onClick={() => setReportMode('edit')}>Edit text</button>
              </div>
              {reportMode === 'edit' ? (
                <label className="report-editor">Editable report text<textarea value={report} onChange={(event) => setReport(event.target.value)} rows={18} /></label>
              ) : <ReportPreview markdown={report} />}
              <section className="session-handoff-checklist" aria-labelledby="session-handoff-title">
                <h3 id="session-handoff-title">Before closing this tab</h3>
                <ul>
                  <li>Copy or print this report into the organization’s authorized records system.</li>
                  <li>Confirm evidence references, decisions and open questions are preserved externally.</li>
                  <li>Confirm the receiving person or system for any remaining incident work.</li>
                </ul>
              </section>
            </>
          ) : <p className="muted-panel">No report generated yet. Generate one whenever you need a current status summary.</p>}
        </section>
      ) : null}

      {activeView === 'methodology' ? <MethodologyPanel caseId={snapshot.incident.id} actions={pack.actions} /> : null}

      <div className="navigator-footer">
        {activeView !== 'report' ? <button type="button" className="button-secondary" onClick={() => setActiveView('report')}>Open status report</button> : <span />}
        <Link className="link-button" to="/start">Start / session list</Link>
      </div>
      <p role="status" className="save-status">{message}</p>
    </main>
  );
}
