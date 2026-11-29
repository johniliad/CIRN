import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { newId } from '@/app/ids';
import { APP_NAME } from '@/app/constants';
import type { Actor, TimestampFact } from '@/domain/types';
import { clearSessionCases, createLocalCase, listLocalCaseIds } from '@/storage/cases';

function actor(now: string): Actor {
  const id = newId();
  return { id, schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: 'LIVE', provenance: { recordedByActorId: id, attribution: 'SELF_ASSERTED', sourceSystem: 'CIRN_LOCAL', methodologyPackId: null, methodologyPackVersion: null, importedFromEventId: null }, displayName: 'Local incident commander', roles: ['INCIDENT_COMMANDER'], organizationId: null, contactReference: null, active: true };
}

function timestamp(actorId: string, now: string): TimestampFact {
  return { id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: 'LIVE', provenance: { recordedByActorId: actorId, attribution: 'SELF_ASSERTED', sourceSystem: 'CIRN_LOCAL', methodologyPackId: null, methodologyPackVersion: null, importedFromEventId: null }, caseId: null, kind: 'FIRST_OBSERVABLE_SIGNAL', utcInstant: now, originalInput: now, zone: 'UTC', precision: 'MINUTE', confidence: 'MEDIUM', rangeStartUtc: null, rangeEndUtc: null, actorId, rationale: 'Operator-entered initial observation.', revision: 1 };
}

export function StartPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [observation, setObservation] = useState('');
  const [message, setMessage] = useState('');
  const [caseIds, setCaseIds] = useState<string[]>([]);

  useEffect(() => {
    void listLocalCaseIds().then(setCaseIds).catch(() => setCaseIds([]));
  }, []);

  async function create(): Promise<void> {
    const now = new Date().toISOString();
    const reporter = actor(now);
    const snapshot = await createLocalCase({ title, shortObservation: observation, reporterActor: reporter, observedTimestampFact: timestamp(reporter.id, now), nowUtc: now });
    navigate(`/case/${snapshot.incident.id}`);
  }

  function endSession(): void {
    clearSessionCases();
    setCaseIds([]);
    setMessage('Session incident data erased from this browser tab.');
  }

  return (
    <main className="cirn-main" aria-labelledby="start-title">
      <p className="cirn-eyebrow">Session-only incident response</p>
      <h1 id="start-title">{APP_NAME}</h1>
      <p className="cirn-lead">A guided, local incident-response workspace based on NIST SP 800-61r3 and established incident-management practice. Case data is kept only in this browser tab session.</p>
      <div className="two-column">
        <section className="card">
          <h2>Start an incident</h2>
          <label>Incident title<input data-testid="incident-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Example: ransomware on finance workstation" required /></label>
          <label>What was observed?<textarea data-testid="incident-observation" value={observation} onChange={(event) => setObservation(event.target.value)} placeholder="What happened, when it was noticed, and what is currently known" required /></label>
          <button type="button" disabled={!title.trim() || !observation.trim()} onClick={() => void create().catch((error: Error) => setMessage(error.message))}>Start guided response</button>
        </section>
        <section className="card">
          <h2>This session</h2>
          <p><strong>Session-only:</strong> incident data remains available as plaintext browser-session state while this browser tab session is active. Closing the tab or browser discards it. Do not use this workspace as long-term incident records storage.</p>
          {caseIds.length ? <p>{caseIds.length} incident{caseIds.length === 1 ? '' : 's'} currently in this session.</p> : <p>No incident is currently stored in this session.</p>}
          {caseIds.map((caseId) => <button type="button" key={caseId} onClick={() => navigate(`/case/${caseId}`)}>Resume session incident</button>)}
          {caseIds.length ? <button type="button" onClick={endSession}>Erase session data now</button> : null}
          <p><Link to="/training">Open isolated training mode</Link> — synthetic data only.</p>
        </section>
      </div>
      <p role="status">{message}</p>
    </main>
  );
}
