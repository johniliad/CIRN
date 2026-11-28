import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import type { CaseSnapshot, Communication, CorrectiveAction } from '@/domain/types';
import { loadLocalCase } from '@/storage/cases';
import { unlockedKey } from '@/storage/vault';
import { appendEntity, entityBase } from '@/ui/journal';

export function ReviewPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const [snapshot, setSnapshot] = useState<CaseSnapshot | null>(null);
  const [message, setMessage] = useState('');
  const [finding, setFinding] = useState('');
  const [control, setControl] = useState('');
  const [measure, setMeasure] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [audience, setAudience] = useState('');
  const [purpose, setPurpose] = useState('');
  const [content, setContent] = useState('');
  const [channel, setChannel] = useState('');
  const [correctiveId, setCorrectiveId] = useState('');
  const [correctiveState, setCorrectiveState] = useState<CorrectiveAction['state']>('IN_PROGRESS');
  const key = unlockedKey(localStorage.getItem('cirn.currentVault') ?? '');

  useEffect(() => {
    if (key && id) void loadLocalCase(id, key).then(setSnapshot).catch((error: Error) => setMessage(error.message));
  }, [id, key]);

  async function saveCorrective(): Promise<void> {
    if (!key || !snapshot) return;
    const base = entityBase(snapshot);
    const action: CorrectiveAction = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, causeFinding: finding, ownerActorId: base.actor.id, accountableSponsorActorId: base.actor.id,
      priority: 'NORMAL', dueAt: dueAt ? new Date(dueAt).toISOString() : base.createdAt, plannedControlChange: control, resources: 'Local responder assignment',
      acceptanceMeasure: measure, reviewerActorId: null, evidenceIds: [], state: 'PROPOSED', implementedAt: null, effectivenessVerifiedAt: null,
      riskAcceptanceExpiresAt: null, reopenedFromActionId: null
    };
    const next = await appendEntity(snapshot, key, { eventType: 'CORRECTIVE_ACTION_UPSERTED', key: 'correctiveAction', entity: action });
    setSnapshot(next); setFinding(''); setControl(''); setMeasure(''); setMessage('Corrective action recorded.');
  }

  async function updateCorrective(): Promise<void> {
    if (!key || !snapshot) return;
    const existing = snapshot.correctiveActions.find((action) => action.id === correctiveId);
    if (!existing) return;
    const now = new Date().toISOString();
    const action: CorrectiveAction = { ...existing, state: correctiveState, implementedAt: correctiveState === 'IMPLEMENTED' ? now : existing.implementedAt, effectivenessVerifiedAt: correctiveState === 'EFFECTIVENESS_VERIFIED' ? now : existing.effectivenessVerifiedAt, updatedAt: now };
    const next = await appendEntity(snapshot, key, { eventType: 'CORRECTIVE_ACTION_UPSERTED', key: 'correctiveAction', entity: action });
    setSnapshot(next); setMessage(`Corrective action updated to ${correctiveState}.`);
  }

  async function saveCommunication(): Promise<void> {
    if (!key || !snapshot) return;
    const base = entityBase(snapshot);
    const communication: Communication = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, audience, purpose, sensitivityLabel: 'INTERNAL', ownerActorId: base.actor.id, factualContent: content,
      uncertainties: [], approvalDecisionId: null, internalTargetAt: null, externalObligationId: null, channel, draftVersion: '1',
      sentAt: null, sender: null, recipientReference: null, deliveryStatus: 'DRAFT'
    };
    const next = await appendEntity(snapshot, key, { eventType: 'COMMUNICATION_UPSERTED', key: 'communication', entity: communication });
    setSnapshot(next); setAudience(''); setPurpose(''); setContent(''); setChannel(''); setMessage('Communication draft recorded.');
  }

  if (!key) return <main className="cirn-main"><h1>Vault locked</h1></main>;
  if (!snapshot) return <main className="cirn-main"><h1>Loading review</h1><p role="status">{message}</p></main>;
  return <main className="cirn-main">
    <p className="cirn-eyebrow">Post-incident review</p><h1>Lessons and corrective actions</h1>
    <form className="card" onSubmit={(event) => { event.preventDefault(); void saveCorrective().catch((error: Error) => setMessage(error.message)); }}>
      <h2>Corrective action</h2>
      <label>Cause or finding<textarea value={finding} onChange={(e) => setFinding(e.target.value)} required /></label>
      <label>Planned control change<textarea value={control} onChange={(e) => setControl(e.target.value)} required /></label>
      <label>Acceptance/effectiveness measure<input value={measure} onChange={(e) => setMeasure(e.target.value)} required /></label>
      <label>Due date<input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} /></label>
      <button type="submit">Record corrective action</button>
    </form>
    <section className="card"><h2>Corrective action state</h2>
      <label>Action<select value={correctiveId} onChange={(e) => setCorrectiveId(e.target.value)}><option value="">Select action</option>{snapshot.correctiveActions.map((action) => <option key={action.id} value={action.id}>{action.causeFinding}</option>)}</select></label>
      <label>State<select value={correctiveState} onChange={(e) => setCorrectiveState(e.target.value as CorrectiveAction['state'])}>{['PROPOSED','ACCEPTED','IN_PROGRESS','IMPLEMENTED','EFFECTIVENESS_VERIFIED','EFFECTIVENESS_FAILED','RISK_ACCEPTED','CANCELLED'].map((state) => <option key={state} value={state}>{state}</option>)}</select></label>
      <button type="button" disabled={!correctiveId} onClick={() => void updateCorrective().catch((error: Error) => setMessage(error.message))}>Update state</button>
      <ul>{snapshot.correctiveActions.map((action) => <li key={action.id}>{action.causeFinding}: {action.state}; measure: {action.acceptanceMeasure}</li>)}</ul>
    </section>
    <form className="card" onSubmit={(event) => { event.preventDefault(); void saveCommunication().catch((error: Error) => setMessage(error.message)); }}>
      <h2>Communication draft</h2>
      <label>Audience<input value={audience} onChange={(e) => setAudience(e.target.value)} required /></label>
      <label>Purpose<input value={purpose} onChange={(e) => setPurpose(e.target.value)} required /></label>
      <label>Factual approved content<textarea value={content} onChange={(e) => setContent(e.target.value)} required /></label>
      <label>Channel<input value={channel} onChange={(e) => setChannel(e.target.value)} required /></label>
      <button type="submit">Record communication draft</button>
      <ul>{snapshot.communications.map((item) => <li key={item.id}>{item.audience}: {item.deliveryStatus}; version {item.draftVersion}</li>)}</ul>
    </form>
    <p role="status">{message}</p>
  </main>;
}
