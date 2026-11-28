import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { newId } from '@/app/ids';
import { hashJournalEvent } from '@/crypto/hash';
import type { CaseJournalEvent, CaseSnapshot, Fact, ServiceTrack } from '@/domain/types';
import { loadBundledPack } from '@/packs';
import { renderMarkdownReport } from '@/reports/render';
import { makeCaseService } from '@/services/caseService';
import { loadLocalJournalEvents } from '@/storage/cases';
import { unlockedKey } from '@/storage/vault';
import { SystemClock } from '@/time/clock';
import { exerciseClock } from '@/training/session';
import type { EvaluationResult } from '@/rules/engine';
import { appendEntity } from '@/ui/journal';
import { DeadlineList } from '@/ui/components/DeadlineList';
import { DecisionForm } from '@/ui/components/DecisionForm';
import { ExportDialog } from '@/ui/components/ExportDialog';
import { PhaseBoard } from '@/ui/components/PhaseBoard';
import { RecommendationCard } from '@/ui/components/RecommendationCard';

const FACT_CHOICES = [
  'safetyConsequenceCredible',
  'leadAssigned',
  'relevantEvidenceIdentified',
  'relevantLogsNearExpiry',
  'personalDataExposureCredible',
  'possibleSignificantIncident',
  'criticalServiceAffected',
  'controlPlaneCompromised',
  'confirmedNewAffectedService',
  'recoveryRequested',
  'closureRequested',
  'activeHoldIntersectsEvidenceScope',
  'deadlineAnchorMissingOrDisputed'
] as const;

function factRecord(snapshot: CaseSnapshot, key: string, value: boolean | null, now: string): Fact {
  const actor = snapshot.actors[0];
  if (!actor) throw new Error('No local actor is available for fact attribution.');
  return {
    id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: actor.provenance,
    caseId: snapshot.incident.id, key, value, unit: null, status: value === null ? 'UNKNOWN' : 'CONFIRMED', scopeId: null,
    observation: `Operator recorded ${key} as ${value === null ? 'unknown' : String(value)}.`, source: 'CIRN operator', evidenceIds: [], confidence: value === null ? 'UNKNOWN' : 'MEDIUM',
    observedAt: now, recordedAt: now, authorActorId: actor.id, expiresAt: null, recheckAt: null, revision: 1, supersededByFactId: null
  };
}

