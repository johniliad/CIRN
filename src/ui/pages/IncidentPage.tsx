import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { Phase } from '@/domain/enums';
import type { ActionInstance, CaseSnapshot, ServiceTrack } from '@/domain/types';
import { loadBundledPack } from '@/packs';
import { renderMarkdownReport } from '@/reports/render';
import type { EvaluationResult } from '@/rules/engine';
import { makeCaseService } from '@/services/caseService';
import { SystemClock } from '@/time/clock';
import { exerciseClock } from '@/training/session';
import { appendEntity, entityBase } from '@/ui/journal';
import { DeadlineList } from '@/ui/components/DeadlineList';
import { CommunicationRecorder, CorrectiveActionRecorder, DecisionRecorder, EvidenceRecorder, FactRecorder } from '@/ui/components/WorkflowForms';

type StepId = 'detect' | 'analyze' | 'coordinate' | 'contain' | 'eradicate' | 'recover' | 'learn';

type WorkflowStep = {
  readonly id: StepId;
  readonly title: string;
  readonly shortTitle: string;
  readonly framework: string;
  readonly outcome: string;
  readonly actions: readonly string[];
};

const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    id: 'detect', title: '1. Detect and declare', shortTitle: 'Detect', framework: 'NIST CSF Detect; CISSP detection and triage',
    outcome: 'Confirm whether the adverse event is an incident, appoint the incident lead, and estimate initial criticality and urgency.',
    actions: ['Correlate the initial signal with other available sources.', 'Declare, dismiss, or continue investigating explicitly.', 'Assign the incident coordinator and start the activity log.']
  },
  {
    id: 'analyze', title: '2. Analyze scope and preserve evidence', shortTitle: 'Analyze', framework: 'NIST Detect adverse-event analysis; CISSP response documentation',
    outcome: 'Estimate magnitude, affected assets, users, data and services while preserving evidence before it expires or is altered.',
    actions: ['Look for indicators on known and potential targets.', 'Record facts as confirmed, ruled out, or unknown.', 'Preserve volatile evidence and maintain chain-of-custody references.']
  },
  {
    id: 'coordinate', title: '3. Coordinate and report', shortTitle: 'Coordinate', framework: 'NIST Respond communication; CISSP continuous reporting',
    outcome: 'Keep internal and external stakeholders aligned, and identify regulatory or contractual notification duties early.',
    actions: ['Use approved out-of-band channels.', 'Separate facts from uncertainty in every update.', 'Track legal, regulatory, customer, supplier and leadership notifications.']
  },
  {
    id: 'contain', title: '4. Contain the incident', shortTitle: 'Contain', framework: 'NIST Respond mitigation; CISSP mitigation',
    outcome: 'Stop expansion and reduce immediate harm using pre-authorized, evidence-aware containment actions.',
    actions: ['Select containment appropriate to the incident type.', 'Record authority, business impact, evidence impact and review time.', 'Consider short-term containment separately from permanent correction.']
  },
  {
    id: 'eradicate', title: '5. Eradicate the cause', shortTitle: 'Eradicate', framework: 'NIST Respond mitigation; CISSP remediation',
    outcome: 'Remove attacker access, malware, vulnerable configurations or other root causes before restoration.',
    actions: ['Verify persistence mechanisms and exposed credentials are addressed.', 'Do not rebuild or reconnect assets before eradication evidence exists.', 'Record residual uncertainty explicitly.']
  },
  {
    id: 'recover', title: '6. Recover and validate services', shortTitle: 'Recover', framework: 'NIST Recover; CISSP recovery',
    outcome: 'Restore services in priority order, verify integrity and security, monitor them, and communicate recovery progress.',
    actions: ['Validate restoration assets before use.', 'Confirm functional, security and reconciliation checks with system owners.', 'Declare service recovery only after acceptance criteria are met.']
  },
  {
    id: 'learn', title: '7. Learn, remediate and close', shortTitle: 'Learn', framework: 'NIST continuous improvement; CISSP remediation and lessons learned',
    outcome: 'Convert lessons into owned corrective actions, complete documentation, and close only after acceptance and review.',
    actions: ['Document what went well and what must change.', 'Assign measurable corrective actions.', 'Prepare the final report and follow the approved manual records-transfer procedure.']
  }
];

