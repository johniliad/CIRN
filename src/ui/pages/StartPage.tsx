import { useState } from 'react';
import { useNavigate } from 'react-router';
import { newId } from '@/app/ids';
import { APP_NAME, INCIDENT_MODE_LABELS } from '@/app/constants';
import type { Actor, TimestampFact } from '@/domain/types';
import { importCase } from '@/export/container';
import { memorySession } from '@/services/memorySession';
import { createLocalCase, listLocalCaseIds } from '@/storage/cases';
import { createVault, unlockVault } from '@/storage/vault';

function actor(now: string): Actor {
  return { id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: 'LIVE', provenance: { recordedByActorId: newId(), attribution: 'SELF_ASSERTED', sourceSystem: 'CIRN_LOCAL', methodologyPackId: null, methodologyPackVersion: null, importedFromEventId: null }, displayName: 'Local incident commander', roles: ['INCIDENT_COMMANDER'], organizationId: null, contactReference: null, active: true };
}

function timestamp(actorId: string, now: string): TimestampFact {
  return { id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: 'LIVE', provenance: { recordedByActorId: actorId, attribution: 'SELF_ASSERTED', sourceSystem: 'CIRN_LOCAL', methodologyPackId: null, methodologyPackVersion: null, importedFromEventId: null }, caseId: null, kind: 'FIRST_OBSERVABLE_SIGNAL', utcInstant: now, originalInput: now, zone: 'UTC', precision: 'MINUTE', confidence: 'MEDIUM', rangeStartUtc: null, rangeEndUtc: null, actorId, rationale: 'Operator-entered initial observation.', revision: 1 };
}

export function StartPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [passphrase, setPassphrase] = useState('');
  const [vaultId, setVaultId] = useState(localStorage.getItem('cirn.currentVault') ?? '');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [caseIds, setCaseIds] = useState<string[]>([]);
  async function create(): Promise<void> {
    const vault = await createVault(passphrase);
    localStorage.setItem('cirn.currentVault', vault.vaultId);
    const now = new Date().toISOString();
    const reporter = actor(now);
    const snapshot = await createLocalCase({ title, shortObservation: 'Initial observation entered at case creation.', reporterActor: reporter, observedTimestampFact: timestamp(reporter.id, now), nowUtc: now }, vault.key);
    navigate(`/case/${snapshot.incident.id}`);
  }

  async function createMemoryOnly(): Promise<void> {
    const now = new Date().toISOString();
    const reporter = actor(now);
    const snapshot = memorySession.create({ title: title || 'Memory-only emergency incident', shortObservation: 'Volatile emergency observation entered by operator.', reporterActor: reporter, observedTimestampFact: timestamp(reporter.id, now), nowUtc: now });
    navigate(`/memory/${snapshot.incident.id}`);
  }

  async function unlock(): Promise<void> {
    const key = await unlockVault(vaultId, passphrase);
    localStorage.setItem('cirn.currentVault', vaultId);
    const ids = await listLocalCaseIds(key);
    setCaseIds(ids);
    setMessage(ids.length ? 'Vault unlocked. Select an existing incident or create another case.' : 'Vault unlocked. No local incident found in this browser.');
  }
  return (
    <main className="cirn-main" aria-labelledby="start-title">
      <p className="cirn-eyebrow">Local-first incident response</p>
      <h1 id="start-title">{APP_NAME}</h1>
      <p className="cirn-lead">Offline-capable deterministic incident navigation. Shared services are optional and never required to start a local incident.</p>
      <div className="two-column">
        <section className="card">
          <h2>Create encrypted vault and incident</h2>
          <label>Incident title<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
          <label>Vault passphrase<input type="password" minLength={12} value={passphrase} onChange={(event) => setPassphrase(event.target.value)} required /></label>
          <button type="button" disabled={!title || passphrase.length < 12} onClick={() => void create().catch((error: Error) => setMessage(error.message))}>Create local case</button>
        </section>
        <section className="card">
          <h2>Unlock existing vault</h2>
          <label>Vault identifier<input value={vaultId} onChange={(event) => setVaultId(event.target.value)} /></label>
          <label>Passphrase<input type="password" minLength={12} value={passphrase} onChange={(event) => setPassphrase(event.target.value)} /></label>
          <button type="button" onClick={() => void unlock().catch(() => setMessage('The passphrase did not unlock this vault.'))}>Unlock</button>
          {caseIds.map((caseId) => <button type="button" key={caseId} onClick={() => navigate(`/case/${caseId}`)}>Open saved incident</button>)}
          <button type="button" onClick={createMemoryOnly}>Start memory-only emergency case</button>
          <p className="warning">{INCIDENT_MODE_LABELS.MEMORY_ONLY}: memory-only use is volatile and must be explicitly selected for each session.</p>
        </section>
      </div>
      <section className="card">
        <h2>Import encrypted incident package</h2>
        <p><a href="#/training">Open isolated training mode</a> — synthetic data only.</p>
        <label>Package passphrase<input type="password" minLength={12} value={passphrase} onChange={(event) => setPassphrase(event.target.value)} /></label>
        <input type="file" accept=".cirn" onChange={(event) => void event.target.files?.[0]?.arrayBuffer().then(async (buffer) => {
          const snapshot = await importCase(new Uint8Array(buffer), passphrase, 'NEW_COPY');
          setMessage(`Package verified for incident ${snapshot.incident.title}. Import merge review is required before persistence.`);
        }).catch(() => setMessage('The selected incident package is invalid or unsupported.'))} />
      </section>
      <p role="status">{message}</p>
    </main>
  );
}
