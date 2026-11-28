import { useState } from 'react';
import type { Decision } from '@/domain/types';

export function DecisionForm({ onSave }: { onSave: (decision: Decision) => Promise<void> }): React.JSX.Element {
  const [title, setTitle] = useState('');
  const [rationale, setRationale] = useState('');
  const [emergency, setEmergency] = useState(false);
  return (
    <form className="card" onSubmit={(event) => {
      event.preventDefault();
      const now = new Date().toISOString();
      void onSave({
        id: crypto.randomUUID(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: 'LIVE', provenance: { recordedByActorId: 'local', attribution: 'SELF_ASSERTED', sourceSystem: 'CIRN_LOCAL', methodologyPackId: null, methodologyPackVersion: null, importedFromEventId: null },
        caseId: '', kind: emergency ? 'EMERGENCY_DEVIATION' : 'OTHER', title, ownerActorId: 'local', approverActorId: null, approvalBasis: emergency ? 'EMERGENCY_DEVIATION' : 'SELF_ASSERTED_LOCAL', scopeId: null, decisionAt: now, rationale, optionsConsidered: [], expectedImpact: '', risks: [], supportingEvidenceIds: [], reviewAt: null, emergencyDeviation: emergency, deviationAction: null, deviationUrgentReason: null, deviationEvidenceImpact: null, deviationCompensatingRecords: [], deviationReviewDeadline: null
      });
    }}>
      <h3>Record accountable decision</h3>
      <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
      <label>Rationale and authority<textarea value={rationale} onChange={(event) => setRationale(event.target.value)} required /></label>
      <label className="check"><input type="checkbox" checked={emergency} onChange={(event) => setEmergency(event.target.checked)} /> Emergency deviation requiring review</label>
      <button type="submit">Save decision</button>
    </form>
  );
}