export function IncidentPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState<CaseSnapshot | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [factKey, setFactKey] = useState<(typeof FACT_CHOICES)[number]>('leadAssigned');
  const [factValue, setFactValue] = useState<'true' | 'false' | 'unknown'>('true');
  const [message, setMessage] = useState('');
  const [report, setReport] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [trackId, setTrackId] = useState('');
  const [trackState, setTrackState] = useState('RECOVERY_IN_PROGRESS');
  const [acceptanceNote, setAcceptanceNote] = useState('');
  const key = unlockedKey(localStorage.getItem('cirn.currentVault') ?? '');

  async function refresh(caseId: string, cryptoKey: CryptoKey): Promise<void> {
    const service = makeCaseService(cryptoKey, loadBundledPack());
    const loaded = await service.load(caseId);
    const clock = loaded.incident.caseMode === 'TRAINING' ? exerciseClock : new SystemClock();
    const evaluated = await service.evaluate(caseId, clock);
    setSnapshot(loaded);
    setEvaluation(evaluated);
  }

  useEffect(() => {
    if (!key || !id) return;
    void refresh(id, key).catch((error: Error) => setMessage(error.message));
  }, [id, key]);

  async function recordFact(): Promise<void> {
    if (!key || !snapshot) return;
    const now = new Date().toISOString();
    const value = factValue === 'unknown' ? null : factValue === 'true';
    const fact = factRecord(snapshot, factKey, value, now);
    const journal = await loadLocalJournalEvents(snapshot.incident.id, key);
    const previous = journal.at(-1) ?? null;
    const actorId = snapshot.actors[0]?.id ?? snapshot.incident.reporterActorId;
    const unsigned: CaseJournalEvent = {
      id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: fact.provenance,
      caseId: snapshot.incident.id, sequence: journal.length, previousEventId: previous?.id ?? null, previousHash: previous?.hash ?? 'GENESIS', hash: '',
      eventType: 'FACT_RECORDED', actorId, occurredAt: now, recordedAt: now, supersedesEventId: null, payload: { fact }
    };
    const event = { ...unsigned, hash: await hashJournalEvent(unsigned.previousHash, unsigned) };
    const service = makeCaseService(key, loadBundledPack());
    await service.append(snapshot.incident.id, event, snapshot.incident.revision);
    await refresh(snapshot.incident.id, key);
    setMessage(`Fact ${factKey} recorded.`);
  }


  async function recordServiceTrack(): Promise<void> {
    if (!key || !snapshot || !serviceName.trim()) return;
    const now = new Date().toISOString();
    const actor = snapshot.actors[0];
    if (!actor) throw new Error('No local actor is available for service attribution.');
    const serviceTrack: ServiceTrack = {
      id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: actor.provenance,
      caseId: snapshot.incident.id, serviceName: serviceName.trim(), serviceReference: null, criticality: 'UNKNOWN', state: 'IDENTIFIED', containmentPosition: 'Not yet assessed.', restorationBasis: 'Not yet assessed.', identityTrustAssessment: 'Unknown.', functionalCheckResult: 'Not tested.', securityControlCheckResult: 'Not tested.', reconciliationResult: 'Not assessed.', monitoringOwnerActorId: null, technicalAcceptanceDecisionId: null, businessAcceptanceDecisionId: null, residualRisk: 'Unknown.', rollbackPlan: 'Not defined.', escalationTriggers: []
    };
    const journal = await loadLocalJournalEvents(snapshot.incident.id, key);
    const previous = journal.at(-1) ?? null;
    const unsigned: CaseJournalEvent = {
      id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: actor.provenance,
      caseId: snapshot.incident.id, sequence: journal.length, previousEventId: previous?.id ?? null, previousHash: previous?.hash ?? 'GENESIS', hash: '',
      eventType: 'SERVICE_TRACK_UPSERTED', actorId: actor.id, occurredAt: now, recordedAt: now, supersedesEventId: null, payload: { serviceTrack }
    };
    const event = { ...unsigned, hash: await hashJournalEvent(unsigned.previousHash, unsigned) };
    await makeCaseService(key, loadBundledPack()).append(snapshot.incident.id, event, snapshot.incident.revision);
    await refresh(snapshot.incident.id, key);
    setMessage(`Service track ${serviceName} recorded.`);
    setServiceName('');
  }

  async function updateServiceAcceptance(): Promise<void> {
    if (!key || !snapshot || !trackId) return;
    const track = snapshot.serviceTracks.find((candidate) => candidate.id === trackId);
    if (!track) return;
    const nextTrack: ServiceTrack = { ...track, state: trackState as ServiceTrack['state'], functionalCheckResult: acceptanceNote || track.functionalCheckResult, securityControlCheckResult: acceptanceNote || track.securityControlCheckResult, reconciliationResult: acceptanceNote || track.reconciliationResult, updatedAt: new Date().toISOString() };
    const next = await appendEntity(snapshot, key, { eventType: 'SERVICE_TRACK_UPSERTED', key: 'serviceTrack', entity: nextTrack });
    setSnapshot(next); await refresh(next.incident.id, key); setMessage(`Service ${track.serviceName} updated to ${trackState}.`);
  }

  const states = useMemo(() => Object.fromEntries((snapshot?.incident.phases ?? []).map((phase) => [phase.phase, phase.state])), [snapshot]);
  const closureGaps = snapshot ? [
    ...(!snapshot.decisions.some((decision) => decision.kind === 'CLOSURE') ? ['Accountable closure decision is not recorded.'] : []),
    ...(snapshot.serviceTracks.some((track) => !['ACCEPTED', 'HANDED_OVER', 'NOT_APPLICABLE'].includes(track.state)) ? ['One or more service tracks lack technical and business acceptance.'] : []),
    ...(snapshot.evidence.some((item) => item.volatileDataRisk && item.preservationStatus !== 'INDEPENDENTLY_VERIFIED') ? ['Volatile evidence lacks independent verification.'] : [])
  ] : [];
  if (!key) return <main className="cirn-main"><h1>Vault locked</h1><p>Unlock the local vault before opening incident data.</p></main>;
  if (!snapshot) return <main className="cirn-main"><h1>Loading incident</h1><p role="status">{message}</p></main>;
  return (
    <main className="cirn-main">
      {snapshot.incident.caseMode === 'TRAINING' ? <p className="training-banner">TRAINING — SYNTHETIC DATA</p> : null}
      <p className="cirn-eyebrow">{snapshot.incident.status} · revision {snapshot.incident.revision}</p>
      <h1>{snapshot.incident.title}</h1>
      <p className="cirn-lead">{snapshot.incident.shortObservation}</p>
      <nav className="case-nav" aria-label="Case operations"><Link to={`/case/${id}/evidence`}>Evidence</Link><Link to={`/case/${id}/legal`}>Legal</Link><Link to={`/case/${id}/review`}>Review</Link></nav>
      <PhaseBoard states={states as never} onSelect={(phase) => navigate(`/case/${id}/phase/${phase}`)} />
      <section className="card" aria-labelledby="facts-title">
        <h2 id="facts-title">Record confirmed incident fact</h2>
        <label>Fact<select data-testid="fact-key" value={factKey} onChange={(event) => setFactKey(event.target.value as typeof factKey)}>{FACT_CHOICES.map((choice) => <option key={choice} value={choice}>{choice}</option>)}</select></label>
        <label>Value<select data-testid="fact-value" value={factValue} onChange={(event) => setFactValue(event.target.value as typeof factValue)}><option value="true">Confirmed true</option><option value="false">Confirmed false</option><option value="unknown">Unknown / needs assessment</option></select></label>
        <button type="button" onClick={() => void recordFact().catch((error: Error) => setMessage(error.message))}>Record fact</button>
        <p role="status">{message}</p>
      </section>
      <section aria-labelledby="urgent-title">
        <h2 id="urgent-title">Seven most urgent recommended actions</h2>
        <div className="card-grid">{(evaluation?.topRecommendations ?? []).slice(0, 7).map((item) => <RecommendationCard key={item.id} item={item} onSelect={() => undefined} />)}</div>
        {!evaluation?.topRecommendations.length ? <p>No deterministic action is currently eligible. Record confirmed facts or answer critical questions.</p> : null}
      </section>
      <section aria-labelledby="clocks-title"><h2 id="clocks-title">Reporting and evidence clocks</h2><DeadlineList clocks={evaluation?.clocks ?? []} zone="UTC" /></section>
      <section className="card" aria-labelledby="recovery-title"><h2 id="recovery-title">Partial service recovery</h2><p>{snapshot.serviceTracks.length ? `${snapshot.serviceTracks.length} service tracks recorded.` : 'No service tracks yet. Recovery can proceed service by service without requiring whole-case closure.'}</p><label>Service name<input value={serviceName} onChange={(event) => setServiceName(event.target.value)} /></label><button type="button" disabled={!serviceName.trim()} onClick={() => void recordServiceTrack().catch((error: Error) => setMessage(error.message))}>Add service track</button><ul>{snapshot.serviceTracks.map((track) => <li key={track.id}>{track.serviceName}: {track.state}</li>)}</ul>
        <label>Service<select data-testid="service-select" value={trackId} onChange={(event) => setTrackId(event.target.value)}><option value="">Select service</option>{snapshot.serviceTracks.map((track) => <option key={track.id} value={track.id}>{track.serviceName}</option>)}</select></label>
        <label>Acceptance state<select value={trackState} onChange={(event) => setTrackState(event.target.value)}><option value="RECOVERY_IN_PROGRESS">Recovery in progress</option><option value="MONITORING">Monitoring</option><option value="ACCEPTED">Accepted</option><option value="HANDED_OVER">Handed over</option><option value="CONTAINED">Contained</option></select></label>
        <label>Functional/security/reconciliation evidence note<input value={acceptanceNote} onChange={(event) => setAcceptanceNote(event.target.value)} /></label>
        <button type="button" disabled={!trackId} onClick={() => void updateServiceAcceptance().catch((error: Error) => setMessage(error.message))}>Record recovery acceptance</button></section>
      <DecisionForm snapshot={snapshot} vaultKey={key} onSaved={(next) => { setSnapshot(next); void refresh(next.incident.id, key); }} />
      <section className="card" aria-labelledby="closure-title">
        <h2 id="closure-title">Closure gate</h2>
        {closureGaps.length ? <ul>{closureGaps.map((gap) => <li key={gap}>{gap}</li>)}</ul> : <p>Closure prerequisites are satisfied for reviewer decision.</p>}
        <button type="button" disabled={closureGaps.length > 0}>Request operational closure</button>
      </section>
      <section className="card" aria-labelledby="report-title">
        <h2 id="report-title">Local report</h2>
        <button type="button" onClick={() => setReport(renderMarkdownReport(snapshot))}>Render markdown report</button>
        {report ? <pre data-testid="markdown-report">{report}</pre> : null}
      </section>
      <ExportDialog caseId={id} />
    </main>
  );
}