const DETECTION_CHOICES = [
  { key: 'possibleSignificantIncident', label: 'Is this potentially a significant security incident?' },
  { key: 'leadAssigned', label: 'Has an incident lead or coordinator been assigned?' },
  { key: 'criticalServiceAffected', label: 'Is a critical service affected?' },
  { key: 'safetyConsequenceCredible', label: 'Could there be a safety consequence?' }
] as const;

const ANALYSIS_CHOICES = [
  { key: 'relevantEvidenceIdentified', label: 'Has relevant evidence been identified?' },
  { key: 'relevantLogsNearExpiry', label: 'Are relevant logs or volatile data close to expiry?' },
  { key: 'personalDataExposureCredible', label: 'Is personal-data exposure credible?' },
  { key: 'controlPlaneCompromised', label: 'Is identity, management, or control-plane compromise suspected?' },
  { key: 'deadlineAnchorMissingOrDisputed', label: 'Is a reporting deadline anchor missing or disputed?' }
] as const;

const CONTAINMENT_CHOICES = [
  { key: 'confirmedNewAffectedService', label: 'Has a newly affected service been confirmed?' },
  { key: 'criticalServiceAffected', label: 'Does containment affect a critical service?' },
  { key: 'controlPlaneCompromised', label: 'Must containment assume control-plane compromise?' },
  { key: 'activeHoldIntersectsEvidenceScope', label: 'Does a legal or evidence hold affect containment?' }
] as const;

function latestFact(snapshot: CaseSnapshot, key: string) {
  return [...snapshot.facts].reverse().find((fact) => fact.key === key);
}

function hasTrueFact(snapshot: CaseSnapshot, key: string): boolean {
  return latestFact(snapshot, key)?.value === true;
}

function stepComplete(snapshot: CaseSnapshot, step: StepId): boolean {
  if (step === 'detect') return Boolean(snapshot.incident.declaredAt || snapshot.decisions.some((decision) => decision.kind === 'DECLARATION') || hasTrueFact(snapshot, 'leadAssigned'));
  if (step === 'analyze') return snapshot.evidence.length > 0 || hasTrueFact(snapshot, 'relevantEvidenceIdentified');
  if (step === 'coordinate') return snapshot.communications.length > 0 || snapshot.submissions.length > 0;
  if (step === 'contain') return snapshot.decisions.some((decision) => decision.kind === 'CONTAINMENT_AUTHORIZATION') || snapshot.serviceTracks.some((track) => ['CONTAINED', 'ERADICATION_IN_PROGRESS', 'RECOVERY_IN_PROGRESS', 'MONITORING', 'ACCEPTED', 'HANDED_OVER'].includes(track.state));
  if (step === 'eradicate') return snapshot.serviceTracks.some((track) => ['RECOVERY_IN_PROGRESS', 'MONITORING', 'ACCEPTED', 'HANDED_OVER'].includes(track.state));
  if (step === 'recover') return snapshot.serviceTracks.some((track) => ['MONITORING', 'ACCEPTED', 'HANDED_OVER'].includes(track.state));
  return snapshot.correctiveActions.length > 0 || snapshot.decisions.some((decision) => decision.kind === 'CLOSURE');
}

function recommendationsFor(evaluation: EvaluationResult | null, phases: readonly Phase[]) {
  const seen = new Set<string>();
  return (evaluation?.topRecommendations ?? []).filter((item) => {
    if (!phases.includes(item.actionDefinition.phase) || seen.has(item.actionDefinition.id) || ['COMPLETED', 'NOT_APPLICABLE', 'WAIVED', 'CANCELLED'].includes(item.state)) return false;
    seen.add(item.actionDefinition.id);
    return true;
  }).slice(0, 3);
}

function recommendationReason(item: EvaluationResult['topRecommendations'][number]): string {
  if (item.preconditions.length > 0) return 'Before starting, confirm the prerequisite actions and authority for this step.';
  if (item.explanation.unknownPaths.length > 0) return 'Recommended while key facts remain uncertain; answer the assessment questions before treating the situation as settled.';
  return 'Recommended from the currently recorded facts and incident state.';
}

