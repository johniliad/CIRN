import { useState } from 'react';
import type { DecisionKind } from '@/domain/enums';
import type { CaseSnapshot, Communication, CorrectiveAction, Decision, Fact } from '@/domain/types';
import { registerEvidence } from '@/evidence/custody';
import { appendEntity, entityBase } from '@/ui/journal';

type Saved = (next: CaseSnapshot) => void;

export function FactRecorder({ snapshot, choices, onSaved }: { snapshot: CaseSnapshot; choices: readonly { key: string; label: string }[]; onSaved: Saved }): React.JSX.Element {
  const [factKey, setFactKey] = useState(choices[0]?.key ?? '');
  const [value, setValue] = useState<'true' | 'false' | 'unknown'>('true');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');

  async function save(): Promise<void> {
    const now = new Date().toISOString();
    const base = entityBase(snapshot, now);
    const factValue = value === 'unknown' ? null : value === 'true';
    const choice = choices.find((item) => item.key === factKey);
    const fact: Fact = {
      id: base.id, schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, key: factKey, value: factValue, unit: null, status: factValue === null ? 'UNKNOWN' : 'CONFIRMED', scopeId: null,
      observation: note || `${choice?.label ?? factKey}: ${value === 'unknown' ? 'unknown / needs assessment' : value}.`, source: 'CIRN operator', evidenceIds: [], confidence: factValue === null ? 'UNKNOWN' : 'MEDIUM',
      observedAt: now, recordedAt: now, authorActorId: base.actor.id, expiresAt: null, recheckAt: null, revision: 1, supersededByFactId: null
    };
    const next = await appendEntity(snapshot, { eventType: 'FACT_RECORDED', key: 'fact', entity: fact });
    onSaved(next);
    setNote('');
    setMessage('Assessment answer recorded.');
  }

  return (
    <form className="workflow-form" onSubmit={(event) => { event.preventDefault(); void save().catch((error: Error) => setMessage(error.message)); }}>
      <label>Assessment question<select data-testid="fact-key" value={factKey} onChange={(event) => setFactKey(event.target.value)}>{choices.map((choice) => <option key={choice.key} value={choice.key}>{choice.label}</option>)}</select></label>
      <label>Answer<select data-testid="fact-value" value={value} onChange={(event) => setValue(event.target.value as typeof value)}><option value="true">Yes / confirmed</option><option value="false">No / ruled out</option><option value="unknown">Unknown — needs investigation</option></select></label>
      <label>Short evidence or reasoning note<input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional operator note" /></label>
      <button type="submit">Record answer</button>
      <p role="status">{message}</p>
    </form>
  );
}

export function DecisionRecorder({ snapshot, kind, title, help, onSaved }: { snapshot: CaseSnapshot; kind: DecisionKind; title: string; help: string; onSaved: Saved }): React.JSX.Element {
  const [decisionTitle, setDecisionTitle] = useState('');
  const [rationale, setRationale] = useState('');
  const [impact, setImpact] = useState('');
  const [risk, setRisk] = useState('');
  const [reviewAt, setReviewAt] = useState('');
  const [message, setMessage] = useState('');

  async function save(): Promise<void> {
    const base = entityBase(snapshot);
    const decision: Decision = {
      id: base.id, schemaVersion: base.schemaVersion, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, kind, title: decisionTitle, ownerActorId: base.actor.id, approverActorId: null,
      approvalBasis: 'SELF_ASSERTED_LOCAL', scopeId: null, decisionAt: base.createdAt, rationale,
      optionsConsidered: [], expectedImpact: impact, risks: risk ? [risk] : [], supportingEvidenceIds: [], reviewAt: reviewAt ? new Date(reviewAt).toISOString() : null,
      emergencyDeviation: false, deviationAction: null, deviationUrgentReason: null, deviationEvidenceImpact: null, deviationCompensatingRecords: [], deviationReviewDeadline: null
    };
    const next = await appendEntity(snapshot, { eventType: 'DECISION_RECORDED', key: 'decision', entity: decision });
    onSaved(next);
    setDecisionTitle(''); setRationale(''); setImpact(''); setRisk(''); setReviewAt('');
    setMessage('Decision recorded.');
  }

  return (
    <form className="workflow-form" onSubmit={(event) => { event.preventDefault(); void save().catch((error: Error) => setMessage(error.message)); }}>
      <h3>{title}</h3>
      <p>{help}</p>
      <label>Decision title<input value={decisionTitle} onChange={(event) => setDecisionTitle(event.target.value)} required /></label>
      <label>Why is this authorized or appropriate?<textarea value={rationale} onChange={(event) => setRationale(event.target.value)} required /></label>
      <label>Expected effect<input value={impact} onChange={(event) => setImpact(event.target.value)} required /></label>
      <label>Main risk or trade-off<input value={risk} onChange={(event) => setRisk(event.target.value)} /></label>
      <label>Review time<input type="datetime-local" value={reviewAt} onChange={(event) => setReviewAt(event.target.value)} /></label>
      <button type="submit">Record decision</button>
      <p role="status">{message}</p>
    </form>
  );
}

