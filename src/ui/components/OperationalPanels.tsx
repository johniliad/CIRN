import { useState } from 'react';
import type { DecisionKind, Severity } from '@/domain/enums';
import type { Actor, CaseSnapshot, Communication, CustodyEvent, Decision, EvidenceRecord, LegalHold, Role, ServiceTrack } from '@/domain/types';
import { INCIDENT_TYPE_OPTIONS, scenarioSelections } from '@/domain/incidentTypes';
import { closureBlockers } from '@/domain/transitions';
import { registerEvidence } from '@/evidence/custody';
import type { NavigatorModel } from '@/navigator/model';
import { appendEntity, appendPayloadEvent, entityBase } from '@/ui/journal';
import { makeFact } from '@/ui/facts';
import type { EvaluationResult } from '@/rules/engine';
import { TRAINING_FIXTURES, type TrainingInject } from '@/training/exercise';
import { exerciseClock } from '@/training/session';
import { DeadlineList } from '@/ui/components/DeadlineList';
import { CorrectiveActionRecorder, DecisionRecorder } from '@/ui/components/WorkflowForms';

type Saved = (next: CaseSnapshot) => void;

function isoNow(): string {
  return new Date().toISOString();
}

function makeDecision(snapshot: CaseSnapshot, kind: DecisionKind, title: string, rationale: string, impact: string, now = isoNow()): Decision {
  const base = entityBase(snapshot, now);
  return {
    id: base.id, schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: base.provenance,
    caseId: snapshot.incident.id, kind, title, ownerActorId: base.actor.id, approverActorId: base.actor.id,
    approvalBasis: 'SELF_ASSERTED_LOCAL', scopeId: null, decisionAt: now, rationale,
    optionsConsidered: [], expectedImpact: impact, risks: [], supportingEvidenceIds: [], reviewAt: null,
    emergencyDeviation: false, deviationAction: null, deviationUrgentReason: null, deviationEvidenceImpact: null,
    deviationCompensatingRecords: [], deviationReviewDeadline: null
  };
}

async function appendScenarioFacts(snapshot: CaseSnapshot, selectedTypes: readonly string[], now: string): Promise<CaseSnapshot> {
  let next = snapshot;
  const activeScenarioKeys = next.facts
    .filter((fact) => fact.status !== 'SUPERSEDED' && fact.scopeId === null && fact.value === true && fact.key.startsWith('scenario.'))
    .map((fact) => fact.key);
  for (const selection of scenarioSelections(selectedTypes, activeScenarioKeys)) {
    const current = next.facts
      .filter((fact) => fact.key === selection.key && fact.status !== 'SUPERSEDED' && fact.scopeId === null)
      .toSorted((left, right) => right.revision - left.revision || right.recordedAt.localeCompare(left.recordedAt))[0];
    if (current?.value === selection.value) continue;
    next = await appendEntity(next, {
      eventType: 'FACT_RECORDED',
      key: 'fact',
      entity: makeFact(next, {
        key: selection.key,
        value: selection.value,
        observation: selection.value ? `Working incident type includes ${selection.label}.` : `Working incident type does not currently include ${selection.label}.`,
        confidence: 'MEDIUM',
        now
      })
    });
  }
  return next;
}

