import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { newId } from '@/app/ids';
import { hashJournalEvent } from '@/crypto/hash';
import type { CaseJournalEvent, CaseSnapshot } from '@/domain/types';
import { registerEvidence } from '@/evidence/custody';
import { loadLocalCase, loadLocalJournalEvents } from '@/storage/cases';
import { appendLocalEvent } from '@/storage/cases';
import { unlockedKey } from '@/storage/vault';

export function EvidencePage(): React.JSX.Element {
  const { id = '' } = useParams();
  const [snapshot, setSnapshot] = useState<CaseSnapshot | null>(null);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const key = unlockedKey(localStorage.getItem('cirn.currentVault') ?? '');

  useEffect(() => {
    if (key && id) void loadLocalCase(id, key).then(setSnapshot).catch((error: Error) => setMessage(error.message));
  }, [id, key]);

  async function register(): Promise<void> {
    if (!key || !snapshot) return;
    const now = new Date().toISOString();
    const actor = snapshot.actors[0];
    if (!actor) throw new Error('No local actor is available for evidence attribution.');
    const evidence = registerEvidence({
      caseId: snapshot.incident.id, title, description: 'Operator-registered external evidence reference.', classes: ['INCIDENT_MATERIAL'], scopeId: null,
      source: 'CIRN operator', sourceSystemOwner: 'Not yet recorded', originalOrWorkingCopy: 'UNKNOWN', collectionMethod: 'External preservation reference', authorityPurpose: 'Incident investigation', observedAt: null, collectedAt: null, timezone: 'UTC', externalLocationReference: location,
      sensitivity: 'UNKNOWN', accessRestrictions: [], preservationStatus: 'NOT_REQUESTED', sizeBytes: null, mimeType: null, hashAlgorithm: null, hashDigest: null, hashStatus: 'NOT_COMPUTED', volatileDataRisk: false, expectedExpiryAt: null, acquisitionLimitations: [], relatedActionIds: [], relatedDecisionIds: [], parentEvidenceId: null
    }, actor, now);
    const journal = await loadLocalJournalEvents(snapshot.incident.id, key);
    const previous = journal.at(-1) ?? null;
    const unsigned: CaseJournalEvent = {
      id: newId(), schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: actor.provenance,
      caseId: snapshot.incident.id, sequence: journal.length, previousEventId: previous?.id ?? null, previousHash: previous?.hash ?? 'GENESIS', hash: '',
      eventType: 'EVIDENCE_REGISTERED', actorId: actor.id, occurredAt: now, recordedAt: now, supersedesEventId: null, payload: { evidence }
    };
    const event = { ...unsigned, hash: await hashJournalEvent(unsigned.previousHash, unsigned) };
    const next = await appendLocalEvent(snapshot.incident.id, event, snapshot.incident.revision, key);
    setSnapshot(next);
    setTitle('');
    setLocation('');
    setMessage('Evidence reference registered in the encrypted journal.');
  }

  if (!key) return <main className="cirn-main"><h1>Vault locked</h1></main>;
  return (
    <main className="cirn-main">
      <p className="cirn-eyebrow">Evidence custody</p>
      <h1>Evidence and preservation</h1>
      <p>CIRN records evidence metadata and external preservation state. Raw incident files are not uploaded into the browser vault.</p>
      <section className="card">
        <h2>Register evidence reference</h2>
        <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label>External preservation location<input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="evidence-repository://item/reference" /></label>
        <button type="button" disabled={!title.trim() || !location.trim()} onClick={() => void register().catch((error: Error) => setMessage(error.message))}>Register evidence</button>
        <p role="status">{message}</p>
      </section>
      <section className="card">
        <h2>Register</h2>
        <ul>{snapshot?.evidence.map((item) => <li key={item.id}>{item.title}: {item.preservationStatus}; custody owner {item.custodyOwnerActorId}</li>)}</ul>
        <p>Append-only custody events and legal-hold controlled disposition review are supported by the evidence services.</p>
      </section>
    </main>
  );
}