export function EvidenceRecorder({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [volatileRisk, setVolatileRisk] = useState(false);
  const [message, setMessage] = useState('');

  async function save(): Promise<void> {
    const now = new Date().toISOString();
    const actor = snapshot.actors[0];
    if (!actor) throw new Error('No local actor is available for evidence attribution.');
    const evidence = registerEvidence({
      caseId: snapshot.incident.id, title, description: 'Operator-registered external evidence reference.', classes: ['INCIDENT_MATERIAL'], scopeId: null,
      source: 'CIRN operator', sourceSystemOwner: 'Not yet recorded', originalOrWorkingCopy: 'UNKNOWN', collectionMethod: 'External preservation reference', authorityPurpose: 'Incident investigation', observedAt: null, collectedAt: null, timezone: 'UTC', externalLocationReference: location,
      sensitivity: 'UNKNOWN', accessRestrictions: [], preservationStatus: volatileRisk ? 'REQUESTED' : 'NOT_REQUESTED', sizeBytes: null, mimeType: null, hashAlgorithm: null, hashDigest: null, hashStatus: 'NOT_COMPUTED', volatileDataRisk: volatileRisk, expectedExpiryAt: null, acquisitionLimitations: [], relatedActionIds: [], relatedDecisionIds: [], parentEvidenceId: null
    }, actor, now);
    const next = await appendEntity(snapshot, { eventType: 'EVIDENCE_REGISTERED', key: 'evidence', entity: evidence });
    onSaved(next);
    setTitle(''); setLocation(''); setVolatileRisk(false);
    setMessage('Evidence reference registered.');
  }

  return (
    <form className="workflow-form" onSubmit={(event) => { event.preventDefault(); void save().catch((error: Error) => setMessage(error.message)); }}>
      <h3>Add evidence reference</h3>
      <p>Record where evidence is preserved. Do not paste secrets, memory dumps, or large raw files into this session workspace.</p>
      <label>Evidence title<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
      <label>Preservation location or reference<input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Evidence repository, ticket, forensic image reference, or log location" required /></label>
      <label className="check"><input type="checkbox" checked={volatileRisk} onChange={(event) => setVolatileRisk(event.target.checked)} /> Time-sensitive or volatile evidence</label>
      <button type="submit">Register evidence</button>
      <p role="status">{message}</p>
    </form>
  );
}

export function CommunicationRecorder({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const [audience, setAudience] = useState('');
  const [purpose, setPurpose] = useState('Status update');
  const [content, setContent] = useState('');
  const [channel, setChannel] = useState('');
  const [message, setMessage] = useState('');

  async function save(): Promise<void> {
    const base = entityBase(snapshot);
    const communication: Communication = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, audience, purpose, sensitivityLabel: 'INTERNAL', ownerActorId: base.actor.id, factualContent: content,
      uncertainties: [], approvalDecisionId: null, internalTargetAt: null, externalObligationId: null, channel, draftVersion: '1',
      sentAt: null, sender: null, recipientReference: null, deliveryStatus: 'DRAFT'
    };
    const next = await appendEntity(snapshot, { eventType: 'COMMUNICATION_UPSERTED', key: 'communication', entity: communication });
    onSaved(next);
    setAudience(''); setContent(''); setChannel('');
    setMessage('Communication draft recorded.');
  }

  return (
    <form className="workflow-form" onSubmit={(event) => { event.preventDefault(); void save().catch((error: Error) => setMessage(error.message)); }}>
      <h3>Draft stakeholder update</h3>
      <p>Reporting continues throughout the incident. Record what was approved or sent, not speculation.</p>
      <label>Audience<input value={audience} onChange={(event) => setAudience(event.target.value)} placeholder="Executives, affected service owners, regulator, customers" required /></label>
      <label>Purpose<input value={purpose} onChange={(event) => setPurpose(event.target.value)} required /></label>
      <label>Factual content<textarea value={content} onChange={(event) => setContent(event.target.value)} required /></label>
      <label>Channel<input value={channel} onChange={(event) => setChannel(event.target.value)} placeholder="Out-of-band channel, email, incident bridge" required /></label>
      <button type="submit">Record communication</button>
      <p role="status">{message}</p>
    </form>
  );
}

export function CorrectiveActionRecorder({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const [finding, setFinding] = useState('');
  const [control, setControl] = useState('');
  const [measure, setMeasure] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [message, setMessage] = useState('');

  async function save(): Promise<void> {
    const base = entityBase(snapshot);
    const action: CorrectiveAction = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, causeFinding: finding, ownerActorId: base.actor.id, accountableSponsorActorId: base.actor.id,
      priority: 'NORMAL', dueAt: dueAt ? new Date(dueAt).toISOString() : base.createdAt, plannedControlChange: control, resources: 'Local responder assignment',
      acceptanceMeasure: measure, reviewerActorId: null, evidenceIds: [], state: 'PROPOSED', implementedAt: null, effectivenessVerifiedAt: null,
      riskAcceptanceExpiresAt: null, reopenedFromActionId: null
    };
    const next = await appendEntity(snapshot, { eventType: 'CORRECTIVE_ACTION_UPSERTED', key: 'correctiveAction', entity: action });
    onSaved(next);
    setFinding(''); setControl(''); setMeasure(''); setDueAt('');
    setMessage('Corrective action recorded.');
  }

  return (
    <form className="workflow-form" onSubmit={(event) => { event.preventDefault(); void save().catch((error: Error) => setMessage(error.message)); }}>
      <h3>Create improvement action</h3>
      <p>Lessons learned should become owned, measurable actions rather than unstructured notes.</p>
      <label>Cause or lesson<textarea value={finding} onChange={(event) => setFinding(event.target.value)} required /></label>
      <label>Control or process change<textarea value={control} onChange={(event) => setControl(event.target.value)} required /></label>
      <label>How effectiveness will be checked<input value={measure} onChange={(event) => setMeasure(event.target.value)} required /></label>
      <label>Due date<input type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} /></label>
      <button type="submit">Record improvement action</button>
      <p role="status">{message}</p>
    </form>
  );
}