export function IncidentImpactEditor({ snapshot, evaluation = null, onSaved }: { snapshot: CaseSnapshot; evaluation?: EvaluationResult | null; onSaved: Saved }): React.JSX.Element {
  const [types, setTypes] = useState<string[]>([...snapshot.incident.workingTypes]);
  const [severity, setSeverity] = useState<Severity | ''>(snapshot.incident.severityAccepted ?? '');
  const [services, setServices] = useState('');
  const [users, setUsers] = useState('');
  const [impact, setImpact] = useState('');
  const [confidence, setConfidence] = useState('UNKNOWN');
  const [severityReason, setSeverityReason] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  function toggle(id: string): void {
    setTypes((current) => {
      if (id === 'UNKNOWN') return ['UNKNOWN'];
      const base = current.filter((item) => item !== 'UNKNOWN');
      const next = base.includes(id) ? base.filter((item) => item !== id) : [...base, id];
      return next.length ? next : ['UNKNOWN'];
    });
  }

  async function save(): Promise<void> {
    setSaving(true);
    setMessage('');
    const now = isoNow();
    try {
      let next = snapshot;
      let overrideDecisionId: string | null = null;
      const recommendedSeverity = evaluation?.severity.severity ?? snapshot.incident.severityRecommendation;
      const severityChanged = severity && severity !== snapshot.incident.severityAccepted;
      const requiresOverrideDecision = Boolean(severity && recommendedSeverity && severity !== recommendedSeverity);
      if (severityChanged && (requiresOverrideDecision || severityReason.trim())) {
        if (requiresOverrideDecision && !severityReason.trim()) throw new Error('Severity override requires a short accountable rationale.');
        const decision = makeDecision(next, 'SEVERITY_OVERRIDE', `Accept ${severity.toLowerCase()} severity`, severityReason.trim() || 'Responder accepted the severity after considering impact, uncertainty and escalation criteria.', 'Incident prioritization and escalation use the accepted severity rather than the automatic recommendation.', now);
        next = await appendEntity(next, { eventType: 'DECISION_RECORDED', key: 'decision', entity: decision });
        overrideDecisionId = decision.id;
      }
      next = await appendEntity(next, {
        eventType: 'INCIDENT_DETAILS_UPSERTED',
        key: 'incidentDetails',
        entity: {
          workingTypes: types,
          ...(severity ? { severityAccepted: severity } : {}),
          ...(overrideDecisionId ? { severityOverrideDecisionId: overrideDecisionId, severityOverrideReason: severityReason.trim() || 'Accepted after human review.' } : {}),
          ...(impact.trim() ? { shortObservation: impact.trim() } : {})
        }
      });
      next = await appendScenarioFacts(next, types, now);
      const facts: readonly { key: string; value: string | number; label: string }[] = [
        ...(services.trim() && Number.isFinite(Number(services)) ? [{ key: 'scope.affectedServices', value: Number(services), label: 'affected service count' }] : []),
        ...(users.trim() && Number.isFinite(Number(users)) ? [{ key: 'scope.affectedUsers', value: Number(users), label: 'affected user count' }] : []),
        ...(impact.trim() ? [{ key: 'impact.description', value: impact.trim(), label: 'impact description' }] : []),
        { key: 'impact.confidence', value: confidence, label: 'impact confidence' }
      ];
      for (const item of facts) {
        next = await appendEntity(next, {
          eventType: 'FACT_RECORDED',
          key: 'fact',
          entity: makeFact(next, {
            key: item.key,
            value: item.value,
            observation: `Impact worksheet updated ${item.label}: ${item.value}.`,
            confidence: confidence === 'HIGH' || confidence === 'MEDIUM' || confidence === 'LOW' ? confidence : 'UNKNOWN',
            now
          })
        });
      }
      onSaved(next);
      setMessage('Incident type, scope and impact saved.');
    } catch (error) {
      setMessage(`Not saved — no further changes were applied after the failure point. ${error instanceof Error ? error.message : ''}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="operational-section" data-testid="incident-impact-editor">
      <summary>Incident type, scope, impact and severity</summary>
      <div className="workflow-form">
        <fieldset className="incident-type-picker">
          <legend>Working incident type — select all plausible labels</legend>
          {INCIDENT_TYPE_OPTIONS.map((option) => <label className="check" key={option.id}><input type="checkbox" checked={types.includes(option.id)} onChange={() => toggle(option.id)} /> {option.label}</label>)}
        </fieldset>
        <div className="form-grid">
          <label>Accepted severity
            <select value={severity} onChange={(event) => setSeverity(event.target.value as Severity | '')}>
              <option value="">Use recommendation / not decided</option>
              <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option>
            </select>
          </label>
          <label>Impact confidence
            <select value={confidence} onChange={(event) => setConfidence(event.target.value)}>
              <option>UNKNOWN</option><option>LOW</option><option>MEDIUM</option><option>HIGH</option>
            </select>
          </label>
        </div>
        <div className="form-grid">
          <label>Affected services — count or estimate<input inputMode="numeric" value={services} onChange={(event) => setServices(event.target.value)} placeholder="Unknown is acceptable" /></label>
          <label>Affected users/assets — count or estimate<input inputMode="numeric" value={users} onChange={(event) => setUsers(event.target.value)} placeholder="Unknown is acceptable" /></label>
        </div>
        <label>Current operational impact<textarea value={impact} onChange={(event) => setImpact(event.target.value)} placeholder="What is affected, what still works, safety/privacy/business impact, and what remains uncertain" /></label>
        <label>Severity decision rationale — required when overriding recommendation<input value={severityReason} onChange={(event) => setSeverityReason(event.target.value)} placeholder="Why this severity is accepted despite uncertainty or recommendation" /></label>
        <button type="button" disabled={saving} onClick={() => void save()}>Save incident assessment</button>
        <p role="status">{message}</p>
      </div>
    </details>
  );
}

const ROLE_CHOICES: readonly Role[] = ['INCIDENT_COMMANDER', 'DEPUTY_COMMANDER', 'TECHNICAL_LEAD', 'ANALYST', 'EVIDENCE_CUSTODIAN', 'SYSTEM_OWNER', 'BUSINESS_OWNER', 'IDENTITY_LEAD', 'NETWORK_LEAD', 'CLOUD_LEAD', 'LEGAL', 'PRIVACY_LEAD', 'REGULATORY_OWNER', 'COMMUNICATIONS', 'CONTINUITY_LEAD', 'EXECUTIVE_APPROVER', 'SUPPLIER_LIAISON', 'SCRIBE', 'REVIEWER', 'OBSERVER'];

export function TeamHandoverPanel({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const actor = snapshot.actors[0];
  const [displayName, setDisplayName] = useState(actor?.displayName ?? '');
  const [contact, setContact] = useState(actor?.contactReference ?? '');
  const [roles, setRoles] = useState<Role[]>([...(actor?.roles ?? ['INCIDENT_COMMANDER'])]);
  const [handover, setHandover] = useState('');
  const [nextBriefing, setNextBriefing] = useState('');
  const [wellbeing, setWellbeing] = useState('');
  const [message, setMessage] = useState('');
  if (!actor) return <p>No local responder identity is available.</p>;

  function toggleRole(role: Role): void {
    setRoles((current) => {
      const next = current.includes(role) ? current.filter((item) => item !== role) : [...current, role];
      return next.length ? next : ['INCIDENT_COMMANDER'];
    });
  }

  async function save(): Promise<void> {
    const now = isoNow();
    try {
      const currentActor = actor!;
      const updated: Actor = { ...currentActor, displayName: displayName.trim() || currentActor.displayName, contactReference: contact.trim() || null, roles, updatedAt: now };
      let next = await appendEntity(snapshot, { eventType: 'ACTOR_UPSERTED', key: 'actor', entity: updated });
      const facts = [
        ...(handover.trim() ? [{ key: 'handover.summary', value: handover.trim(), label: 'shift handover summary' }] : []),
        ...(nextBriefing ? [{ key: 'handover.nextBriefingAt', value: new Date(nextBriefing).toISOString(), label: 'next briefing time' }] : []),
        ...(wellbeing.trim() ? [{ key: 'responder.wellbeing', value: wellbeing.trim(), label: 'responder wellbeing/staffing note' }] : [])
      ];
      for (const item of facts) {
        next = await appendEntity(next, { eventType: 'FACT_RECORDED', key: 'fact', entity: makeFact(next, { key: item.key, value: item.value, observation: `${item.label}: ${item.value}`, confidence: 'MEDIUM', now }) });
      }
      onSaved(next);
      setHandover('');
      setMessage('Team and handover information saved. Role attribution remains local and self-asserted.');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  return (
    <details className="operational-section" data-testid="team-handover-panel">
      <summary>Team, roles, wellbeing and shift handover</summary>
      <div className="workflow-form">
        <div className="form-grid">
          <label>Local responder name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></label>
          <label>Contact/reference<input value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Bridge, phone tree reference, or role alias" /></label>
        </div>
        <fieldset className="role-picker"><legend>Roles held locally — one person may hold several</legend>{ROLE_CHOICES.map((role) => <label className="check" key={role}><input type="checkbox" checked={roles.includes(role)} onChange={() => toggleRole(role)} /> {role.replaceAll('_', ' ').toLowerCase()}</label>)}</fieldset>
        <label>Shift handover / current objective<textarea value={handover} onChange={(event) => setHandover(event.target.value)} placeholder="Current objective, active work, blockers, deadlines, decisions pending and changed contacts" /></label>
        <div className="form-grid">
          <label>Next briefing time<input type="datetime-local" value={nextBriefing} onChange={(event) => setNextBriefing(event.target.value)} /></label>
          <label>Staffing / wellbeing note<input value={wellbeing} onChange={(event) => setWellbeing(event.target.value)} placeholder="Fatigue, rotation, coverage or escalation need" /></label>
        </div>
        <button type="button" onClick={() => void save()}>Save team / handover</button>
        <p role="status">{message}</p>
      </div>
    </details>
  );
}

export function CommunicationsPanel({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const [audience, setAudience] = useState('');
  const [purpose, setPurpose] = useState('Status update');
  const [content, setContent] = useState('');
  const [uncertainty, setUncertainty] = useState('');
  const [channel, setChannel] = useState('');
  const [recipient, setRecipient] = useState('');
  const [status, setStatus] = useState<Communication['deliveryStatus']>('DRAFT');
  const [nextUpdate, setNextUpdate] = useState('');
  const [message, setMessage] = useState('');

  async function saveCommunication(existing?: Communication, targetStatus?: Communication['deliveryStatus']): Promise<void> {
    const now = isoNow();
    try {
      let next = snapshot;
      let approvalDecisionId = existing?.approvalDecisionId ?? null;
      const finalStatus = targetStatus ?? status;
      if (finalStatus !== 'DRAFT' && !approvalDecisionId) {
        const approval = makeDecision(next, 'COMMUNICATION_APPROVAL', `Approve communication to ${existing?.audience ?? audience}`, 'Recorded as locally authorized for the stated factual content and uncertainties.', 'Stakeholders receive a controlled incident communication.', now);
        next = await appendEntity(next, { eventType: 'DECISION_RECORDED', key: 'decision', entity: approval });
        approvalDecisionId = approval.id;
      }
      const base = entityBase(next, now);
      const communication: Communication = existing ? {
        ...existing,
        deliveryStatus: finalStatus,
        approvalDecisionId,
        sentAt: ['SENT_UNCONFIRMED', 'ACKNOWLEDGED', 'FAILED'].includes(finalStatus) ? existing.sentAt ?? now : existing.sentAt,
        sender: ['SENT_UNCONFIRMED', 'ACKNOWLEDGED', 'FAILED'].includes(finalStatus) ? existing.sender ?? base.actor.displayName : existing.sender,
        recipientReference: recipient.trim() || existing.recipientReference,
        updatedAt: now
      } : {
        id: base.id, schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: next.incident.caseMode, provenance: base.provenance,
        caseId: next.incident.id, audience, purpose, sensitivityLabel: 'INTERNAL', ownerActorId: base.actor.id,
        factualContent: content, uncertainties: uncertainty.trim() ? [uncertainty.trim()] : [], approvalDecisionId,
        internalTargetAt: nextUpdate ? new Date(nextUpdate).toISOString() : null, externalObligationId: null, channel, draftVersion: '1',
        sentAt: ['SENT_UNCONFIRMED', 'ACKNOWLEDGED', 'FAILED'].includes(finalStatus) ? now : null,
        sender: ['SENT_UNCONFIRMED', 'ACKNOWLEDGED', 'FAILED'].includes(finalStatus) ? base.actor.displayName : null,
        recipientReference: recipient.trim() || null, deliveryStatus: finalStatus
      };
      next = await appendEntity(next, { eventType: 'COMMUNICATION_UPSERTED', key: 'communication', entity: communication });
      onSaved(next);
      if (!existing) { setAudience(''); setContent(''); setUncertainty(''); setChannel(''); setRecipient(''); }
      setMessage(`Communication ${finalStatus.replaceAll('_', ' ').toLowerCase()} recorded. CIRN did not transmit it.`);
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  return (
    <details className="operational-section" data-testid="communications-panel">
      <summary>Stakeholder communications ({snapshot.communications.length})</summary>
      <div className="workflow-form">
        <div className="template-buttons" aria-label="Communication templates">
          <button type="button" className="button-muted" onClick={() => { setPurpose('Executive update'); setContent('Current status: \nImpact: \nActions completed: \nCurrent blockers: \nNext update: '); }}>Executive template</button>
          <button type="button" className="button-muted" onClick={() => { setPurpose('Supplier information request'); setContent('Please preserve relevant logs and confirm: affected tenancy/scope, first observed time, actions already taken, and your next update time.'); }}>Supplier template</button>
          <button type="button" className="button-muted" onClick={() => { setPurpose('Customer holding statement'); setContent('We are investigating a service/security issue. Confirmed facts, customer impact and next update time will be inserted after approval.'); }}>Holding statement</button>
        </div>
        <div className="form-grid">
          <label>Audience<input value={audience} onChange={(event) => setAudience(event.target.value)} required /></label>
          <label>Purpose<input value={purpose} onChange={(event) => setPurpose(event.target.value)} required /></label>
        </div>
        <label>Factual content<textarea value={content} onChange={(event) => setContent(event.target.value)} required /></label>
        <label>Explicit uncertainty / not yet confirmed<input value={uncertainty} onChange={(event) => setUncertainty(event.target.value)} /></label>
        <div className="form-grid">
          <label>Channel<input value={channel} onChange={(event) => setChannel(event.target.value)} required /></label>
          <label>Recipient reference<input value={recipient} onChange={(event) => setRecipient(event.target.value)} /></label>
        </div>
        <div className="form-grid">
          <label>Status<select value={status} onChange={(event) => setStatus(event.target.value as Communication['deliveryStatus'])}><option value="DRAFT">Draft</option><option value="APPROVED">Approved</option><option value="SENT_UNCONFIRMED">Sent — unconfirmed</option><option value="ACKNOWLEDGED">Acknowledged</option><option value="FAILED">Failed</option><option value="NOT_APPLICABLE">Not applicable</option></select></label>
          <label>Next update due<input type="datetime-local" value={nextUpdate} onChange={(event) => setNextUpdate(event.target.value)} /></label>
        </div>
        <button type="button" disabled={!audience.trim() || !content.trim() || !channel.trim()} onClick={() => void saveCommunication()}>Record communication</button>
        {snapshot.communications.length ? <ul className="workstream-list">{snapshot.communications.map((item) => <li key={item.id}><strong>{item.audience}</strong> — {item.deliveryStatus.replaceAll('_', ' ').toLowerCase()}<div className="inline-actions"><button type="button" onClick={() => void saveCommunication(item, 'APPROVED')}>Approve</button><button type="button" onClick={() => void saveCommunication(item, 'SENT_UNCONFIRMED')}>Mark sent</button><button type="button" onClick={() => void saveCommunication(item, 'ACKNOWLEDGED')}>Acknowledged</button><button type="button" onClick={() => void saveCommunication(item, 'FAILED')}>Failed</button></div></li>)}</ul> : null}
        <p role="status">{message}</p>
      </div>
    </details>
  );
}

export function EvidencePanel({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [volatileRisk, setVolatileRisk] = useState(false);
  const [expiry, setExpiry] = useState('');
  const [status, setStatus] = useState<EvidenceRecord['preservationStatus']>('REQUESTED');
  const [message, setMessage] = useState('');

  async function saveEvidence(): Promise<void> {
    const now = isoNow();
    const actor = snapshot.actors[0];
    if (!actor) return;
    try {
      const evidence = registerEvidence({
        caseId: snapshot.incident.id, title, description: description || 'Operator-registered external evidence reference.', classes: ['INCIDENT_MATERIAL'], scopeId: null,
        source: 'CIRN operator', sourceSystemOwner: 'Not yet recorded', originalOrWorkingCopy: 'UNKNOWN', collectionMethod: 'External preservation reference', authorityPurpose: 'Incident investigation', observedAt: null, collectedAt: null, timezone: 'UTC', externalLocationReference: location,
        sensitivity: 'UNKNOWN', accessRestrictions: [], preservationStatus: status, sizeBytes: null, mimeType: null, hashAlgorithm: null, hashDigest: null, hashStatus: 'NOT_COMPUTED', volatileDataRisk: volatileRisk, expectedExpiryAt: expiry ? new Date(expiry).toISOString() : null, acquisitionLimitations: [], relatedActionIds: [], relatedDecisionIds: [], parentEvidenceId: null
      }, actor, now);
      const next = await appendEntity(snapshot, { eventType: 'EVIDENCE_REGISTERED', key: 'evidence', entity: evidence });
      onSaved(next);
      setTitle(''); setLocation(''); setDescription('');
      setMessage('Evidence reference registered. Preservation remains externally owned.');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  async function updateEvidence(item: EvidenceRecord, patch: Partial<EvidenceRecord>): Promise<void> {
    try {
      const next = await appendEntity(snapshot, { eventType: 'EVIDENCE_REGISTERED', key: 'evidence', entity: { ...item, ...patch, updatedAt: isoNow() } });
      onSaved(next);
      setMessage(`Evidence ${item.title} updated.`);
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  async function recordVerification(item: EvidenceRecord): Promise<void> {
    const now = isoNow();
    const base = entityBase(snapshot, now);
    const custody: CustodyEvent = {
      id: base.id, schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, evidenceId: item.id, eventType: 'VERIFIED', fromCustodianActorId: item.custodyOwnerActorId, toCustodianActorId: null,
      transferAt: now, purpose: 'Responder recorded evidence verification or hash match externally.', locationReference: item.externalLocationReference,
      sealReference: null, hashVerificationStatus: item.hashDigest ? 'MATCHED' : 'NOT_COMPUTED', actorId: base.actor.id, acknowledgment: 'Recorded locally as self-asserted verification.', correctsCustodyEventId: null
    };
    try {
      let next = await appendEntity(snapshot, { eventType: 'CUSTODY_EVENT_RECORDED', key: 'custodyEvent', entity: custody });
      const updated = snapshot.evidence.find((candidate) => candidate.id === item.id) ?? item;
      next = await appendEntity(next, { eventType: 'EVIDENCE_REGISTERED', key: 'evidence', entity: { ...updated, preservationStatus: 'INDEPENDENTLY_VERIFIED', hashStatus: item.hashDigest ? 'VERIFIED' : updated.hashStatus, updatedAt: now } });
      onSaved(next);
      setMessage('Evidence verification recorded.');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  return (
    <details className="operational-section" data-testid="evidence-panel">
      <summary>Evidence, volatile data and custody ({snapshot.evidence.length})</summary>
      <div className="workflow-form">
        <div className="form-grid">
          <label>Evidence title<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
          <label>External preservation reference<input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Repository, ticket, forensic image or log location" /></label>
        </div>
        <label>Description / acquisition limitation<input value={description} onChange={(event) => setDescription(event.target.value)} /></label>
        <div className="form-grid">
          <label>Preservation status<select value={status} onChange={(event) => setStatus(event.target.value as EvidenceRecord['preservationStatus'])}><option value="NOT_REQUESTED">Not requested</option><option value="REQUESTED">Requested</option><option value="CONFIRMED_EXTERNALLY">Confirmed externally</option><option value="INDEPENDENTLY_VERIFIED">Independently verified</option><option value="FAILED">Failed</option><option value="UNKNOWN">Unknown</option></select></label>
          <label>Volatile / expiry time<input type="datetime-local" value={expiry} onChange={(event) => setExpiry(event.target.value)} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={volatileRisk} onChange={(event) => setVolatileRisk(event.target.checked)} /> Time-sensitive or volatile</label>
        <button type="button" disabled={!title.trim() || !location.trim()} onClick={() => void saveEvidence()}>Register evidence</button>
        {snapshot.evidence.length ? <ul className="workstream-list">{snapshot.evidence.map((item) => <li key={item.id}><strong>{item.title}</strong> — {item.preservationStatus.replaceAll('_', ' ').toLowerCase()}{item.expectedExpiryAt ? ` · expires ${new Date(item.expectedExpiryAt).toLocaleString()}` : ''}<div className="inline-actions"><button type="button" onClick={() => void updateEvidence(item, { preservationStatus: 'CONFIRMED_EXTERNALLY' })}>Confirmed externally</button><button type="button" onClick={() => void recordVerification(item)}>Verified</button><button type="button" onClick={() => void updateEvidence(item, { preservationStatus: 'FAILED' })}>Failed</button></div></li>)}</ul> : null}
        <LegalHoldRecorder snapshot={snapshot} onSaved={onSaved} />
        <p role="status">{message}</p>
      </div>
    </details>
  );
}

function LegalHoldRecorder({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const [scope, setScope] = useState('');
  const [reason, setReason] = useState('');
  const [issuer, setIssuer] = useState('');
  const [message, setMessage] = useState('');
  async function save(): Promise<void> {
    const now = isoNow();
    const base = entityBase(snapshot, now);
    const hold: LegalHold = {
      id: base.id, schemaVersion: 1, createdAt: now, updatedAt: now, caseMode: snapshot.incident.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, scope, reason, issuer, authority: 'Self-asserted legal or organizational instruction; verify externally.', effectiveAt: now,
      custodianNoticeAt: now, releaseAuthority: 'Not yet assigned', releasedAt: null, reviewEvents: [], active: true
    };
    try {
      const next = await appendEntity(snapshot, { eventType: 'LEGAL_HOLD_RECORDED', key: 'legalHold', entity: hold });
      onSaved(next);
      setScope(''); setReason(''); setIssuer('');
      setMessage('Legal hold recorded.');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }
  return <div className="quick-update"><h4>Legal hold</h4><div className="form-grid"><label>Scope<input value={scope} onChange={(event) => setScope(event.target.value)} /></label><label>Issuer<input value={issuer} onChange={(event) => setIssuer(event.target.value)} /></label></div><label>Reason<input value={reason} onChange={(event) => setReason(event.target.value)} /></label><button type="button" disabled={!scope.trim() || !reason.trim() || !issuer.trim()} onClick={() => void save()}>Record hold</button><p role="status">{message}</p>{snapshot.legalHolds.length ? <p>{snapshot.legalHolds.filter((hold) => hold.active).length} active hold{snapshot.legalHolds.filter((hold) => hold.active).length === 1 ? '' : 's'}.</p> : null}</div>;
}

export function ServiceRecoveryPanel({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const [serviceName, setServiceName] = useState('');
  const [criticality, setCriticality] = useState<ServiceTrack['criticality']>('UNKNOWN');
  const [trackId, setTrackId] = useState('');
  const [trackState, setTrackState] = useState<ServiceTrack['state']>('RECOVERY_IN_PROGRESS');
  const [acceptanceNote, setAcceptanceNote] = useState('');
  const [message, setMessage] = useState('');

  async function addServiceTrack(): Promise<void> {
    const base = entityBase(snapshot);
    const serviceTrack: ServiceTrack = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: snapshot.incident.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, serviceName: serviceName.trim(), serviceReference: null, criticality, state: 'IDENTIFIED', containmentPosition: 'Not yet assessed.', restorationBasis: 'Not yet assessed.', identityTrustAssessment: 'Unknown.', functionalCheckResult: 'Not tested.', securityControlCheckResult: 'Not tested.', reconciliationResult: 'Not assessed.', monitoringOwnerActorId: null, technicalAcceptanceDecisionId: null, businessAcceptanceDecisionId: null, residualRisk: 'Unknown.', rollbackPlan: 'Not defined.', escalationTriggers: []
    };
    try {
      const next = await appendEntity(snapshot, { eventType: 'SERVICE_TRACK_UPSERTED', key: 'serviceTrack', entity: serviceTrack });
      onSaved(next);
      setServiceName('');
      setMessage(`Service ${serviceTrack.serviceName} added.`);
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  async function updateServiceTrack(): Promise<void> {
    const track = snapshot.serviceTracks.find((candidate) => candidate.id === trackId);
    if (!track) return;
    const now = isoNow();
    try {
      let next = snapshot;
      let technicalId = track.technicalAcceptanceDecisionId;
      let businessId = track.businessAcceptanceDecisionId;
      if (trackState === 'ACCEPTED') {
        if (!acceptanceNote.trim()) throw new Error('Acceptance requires functional/security validation evidence or rationale.');
        if (!technicalId) {
          const decision = makeDecision(next, 'RECOVERY_ACCEPTANCE', `Technical recovery acceptance — ${track.serviceName}`, acceptanceNote, 'Technical validation supports restoration to the recorded service state.', now);
          next = await appendEntity(next, { eventType: 'DECISION_RECORDED', key: 'decision', entity: decision });
          technicalId = decision.id;
        }
        if (!businessId) {
          const decision = makeDecision(next, 'RECOVERY_ACCEPTANCE', `Business recovery acceptance — ${track.serviceName}`, acceptanceNote, 'Business/service ownership accepts restoration and residual risk.', now);
          next = await appendEntity(next, { eventType: 'DECISION_RECORDED', key: 'decision', entity: decision });
          businessId = decision.id;
        }
      }
      const base = entityBase(next, now);
      const nextTrack: ServiceTrack = {
        ...track,
        state: trackState,
        monitoringOwnerActorId: trackState === 'MONITORING' || trackState === 'ACCEPTED' ? base.actor.id : track.monitoringOwnerActorId,
        technicalAcceptanceDecisionId: technicalId,
        businessAcceptanceDecisionId: businessId,
        functionalCheckResult: acceptanceNote || track.functionalCheckResult,
        securityControlCheckResult: acceptanceNote || track.securityControlCheckResult,
        reconciliationResult: acceptanceNote || track.reconciliationResult,
        updatedAt: now
      };
      next = await appendEntity(next, { eventType: 'SERVICE_TRACK_UPSERTED', key: 'serviceTrack', entity: nextTrack });
      onSaved(next);
      setMessage(`Service ${track.serviceName} updated to ${trackState.replaceAll('_', ' ').toLowerCase()}.`);
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  return (
    <div className="operational-records" data-testid="service-recovery-panel">
      <div className="form-grid">
        <label>Service name<input value={serviceName} onChange={(event) => setServiceName(event.target.value)} placeholder="Identity, email, customer portal" /></label>
        <label>Criticality<select value={criticality} onChange={(event) => setCriticality(event.target.value as ServiceTrack['criticality'])}><option>UNKNOWN</option><option>CRITICAL</option><option>HIGH</option><option>NORMAL</option><option>LOW</option></select></label>
        <button type="button" disabled={!serviceName.trim()} onClick={() => void addServiceTrack()}>Add service</button>
      </div>
      {snapshot.serviceTracks.length ? (
        <div className="quick-update">
          <label>Service<select data-testid="service-select" value={trackId} onChange={(event) => setTrackId(event.target.value)}><option value="">Select service</option>{snapshot.serviceTracks.map((track) => <option key={track.id} value={track.id}>{track.serviceName}</option>)}</select></label>
          <label>Recovery state<select value={trackState} onChange={(event) => setTrackState(event.target.value as ServiceTrack['state'])}><option value="RECOVERY_IN_PROGRESS">Recovery in progress</option><option value="MONITORING">Monitoring</option><option value="ACCEPTED">Accepted</option><option value="HANDED_OVER">Handed over</option><option value="CONTAINED">Contained</option><option value="NOT_APPLICABLE">Not applicable</option></select></label>
          <label>Validation evidence / acceptance rationale<input value={acceptanceNote} onChange={(event) => setAcceptanceNote(event.target.value)} placeholder="Functional, security and reconciliation checks" /></label>
          {trackState === 'ACCEPTED' ? <p className="attention-text">CIRN will record technical and business recovery-acceptance decisions before accepting the service.</p> : null}
          <button type="button" disabled={!trackId} onClick={() => void updateServiceTrack()}>Save recovery state</button>
        </div>
      ) : null}
      {snapshot.serviceTracks.length ? <ul className="compact-list">{snapshot.serviceTracks.map((track) => <li key={track.id}>{track.serviceName}: {track.state.replaceAll('_', ' ').toLowerCase()}</li>)}</ul> : null}
      <p role="status">{message}</p>
    </div>
  );
}

export function ClosureLearningPanel({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const blockers = closureBlockers(snapshot);
  const [message, setMessage] = useState('');
  async function markReviewComplete(): Promise<void> {
    try {
      const next = await appendPayloadEvent(snapshot, { eventType: 'PHASE_STATE_CHANGED', payload: { phase: 'POST_INCIDENT_REVIEW', state: 'COMPLETE', reason: 'Responder recorded that post-incident review and improvement handover are complete.' } });
      onSaved(next);
      setMessage('Post-incident review marked complete.');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }
  return (
    <div className="operational-records" data-testid="closure-learning-panel">
      <h4>Closure gate</h4>
      {blockers.length ? <ul className="blocker-list">{blockers.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="success-text">No deterministic closure blockers are currently detected. Closure remains an accountable human decision.</p>}
      <button type="button" className="button-secondary" onClick={() => void markReviewComplete()}>Mark post-incident review complete</button>
      <details><summary>Create improvement action</summary><CorrectiveActionRecorder snapshot={snapshot} onSaved={onSaved} /></details>
      <details><summary>Record closure decision</summary><DecisionRecorder snapshot={snapshot} kind="CLOSURE" title="Record closure decision" help="Closure should be an accountable decision after recovery acceptance, evidence handling and review obligations are understood." onSaved={onSaved} /></details>
      <p role="status">{message}</p>
    </div>
  );
}

export function RegulatorySummaryPanel({ snapshot, evaluation }: { snapshot: CaseSnapshot; evaluation: EvaluationResult | null }): React.JSX.Element {
  const clocks = evaluation?.clocks ?? [];
  const urgent = clocks.filter((clock) => ['DUE_SOON', 'OVERDUE'].includes(clock.currentState));
  return (
    <details className="operational-section" data-testid="regulatory-summary-panel">
      <summary>Regulatory clocks and assessment ({clocks.length})</summary>
      {urgent.length ? <p className="attention-text">{urgent.length} clock{urgent.length === 1 ? ' is' : 's are'} due soon or overdue. Treat provisional results as assessment support, not legal conclusions.</p> : null}
      <DeadlineList clocks={clocks} zone="UTC" />
      <p><a href={`#/case/${snapshot.incident.id}/legal`}>Open detailed regulatory worksheet</a></p>
      <p className="muted">The detailed worksheet remains assessor-owned. Use it to record entity applicability, trigger status, anchors and submissions.</p>
    </details>
  );
}

export function BlockerResolutionPanel({ model }: { model: NavigatorModel }): React.JSX.Element | null {
  if (!model.blockedActions.length) return null;
  const alternatives = model.outstandingActions.filter((item) => item.state !== 'BLOCKED').slice(0, 3);
  return (
    <section className="navigator-panel blocker-panel" aria-labelledby="blocker-title" data-testid="blocker-panel">
      <h2 id="blocker-title">Resolve blockers</h2>
      {model.blockedActions.map((item) => (
        <article className="blocker-card" key={item.key}>
          <h3>{item.title}</h3>
          <p><strong>Why blocked:</strong> {item.instance?.deferredReason ?? 'No reason recorded.'}</p>
          <p><strong>Owner role:</strong> {item.ownerRole.replaceAll('_', ' ').toLowerCase()}</p>
          <p><strong>Next useful step:</strong> identify who can remove the blocker, what information/approval/access is required, and when it will be reviewed.</p>
        </article>
      ))}
      {alternatives.length ? <div><h3>Safe parallel work while blocked</h3><ul>{alternatives.map((item) => <li key={item.key}>{item.title}</li>)}</ul></div> : null}
    </section>
  );
}

export function TimelineNotePanel({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  async function save(): Promise<void> {
    const now = isoNow();
    try {
      const next = await appendEntity(snapshot, { eventType: 'FACT_RECORDED', key: 'fact', entity: makeFact(snapshot, { key: `timeline.note.${now}`, value: note.trim(), observation: `Manual timeline note: ${note.trim()}`, confidence: 'MEDIUM', now }) });
      onSaved(next);
      setNote('');
      setMessage('Timeline note recorded as an attributed, append-only entry.');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }
  return <form className="quick-update" onSubmit={(event) => { event.preventDefault(); void save(); }}><label>Add manual timeline note<textarea value={note} onChange={(event) => setNote(event.target.value)} required placeholder="Decision, external event, briefing, or correction context" /></label><button type="submit" disabled={!note.trim()}>Add timeline note</button><p role="status">{message}</p></form>;
}


export function TrainingExercisePanel({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element | null {
  const [message, setMessage] = useState('');
  const [, setClockVersion] = useState(0);
  const fixture = TRAINING_FIXTURES.find((candidate) => snapshot.incident.title === candidate.title) ?? TRAINING_FIXTURES[0] ?? null;
  if (snapshot.incident.caseMode !== 'TRAINING' || !fixture) return null;
  const startMs = Date.parse(snapshot.incident.createdAt);
  const elapsedMinutes = Math.max(0, Math.floor((Date.parse(exerciseClock.now()) - startMs) / 60_000));
  const releasedKeys = new Set(snapshot.facts.filter((fact) => fact.status !== 'SUPERSEDED').map((fact) => fact.key));
  const firstResponseAt = snapshot.actionInstances.map((item) => item.updatedAt).sort()[0] ?? null;
  const orientationMinutes = firstResponseAt ? Math.max(0, Math.round((Date.parse(firstResponseAt) - startMs) / 60_000)) : null;

  async function release(inject: TrainingInject): Promise<void> {
    const now = isoNow();
    try {
      let next = await appendEntity(snapshot, {
        eventType: 'FACT_RECORDED',
        key: 'fact',
        entity: makeFact(snapshot, {
          key: inject.factKey,
          value: inject.value,
          status: inject.value === null ? 'UNKNOWN' : 'CONFIRMED',
          confidence: 'HIGH',
          observation: `Synthetic timed inject ${inject.id}: ${inject.operatorPrompt}`,
          now
        })
      });
      next = await appendEntity(next, {
        eventType: 'FACT_RECORDED',
        key: 'fact',
        entity: makeFact(next, {
          key: `training.inject.${inject.id}.released`,
          value: true,
          status: 'CONFIRMED',
          confidence: 'HIGH',
          observation: `Released at exercise minute ${elapsedMinutes}.`,
          now
        })
      });
      onSaved(next);
      setMessage(`Inject ${inject.id} released.`);
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  return (
    <section className="navigator-panel training-exercise" aria-labelledby="training-exercise-title">
      <p className="cirn-eyebrow">Training — synthetic data</p>
      <h3 id="training-exercise-title">Timed exercise injects</h3>
      <dl className="detail-grid">
        <div><dt>Exercise elapsed</dt><dd>{elapsedMinutes} min</dd></div>
        <div><dt>Exercise time</dt><dd>{exerciseClock.now()}</dd></div>
        <div><dt>Time to first recorded response</dt><dd>{orientationMinutes === null ? 'Not yet recorded' : `${orientationMinutes} min`}</dd></div>
      </dl>
      <div className="action-buttons">
        <button type="button" className="button-muted" onClick={() => { exerciseClock.pause(); setClockVersion((version) => version + 1); }}>Pause</button>
        <button type="button" className="button-muted" onClick={() => { exerciseClock.resume(); setClockVersion((version) => version + 1); }}>Resume</button>
        <button type="button" className="button-muted" onClick={() => { exerciseClock.setSpeed(10); setClockVersion((version) => version + 1); }}>10× speed</button>
        <button type="button" className="button-secondary" onClick={() => { exerciseClock.advanceMinutes(30); setClockVersion((version) => version + 1); }}>Advance 30 minutes</button>
      </div>
      <ol className="compact-list">
        {fixture.injects.map((inject) => {
          const released = releasedKeys.has(`training.inject.${inject.id}.released`) || releasedKeys.has(inject.factKey);
          const due = elapsedMinutes >= inject.atOffsetMinutes;
          return <li key={inject.id}>
            <strong>T+{inject.atOffsetMinutes}m — {inject.title}.</strong> {inject.operatorPrompt}{' '}
            {released ? <span className="status-label status-completed">Released</span> : due ? <button type="button" className="button-secondary" onClick={() => void release(inject)}>Release inject</button> : <span className="status-label">Not due yet</span>}
          </li>;
        })}
      </ol>
      <p role="status">{message}</p>
    </section>
  );
}

export function CorrectionPanel({ snapshot, onSaved }: { snapshot: CaseSnapshot; onSaved: Saved }): React.JSX.Element {
  const facts = [...new Map(snapshot.facts.filter((fact) => fact.status !== 'SUPERSEDED').map((fact) => [fact.key, fact])).values()].sort((left, right) => left.key.localeCompare(right.key));
  const [factKey, setFactKey] = useState('');
  const [value, setValue] = useState<'true' | 'false' | 'unknown' | 'text'>('true');
  const [textValue, setTextValue] = useState('');
  const [note, setNote] = useState('');
  const [decisionId, setDecisionId] = useState('');
  const [decisionCorrection, setDecisionCorrection] = useState('');
  const [message, setMessage] = useState('');

  async function correctFact(): Promise<void> {
    const fact = facts.find((item) => item.key === factKey);
    if (!fact) return;
    const now = isoNow();
    const correctedValue = value === 'unknown' ? null : value === 'true' ? true : value === 'false' ? false : textValue.trim();
    try {
      const next = await appendEntity(snapshot, {
        eventType: 'FACT_RECORDED',
        key: 'fact',
        entity: makeFact(snapshot, {
          key: fact.key,
          value: correctedValue,
          status: correctedValue === null ? 'UNKNOWN' : 'CONFIRMED',
          confidence: 'MEDIUM',
          observation: `Correction to ${fact.key}: ${note.trim() || 'responder corrected the prior assessment.'}`,
          scopeId: fact.scopeId,
          now
        })
      });
      onSaved(next);
      setNote('');
      setMessage('Fact correction appended; the prior entry remains in the journal.');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  async function correctDecision(): Promise<void> {
    const decision = snapshot.decisions.find((item) => item.id === decisionId);
    if (!decision || !decisionCorrection.trim()) return;
    const now = isoNow();
    try {
      const correction = makeDecision(snapshot, 'OTHER', `Correction or superseding decision — ${decision.title}`, `Corrects or supersedes decision ${decision.id}. ${decisionCorrection.trim()}`, 'The response record preserves the original decision and the corrected accountable position.', now);
      const next = await appendEntity(snapshot, { eventType: 'DECISION_RECORDED', key: 'decision', entity: correction });
      onSaved(next);
      setDecisionCorrection('');
      setMessage('Superseding decision recorded; the original decision remains in the journal.');
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  return (
    <details className="operational-section" data-testid="correction-panel">
      <summary>Correct or supersede prior information</summary>
      <div className="workflow-form">
        <h4>Correct a fact or timeline note</h4>
        <label>Fact to correct<select value={factKey} onChange={(event) => setFactKey(event.target.value)}><option value="">Select fact</option>{facts.map((fact) => <option key={fact.key} value={fact.key}>{fact.key} — revision {fact.revision}</option>)}</select></label>
        <div className="form-grid">
          <label>Corrected answer<select value={value} onChange={(event) => setValue(event.target.value as typeof value)}><option value="true">Yes / true</option><option value="false">No / false</option><option value="unknown">Unknown</option><option value="text">Text/value</option></select></label>
          {value === 'text' ? <label>Text value<input value={textValue} onChange={(event) => setTextValue(event.target.value)} /></label> : null}
        </div>
        <label>Correction reason<input value={note} onChange={(event) => setNote(event.target.value)} required /></label>
        <button type="button" disabled={!factKey || !note.trim() || (value === 'text' && !textValue.trim())} onClick={() => void correctFact()}>Append fact correction</button>
        <h4>Supersede a decision</h4>
        <label>Decision<select value={decisionId} onChange={(event) => setDecisionId(event.target.value)}><option value="">Select decision</option>{snapshot.decisions.map((decision) => <option key={decision.id} value={decision.id}>{decision.kind.replaceAll('_', ' ').toLowerCase()} — {decision.title}</option>)}</select></label>
        <label>Corrected or superseding position<textarea value={decisionCorrection} onChange={(event) => setDecisionCorrection(event.target.value)} /></label>
        <button type="button" disabled={!decisionId || !decisionCorrection.trim()} onClick={() => void correctDecision()}>Record superseding decision</button>
        <p role="status">{message}</p>
      </div>
    </details>
  );
}