function RecommendationList({ snapshot, evaluation, phases, empty, onSaved }: { snapshot: CaseSnapshot; evaluation: EvaluationResult | null; phases: readonly Phase[]; empty: string; onSaved: (next: CaseSnapshot) => void }): React.JSX.Element {
  const [message, setMessage] = useState('');
  const items = recommendationsFor(evaluation, phases);

  async function complete(item: EvaluationResult['topRecommendations'][number]): Promise<void> {
    const now = new Date().toISOString();
    const base = entityBase(snapshot, now);
    const existing = snapshot.actionInstances.find((candidate) => candidate.occurrenceKey === item.occurrenceKey);
    const actionInstance: ActionInstance = {
      id: existing?.id ?? base.id,
      schemaVersion: 1,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      caseMode: snapshot.incident.caseMode,
      provenance: base.provenance,
      caseId: snapshot.incident.id,
      actionDefinitionId: item.actionDefinition.id,
      scopeId: item.scopeId,
      occurrenceKey: item.occurrenceKey,
      packVersion: item.actionDefinition.version,
      state: 'COMPLETED',
      ownerActorId: base.actor.id,
      proposedAt: existing?.proposedAt ?? now,
      startedAt: existing?.startedAt ?? now,
      completedAt: now,
      completionResult: 'Marked complete by the incident commander in the guided workflow.',
      completionEvidenceIds: [],
      completionDecisionId: null,
      deferredReason: null,
      deferredReviewAt: null,
      waiverDecisionId: null,
      revalidationReason: null
    };
    const next = await appendEntity(snapshot, { eventType: 'ACTION_INSTANCE_UPSERTED', key: 'actionInstance', entity: actionInstance });
    onSaved(next);
    setMessage(`${item.actionDefinition.title} marked complete.`);
  }

  if (!items.length) return <><p className="muted-panel">{empty}</p><p role="status">{message}</p></>;
  return <section className="recommendation-list" aria-label="Recommended next actions">
    <h3>Recommended next actions</h3>
    {items.map((item) => (
      <article className="recommendation-simple" key={item.id}>
        <div className="recommendation-heading">
          <h4>{item.actionDefinition.title}</h4>
          <span className={`urgency urgency-${item.urgency.toLowerCase()}`}>{item.urgency.toLowerCase()}</span>
        </div>
        <p>{recommendationReason(item)}</p>
        {item.completionProof[0] ? <p className="recommendation-output"><strong>Expected result:</strong> {item.completionProof[0]}</p> : null}
        {item.preconditions.length ? <p className="warning">{item.preconditions.join(' ')}</p> : null}
        <details>
          <summary>How to complete this action</summary>
          <ol>{item.actionDefinition.steps.slice(0, 4).map((step) => <li key={step}>{step}</li>)}</ol>
        </details>
        <button type="button" className="button-secondary" disabled={item.state === 'BLOCKED'} onClick={() => void complete(item).catch((error: Error) => setMessage(error.message))}>Mark completed</button>
      </article>
    ))}
    <p role="status">{message}</p>
  </section>;
}

function StepPanel({ step }: { step: WorkflowStep }): React.JSX.Element {
  return <header className="step-intro">
    <p className="cirn-eyebrow">{step.framework}</p>
    <h2>{step.title}</h2>
    <p className="cirn-lead">{step.outcome}</p>
    <ul className="step-checklist">{step.actions.map((action) => <li key={action}>{action}</li>)}</ul>
  </header>;
}

