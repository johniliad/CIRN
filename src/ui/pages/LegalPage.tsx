import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { loadBundledPack } from '@/packs';
import { makeCaseService } from '@/services/caseService';
import { unlockedKey } from '@/storage/vault';
import { SystemClock } from '@/time/clock';
import type { EvaluationResult } from '@/rules/engine';
import { DeadlineList } from '@/ui/components/DeadlineList';
import { loadLocalCase } from '@/storage/cases';
import type { CaseSnapshot, TimestampFact } from '@/domain/types';
import type { EntityContext, LegalProfile, SubmissionRecord } from '@/domain/legalTypes';
import { legalPackByKey, loadObligationDefinitions } from '@/legal/packs';
import { profileFromEvaluation } from '@/legal/applicability';
import { appendEntity, entityBase } from '@/ui/journal';
import { newId } from '@/app/ids';

export function LegalPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const [snapshot, setSnapshot] = useState<CaseSnapshot | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [message, setMessage] = useState('');
  const [entityName, setEntityName] = useState('');
  const [countries, setCountries] = useState('GR');
  const [sectors, setSectors] = useState('');
  const [profileKey, setProfileKey] = useState('NIS2');
  const [trigger, setTrigger] = useState<LegalProfile['incidentTriggerStatus']>('POSSIBLE');
  const [anchorAt, setAnchorAt] = useState('');
  const [anchorSemantic, setAnchorSemantic] = useState('detection_time');
  const [anchorRationale, setAnchorRationale] = useState('');
  const [obligationId, setObligationId] = useState('');
  const [version, setVersion] = useState('1');
  const [submittedAt, setSubmittedAt] = useState('');
  const [receipt, setReceipt] = useState('');
  const key = unlockedKey(localStorage.getItem('cirn.currentVault') ?? '');
  const obligations = loadObligationDefinitions();

  async function refresh(caseId: string, cryptoKey: CryptoKey): Promise<void> {
    const loaded = await loadLocalCase(caseId, cryptoKey);
    const evaluated = await makeCaseService(cryptoKey, loadBundledPack()).evaluate(caseId, new SystemClock());
    setSnapshot(loaded); setEvaluation(evaluated);
  }
  useEffect(() => { if (key && id) void refresh(id, key).catch((error: Error) => setMessage(error.message)); }, [id, key]);

  async function assessProfile(): Promise<void> {
    if (!key || !snapshot) return;
    const pack = legalPackByKey(profileKey);
    if (!pack) throw new Error('Unknown legal profile.');
    const base = entityBase(snapshot);
    const context: EntityContext = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      organizationId: snapshot.incident.organizationId ?? newId(), legalEntityName: entityName,
      establishmentCountries: countries.split(',').map((x) => x.trim()).filter(Boolean), serviceCountries: [], sectors: sectors.split(',').map((x) => x.trim()).filter(Boolean),
      services: [], regulatedRoles: [], sizeClass: 'UNKNOWN', exemptionsClaimed: [], supervisoryRelationships: [], contracts: [],
      assessorActorId: base.actor.id, assessedAt: base.createdAt, sources: pack.sourceIds, notes: 'Operator-entered applicability worksheet; review required.'
    };
    const next = await appendEntity(snapshot, key, { eventType: 'ENTITY_CONTEXT_UPSERTED', key: 'entityContext', entity: context });
    const profileBase = entityBase(next);
    const profile = profileFromEvaluation(pack, context, {
      id: profileBase.id, schemaVersion: 1, createdAt: profileBase.createdAt, updatedAt: profileBase.updatedAt, caseMode: profileBase.caseMode, provenance: profileBase.provenance,
      assessorActorId: base.actor.id, assessedAt: base.createdAt, reviewAt: null
    });
    const reviewed = { ...profile, incidentTriggerStatus: trigger };
    const withProfile = await appendEntity(next, key, { eventType: 'LEGAL_PROFILE_UPSERTED', key: 'legalProfile', entity: reviewed });
    await refresh(withProfile.incident.id, key); setMessage(`${pack.name} assessment recorded as ${reviewed.status}; unresolved questions remain reviewer-owned.`);
  }

  async function recordAnchor(): Promise<void> {
    if (!key || !snapshot) return;
    const base = entityBase(snapshot);
    const instant = new Date(anchorAt).toISOString();
    const fact: TimestampFact = {
      id: newId(), schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, kind: 'OTHER', utcInstant: instant, originalInput: anchorAt, zone: 'UTC', precision: 'MINUTE', confidence: 'MEDIUM',
      rangeStartUtc: null, rangeEndUtc: null, actorId: base.actor.id, rationale: `${anchorSemantic}: ${anchorRationale}`, revision: 1
    };
    const next = await appendEntity(snapshot, key, { eventType: 'TIMESTAMP_FACT_RECORDED', key: 'timestampFact', entity: fact });
    await refresh(next.incident.id, key); setMessage('Deadline anchor timestamp recorded; clock derivation remains provisional until reviewer confirmation.');
  }

  async function recordSubmission(): Promise<void> {
    if (!key || !snapshot) return;
    const base = entityBase(snapshot);
    const submission: SubmissionRecord = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, obligationId, contentVersion: version, channel: 'operator-recorded external channel',
      submittedAt: submittedAt ? new Date(submittedAt).toISOString() : null, sender: base.actor.displayName, recipientReference: null,
      receiptReceivedAt: receipt ? new Date(receipt).toISOString() : null, receiptReference: receipt || null,
      acknowledgementMeaning: receipt ? 'RECEIPT_ONLY' : 'NOT_RECEIVED', followUpRequired: !receipt, notes: 'Operator-recorded submission metadata; content itself remains externally preserved.'
    };
    const next = await appendEntity(snapshot, key, { eventType: 'SUBMISSION_UPSERTED', key: 'submission', entity: submission });
    await refresh(next.incident.id, key); setMessage('Submission version and receipt metadata recorded.');
  }

  if (!key) return <main className="cirn-main"><h1>Vault locked</h1></main>;
  if (!snapshot) return <main className="cirn-main"><h1>Loading legal assessment</h1><p role="status">{message}</p></main>;
  return <main className="cirn-main">
    <p className="cirn-eyebrow">Explicit legal assessment</p><h1>Regulatory applicability and clocks</h1>
    <p>Profiles are assessment inputs, not automated legal conclusions. Anchors, original input, timezone, uncertainty, sent versions and receipts must be verified.</p>
    <form className="card" onSubmit={(event) => { event.preventDefault(); void assessProfile().catch((error: Error) => setMessage(error.message)); }}>
      <h2>Applicability worksheet</h2>
      <label>Legal entity name<input value={entityName} onChange={(e) => setEntityName(e.target.value)} required /></label>
      <label>Establishment countries, comma-separated<input value={countries} onChange={(e) => setCountries(e.target.value)} required /></label>
      <label>Sectors, comma-separated<input value={sectors} onChange={(e) => setSectors(e.target.value)} /></label>
      <label>Profile<select value={profileKey} onChange={(e) => setProfileKey(e.target.value)}><option value="NIS2">NIS2</option><option value="DORA">DORA</option><option value="GDPR">GDPR</option><option value="CRA">CRA</option><option value="GREECE_NIS2">Greek overlay</option><option value="NIS2_DIGITAL_PROVIDER">Digital providers</option></select></label>
      <label>Incident trigger<select value={trigger} onChange={(e) => setTrigger(e.target.value as LegalProfile['incidentTriggerStatus'])}>{['NOT_ASSESSED','POSSIBLE','TRIGGERED','NOT_TRIGGERED','REVIEW_REQUIRED'].map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
      <button type="submit">Record assessor-owned applicability</button>
    </form>
    <form className="card" onSubmit={(event) => { event.preventDefault(); void recordAnchor().catch((error: Error) => setMessage(error.message)); }}>
      <h2>Deadline anchor</h2>
      <label>Anchor time<input type="datetime-local" value={anchorAt} onChange={(e) => setAnchorAt(e.target.value)} required /></label>
      <label>Anchor semantic<input value={anchorSemantic} onChange={(e) => setAnchorSemantic(e.target.value)} required /></label>
      <label>Verification rationale<textarea value={anchorRationale} onChange={(e) => setAnchorRationale(e.target.value)} required /></label>
      <button type="submit">Record anchor timestamp</button>
    </form>
    <form className="card" onSubmit={(event) => { event.preventDefault(); void recordSubmission().catch((error: Error) => setMessage(error.message)); }}>
      <h2>Sent version and receipt</h2>
      <label>Obligation<select value={obligationId} onChange={(e) => setObligationId(e.target.value)} required><option value="">Select obligation</option>{obligations.map((obligation) => <option key={obligation.id} value={obligation.id}>{obligation.id} — {obligation.name}</option>)}</select></label>
      <label>Content version<input value={version} onChange={(e) => setVersion(e.target.value)} required /></label>
      <label>Submitted at<input type="datetime-local" value={submittedAt} onChange={(e) => setSubmittedAt(e.target.value)} /></label>
      <label>Receipt time or reference<input type="text" value={receipt} onChange={(e) => setReceipt(e.target.value)} /></label>
      <button type="submit">Record submission metadata</button>
      <ul>{snapshot.submissions.map((submission) => <li key={submission.id}>{submission.obligationId}: version {submission.contentVersion}, {submission.acknowledgementMeaning}</li>)}</ul>
    </form>
    <section aria-labelledby="legal-clocks-title"><h2 id="legal-clocks-title">Calculated clocks</h2><DeadlineList clocks={evaluation?.clocks ?? []} zone="UTC" /></section>
    <p role="status">{message}</p>
  </main>;
}
