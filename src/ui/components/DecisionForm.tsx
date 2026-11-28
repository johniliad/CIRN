import { useState } from 'react';
import type { CaseSnapshot, Decision } from '@/domain/types';
import { appendEntity, entityBase } from '@/ui/journal';

export function DecisionForm({ snapshot, vaultKey, onSaved }: { snapshot: CaseSnapshot; vaultKey: CryptoKey; onSaved: (next: CaseSnapshot) => void }): React.JSX.Element {
  const [title, setTitle] = useState('');
  const [rationale, setRationale] = useState('');
  const [impact, setImpact] = useState('');
  const [risk, setRisk] = useState('');
  const [reviewAt, setReviewAt] = useState('');
  const [emergency, setEmergency] = useState(false);
  const [message, setMessage] = useState('');
  async function save(): Promise<void> {
    const base = entityBase(snapshot);
    const decision: Decision = {
      id: base.id, schemaVersion: base.schemaVersion, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, kind: emergency ? 'EMERGENCY_DEVIATION' : 'OTHER', title, ownerActorId: base.actor.id, approverActorId: null,
      approvalBasis: emergency ? 'EMERGENCY_DEVIATION' : 'SELF_ASSERTED_LOCAL', scopeId: null, decisionAt: base.createdAt, rationale,
      optionsConsidered: [], expectedImpact: impact, risks: risk ? [risk] : [], supportingEvidenceIds: [], reviewAt: reviewAt || null,
      emergencyDeviation: emergency, deviationAction: emergency ? title : null, deviationUrgentReason: emergency ? rationale : null,
      deviationEvidenceImpact: null, deviationCompensatingRecords: [], deviationReviewDeadline: emergency ? reviewAt || null : null
    };
    const next = await appendEntity(snapshot, vaultKey, { eventType: 'DECISION_RECORDED', key: 'decision', entity: decision });
    onSaved(next); setTitle(''); setRationale(''); setImpact(''); setRisk(''); setMessage('Decision recorded in the append-only journal.');
  }
  return <form className="card" onSubmit={(event) => { event.preventDefault(); void save().catch((error: Error) => setMessage(error.message)); }}>
    <h2>Record accountable decision</h2>
    <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
    <label>Rationale and authority<textarea value={rationale} onChange={(e) => setRationale(e.target.value)} required /></label>
    <label>Expected impact<input value={impact} onChange={(e) => setImpact(e.target.value)} required /></label>
    <label>Principal risk<input value={risk} onChange={(e) => setRisk(e.target.value)} /></label>
    <label>Review deadline<input type="datetime-local" value={reviewAt} onChange={(e) => setReviewAt(e.target.value)} /></label>
    <label className="check"><input type="checkbox" checked={emergency} onChange={(e) => setEmergency(e.target.checked)} /> Emergency deviation requiring review</label>
    <button type="submit">Save decision</button><p role="status">{message}</p>
  </form>;
}