export function IncidentPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const [snapshot, setSnapshot] = useState<CaseSnapshot | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [message, setMessage] = useState('');
  const [activeStep, setActiveStep] = useState<StepId>('detect');
  const [report, setReport] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [trackId, setTrackId] = useState('');
  const [trackState, setTrackState] = useState<ServiceTrack['state']>('RECOVERY_IN_PROGRESS');
  const [acceptanceNote, setAcceptanceNote] = useState('');

  async function refresh(caseId: string): Promise<void> {
    const service = makeCaseService(loadBundledPack());
    const loaded = await service.load(caseId);
    const clock = loaded.incident.caseMode === 'TRAINING' ? exerciseClock : new SystemClock();
    const evaluated = await service.evaluate(caseId, clock);
    setSnapshot(loaded);
    setEvaluation(evaluated);
  }

  useEffect(() => {
    if (id) void refresh(id).catch((error: Error) => setMessage(error.message));
  }, [id]);

  function saved(next: CaseSnapshot): void {
    setSnapshot(next);
    void refresh(next.incident.id).catch((error: Error) => setMessage(error.message));
  }

  async function addServiceTrack(): Promise<void> {
    if (!snapshot || !serviceName.trim()) return;
    const base = entityBase(snapshot);
    const serviceTrack: ServiceTrack = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: snapshot.incident.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, serviceName: serviceName.trim(), serviceReference: null, criticality: 'UNKNOWN', state: 'IDENTIFIED', containmentPosition: 'Not yet assessed.', restorationBasis: 'Not yet assessed.', identityTrustAssessment: 'Unknown.', functionalCheckResult: 'Not tested.', securityControlCheckResult: 'Not tested.', reconciliationResult: 'Not assessed.', monitoringOwnerActorId: null, technicalAcceptanceDecisionId: null, businessAcceptanceDecisionId: null, residualRisk: 'Unknown.', rollbackPlan: 'Not defined.', escalationTriggers: []
    };
    const next = await appendEntity(snapshot, { eventType: 'SERVICE_TRACK_UPSERTED', key: 'serviceTrack', entity: serviceTrack });
    saved(next);
    setServiceName('');
    setMessage(`Service ${serviceTrack.serviceName} added to recovery tracking.`);
  }

  async function updateServiceTrack(): Promise<void> {
    if (!snapshot || !trackId) return;
    const track = snapshot.serviceTracks.find((candidate) => candidate.id === trackId);
    if (!track) return;
    const nextTrack: ServiceTrack = { ...track, state: trackState, functionalCheckResult: acceptanceNote || track.functionalCheckResult, securityControlCheckResult: acceptanceNote || track.securityControlCheckResult, reconciliationResult: acceptanceNote || track.reconciliationResult, updatedAt: new Date().toISOString() };
    const next = await appendEntity(snapshot, { eventType: 'SERVICE_TRACK_UPSERTED', key: 'serviceTrack', entity: nextTrack });
    saved(next);
    setMessage(`Service ${track.serviceName} updated to ${trackState.replaceAll('_', ' ')}.`);
  }

  const completion = useMemo(() => Object.fromEntries(WORKFLOW_STEPS.map((step) => [step.id, snapshot ? stepComplete(snapshot, step.id) : false])) as Record<StepId, boolean>, [snapshot]);
  const active = WORKFLOW_STEPS.find((step) => step.id === activeStep) ?? WORKFLOW_STEPS[0]!;
  const activeIndex = WORKFLOW_STEPS.findIndex((step) => step.id === activeStep);
  const closureGaps = snapshot ? [
    ...(!snapshot.decisions.some((decision) => decision.kind === 'CLOSURE') ? ['An accountable closure decision is not recorded.'] : []),
    ...(snapshot.serviceTracks.some((track) => !['ACCEPTED', 'HANDED_OVER', 'NOT_APPLICABLE'].includes(track.state)) ? ['One or more services have not reached accepted recovery or been marked not applicable.'] : []),
    ...(snapshot.evidence.some((item) => item.volatileDataRisk && item.preservationStatus !== 'INDEPENDENTLY_VERIFIED') ? ['Volatile evidence lacks independent verification.'] : [])
  ] : [];

  if (!snapshot) {
    return <main className="cirn-main"><h1>Session incident unavailable</h1><p role="status">{message || 'The incident is not present in this browser tab session. Session-only data cannot be opened in a new tab or after the session ends.'}</p><p><Link to="/start">Return to start</Link></p></main>;
  }

  return (
    <main className="cirn-main case-workflow" aria-labelledby="case-title">
      {snapshot.incident.caseMode === 'TRAINING' ? <p className="training-banner">TRAINING — SYNTHETIC DATA</p> : null}
      <div className="case-summary">
        <div>
          <p className="cirn-eyebrow">Session-only incident · revision {snapshot.incident.revision}</p>
          <h1 id="case-title">{snapshot.incident.title}</h1>
          <p className="cirn-lead">{snapshot.incident.shortObservation}</p>
        </div>
        <aside className="session-note" aria-label="Session storage notice">
          <strong>Session-only workspace</strong>
          <span>Data remains only as plaintext session state in this browser tab. Export or copy required records before ending the session.</span>
        </aside>
      </div>

      <div className="workflow-layout">
        <nav className="workflow-nav" aria-label="Incident response steps">
          {WORKFLOW_STEPS.map((step, index) => (
            <button type="button" key={step.id} className={`workflow-step-button ${step.id === activeStep ? 'current' : ''}`} onClick={() => setActiveStep(step.id)}>
              <span className="step-number">{index + 1}</span>
              <span>{step.shortTitle}</span>
              <small>{completion[step.id] ? 'activity recorded' : index === 0 ? 'start here' : 'pending'}</small>
            </button>
          ))}
        </nav>

        <section className="workflow-content" aria-live="polite">
          <StepPanel step={active} />

          {activeStep === 'detect' ? <>
            <div className="two-column">
              <section className="card"><h3>Answer the first triage questions</h3><FactRecorder snapshot={snapshot} choices={DETECTION_CHOICES} onSaved={saved} /></section>
              <section className="card"><DecisionRecorder snapshot={snapshot} kind="DECLARATION" title="Declare or dismiss the incident" help="A declaration starts coordinated response. If this is a false positive, record why instead of silently abandoning the case." onSaved={saved} /></section>
            </div>
            <RecommendationList snapshot={snapshot} evaluation={evaluation} phases={['DETECTION']} empty="No detection-specific recommendation is currently eligible. Answer the triage questions to refine guidance." onSaved={saved} />
          </> : null}

          {activeStep === 'analyze' ? <>
            <div className="two-column">
              <section className="card"><h3>Assess scope and uncertainty</h3><FactRecorder snapshot={snapshot} choices={ANALYSIS_CHOICES} onSaved={saved} /></section>
              <section className="card"><EvidenceRecorder snapshot={snapshot} onSaved={saved} /></section>
            </div>
            <section className="card"><h3>Evidence register</h3>{snapshot.evidence.length ? <ul>{snapshot.evidence.map((item) => <li key={item.id}>{item.title} — {item.preservationStatus.replaceAll('_', ' ')} at {item.externalLocationReference}</li>)}</ul> : <p>No evidence references recorded yet.</p>}</section>
            <RecommendationList snapshot={snapshot} evaluation={evaluation} phases={['DETECTION', 'EVIDENCE_RETENTION']} empty="No analysis-specific recommendation is currently eligible." onSaved={saved} />
          </> : null}

          {activeStep === 'coordinate' ? <>
            <div className="two-column">
              <section className="card"><CommunicationRecorder snapshot={snapshot} onSaved={saved} /></section>
              <section className="card"><h3>Regulatory clocks</h3><DeadlineList clocks={evaluation?.clocks ?? []} zone="UTC" /><p><Link to={`/case/${id}/legal`}>Open detailed regulatory worksheet</Link></p></section>
            </div>
            <section className="card"><h3>Communication register</h3>{snapshot.communications.length ? <ul>{snapshot.communications.map((item) => <li key={item.id}>{item.audience} — {item.purpose}; {item.deliveryStatus.replaceAll('_', ' ')}</li>)}</ul> : <p>No stakeholder communication has been recorded yet.</p>}</section>
          </> : null}

          {activeStep === 'contain' ? <>
            <div className="two-column">
              <section className="card"><DecisionRecorder snapshot={snapshot} kind="CONTAINMENT_AUTHORIZATION" title="Authorize containment" help="Containment can disrupt operations or destroy evidence. Record authority, trade-offs and when the decision must be reviewed." onSaved={saved} /></section>
              <section className="card"><h3>Containment considerations</h3><FactRecorder snapshot={snapshot} choices={CONTAINMENT_CHOICES} onSaved={saved} /></section>
            </div>
            <RecommendationList snapshot={snapshot} evaluation={evaluation} phases={['CONTAINMENT']} empty="No containment recommendation is currently eligible. Confirm scope and affected services first." onSaved={saved} />
          </> : null}

          {activeStep === 'eradicate' ? <>
            <section className="card"><DecisionRecorder snapshot={snapshot} kind="OTHER" title="Record eradication basis" help="Document why the team believes attacker access, malware, malicious configuration or another root cause has been removed — or what remains uncertain." onSaved={saved} /></section>
            <RecommendationList snapshot={snapshot} evaluation={evaluation} phases={['ERADICATION', 'REMEDIATION']} empty="No eradication recommendation is currently eligible." onSaved={saved} />
          </> : null}

          {activeStep === 'recover' ? <>
            <div className="two-column">
              <section className="card"><h3>Add service</h3><label>Service name<input value={serviceName} onChange={(event) => setServiceName(event.target.value)} placeholder="Identity, email, file service, customer portal" /></label><button type="button" disabled={!serviceName.trim()} onClick={() => void addServiceTrack().catch((error: Error) => setMessage(error.message))}>Add service</button></section>
              <section className="card"><h3>Record validation</h3><label>Service<select data-testid="service-select" value={trackId} onChange={(event) => setTrackId(event.target.value)}><option value="">Select service</option>{snapshot.serviceTracks.map((track) => <option key={track.id} value={track.id}>{track.serviceName}</option>)}</select></label><label>Recovery state<select value={trackState} onChange={(event) => setTrackState(event.target.value as ServiceTrack['state'])}><option value="RECOVERY_IN_PROGRESS">Recovery in progress</option><option value="MONITORING">Monitoring</option><option value="ACCEPTED">Accepted</option><option value="HANDED_OVER">Handed over</option><option value="CONTAINED">Contained</option><option value="NOT_APPLICABLE">Not applicable</option></select></label><label>Functional, security and reconciliation evidence<input value={acceptanceNote} onChange={(event) => setAcceptanceNote(event.target.value)} /></label><button type="button" disabled={!trackId} onClick={() => void updateServiceTrack().catch((error: Error) => setMessage(error.message))}>Save recovery state</button></section>
            </div>
            <section className="card"><h3>Service recovery board</h3>{snapshot.serviceTracks.length ? <ul>{snapshot.serviceTracks.map((track) => <li key={track.id}>{track.serviceName}: {track.state.replaceAll('_', ' ')}</li>)}</ul> : <p>No services are being tracked yet.</p>}</section>
            <RecommendationList snapshot={snapshot} evaluation={evaluation} phases={['RECOVERY']} empty="No recovery recommendation is currently eligible." onSaved={saved} />
          </> : null}

          {activeStep === 'learn' ? <>
            <div className="two-column">
              <section className="card"><CorrectiveActionRecorder snapshot={snapshot} onSaved={saved} /></section>
              <section className="card"><h3>Closure checklist</h3>{closureGaps.length ? <ul>{closureGaps.map((gap) => <li key={gap}>{gap}</li>)}</ul> : <p>Closure prerequisites are satisfied for reviewer decision.</p>}<DecisionRecorder snapshot={snapshot} kind="CLOSURE" title="Record closure decision" help="Closure should be an accountable decision after recovery acceptance, evidence handling and review obligations are understood." onSaved={saved} /></section>
            </div>
            <section className="card"><h3>Session report</h3><p>The report is rendered only in this tab. CIRN does not create an export, backup or restore-capable file.</p><button type="button" onClick={() => setReport(renderMarkdownReport(snapshot))}>Render markdown report</button>{report ? <pre data-testid="markdown-report">{report}</pre> : null}</section>
            <RecommendationList snapshot={snapshot} evaluation={evaluation} phases={['REMEDIATION', 'POST_INCIDENT_REVIEW', 'CLOSURE']} empty="No final-review recommendation is currently eligible." onSaved={saved} />
          </> : null}

          <div className="workflow-footer">
            <button type="button" disabled={activeIndex === 0} onClick={() => setActiveStep(WORKFLOW_STEPS[activeIndex - 1]?.id ?? 'detect')}>Previous step</button>
            <button type="button" disabled={activeIndex === WORKFLOW_STEPS.length - 1} onClick={() => setActiveStep(WORKFLOW_STEPS[activeIndex + 1]?.id ?? 'learn')}>Next step</button>
          </div>
          <p role="status">{message}</p>
        </section>
      </div>
    </main>
  );
}
