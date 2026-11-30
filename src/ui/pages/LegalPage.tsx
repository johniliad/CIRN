import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { loadBundledPack } from '@/packs';
import { makeCaseService } from '@/services/caseService';
import { SystemClock } from '@/time/clock';
import { parseInstant } from '@/time/parse';
import type { EvaluationResult } from '@/rules/engine';
import { DeadlineList } from '@/ui/components/DeadlineList';
import { loadLocalCase } from '@/storage/cases';
import type { CaseSnapshot, TimestampFact } from '@/domain/types';
import type { ConfidenceLevel, TimestampPrecision } from '@/domain/enums';
import type { EntityContext, LegalEntityRole, LegalProfile, SubmissionRecord } from '@/domain/legalTypes';
import { legalPackByKey, loadObligationDefinitions } from '@/legal/packs';
import { profileFromEvaluation } from '@/legal/applicability';
import { validateSubmission } from '@/legal/submissions';
import { appendEntity, entityBase } from '@/ui/journal';
import { makeFact } from '@/ui/facts';
import { newId } from '@/app/ids';

const REGULATED_ROLES: readonly LegalEntityRole[] = ['CONTROLLER', 'PROCESSOR', 'MANUFACTURER', 'DIGITAL_PROVIDER', 'FINANCIAL_ENTITY', 'NIS2_ENTITY', 'CUSTOM'];
const TIMESTAMP_PRECISIONS: readonly TimestampPrecision[] = ['INSTANT', 'MINUTE', 'HOUR', 'DAY', 'RANGE', 'UNKNOWN'];
const CONFIDENCE_LEVELS: readonly ConfidenceLevel[] = ['LOW', 'MEDIUM', 'HIGH', 'UNKNOWN'];
const ACKNOWLEDGEMENT_MEANINGS: readonly SubmissionRecord['acknowledgementMeaning'][] = ['NOT_RECEIVED', 'UNKNOWN', 'RECEIPT_ONLY', 'ACKNOWLEDGED'];

function splitList(value: string): readonly string[] {
  return value.split(/[\n,]/u).map((item) => item.trim()).filter(Boolean);
}

function optionalInstant(input: string): string | null {
  return input.trim() ? parseInstant(input) : null;
}

function zoneFromInput(input: string, fallback: string): string {
  return input.match(/\[([^\]]+)\]\s*$/u)?.[1] ?? fallback;
}

function timestampHelp(example = '2026-01-31T14:30:00+02:00[Europe/Athens]'): string {
  return `Use an explicit offset or IANA zone, for example ${example}. CIRN stores the UTC instant and preserves the original input.`;
}

export function LegalPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const [snapshot, setSnapshot] = useState<CaseSnapshot | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [message, setMessage] = useState('');
  const [entityName, setEntityName] = useState('');
  const [countries, setCountries] = useState('GR');
  const [serviceCountries, setServiceCountries] = useState('');
  const [sectors, setSectors] = useState('');
  const [services, setServices] = useState('');
  const [regulatedRoles, setRegulatedRoles] = useState<readonly LegalEntityRole[]>([]);
  const [sizeClass, setSizeClass] = useState<EntityContext['sizeClass']>('UNKNOWN');
  const [exemptionsClaimed, setExemptionsClaimed] = useState('');
  const [supervisoryRelationships, setSupervisoryRelationships] = useState('');
  const [contracts, setContracts] = useState('');
  const [assessmentNotes, setAssessmentNotes] = useState('');
  const [reviewAt, setReviewAt] = useState('');
  const [profileKey, setProfileKey] = useState('NIS2');
  const [trigger, setTrigger] = useState<LegalProfile['incidentTriggerStatus']>('POSSIBLE');
  const [anchorAt, setAnchorAt] = useState('');
  const [anchorZone, setAnchorZone] = useState('UTC');
  const [anchorPrecision, setAnchorPrecision] = useState<TimestampPrecision>('MINUTE');
  const [anchorConfidence, setAnchorConfidence] = useState<ConfidenceLevel>('MEDIUM');
  const [anchorRangeStart, setAnchorRangeStart] = useState('');
  const [anchorRangeEnd, setAnchorRangeEnd] = useState('');
  const [anchorSemantic, setAnchorSemantic] = useState('detection_time');
  const [anchorRationale, setAnchorRationale] = useState('');
  const [obligationId, setObligationId] = useState('');
  const [version, setVersion] = useState('1');
  const [channel, setChannel] = useState('');
  const [sender, setSender] = useState('');
  const [recipientReference, setRecipientReference] = useState('');
  const [submittedAt, setSubmittedAt] = useState('');
  const [receiptReceivedAt, setReceiptReceivedAt] = useState('');
  const [receiptReference, setReceiptReference] = useState('');
  const [acknowledgementMeaning, setAcknowledgementMeaning] = useState<SubmissionRecord['acknowledgementMeaning']>('NOT_RECEIVED');
  const [followUpRequired, setFollowUpRequired] = useState(true);
  const [submissionNotes, setSubmissionNotes] = useState('');
  const [euPresence, setEuPresence] = useState('unknown');
  const [essentialService, setEssentialService] = useState('unknown');
  const [financialEntity, setFinancialEntity] = useState('unknown');
  const [personalDataInvolved, setPersonalDataInvolved] = useState('unknown');
  const [productManufacturer, setProductManufacturer] = useState('unknown');
  const obligations = loadObligationDefinitions();
  const selectedPack = legalPackByKey(profileKey);
  const reportingRoutes = selectedPack?.reportingRoutes ?? [];

  async function refresh(caseId: string): Promise<void> {
    const loaded = await loadLocalCase(caseId);
    const evaluated = await makeCaseService(loadBundledPack()).evaluate(caseId, new SystemClock());
    setSnapshot(loaded); setEvaluation(evaluated);
  }
  useEffect(() => { if (id) void refresh(id).catch((error: Error) => setMessage(error.message)); }, [id]);

  function toggleRegulatedRole(role: LegalEntityRole, checked: boolean): void {
    setRegulatedRoles((current) => checked ? [...new Set([...current, role])] : current.filter((item) => item !== role));
  }

  function guidedProfiles(): readonly string[] {
    const profiles: string[] = [];
    if ((euPresence !== 'no' && essentialService !== 'no') || essentialService === 'yes') profiles.push('NIS2');
    if (financialEntity === 'yes') profiles.push('DORA');
    if (personalDataInvolved !== 'no') profiles.push('GDPR');
    if (productManufacturer === 'yes') profiles.push('CRA');
    return [...new Set(profiles)];
  }

  async function recordGuidedTriage(): Promise<void> {
    if (!snapshot) return;
    const now = new Date().toISOString();
    const answers = [
      ['legal.prescreen.euPresence', euPresence, 'Does the entity operate in or provide services into the EU/EEA?'],
      ['legal.prescreen.essentialOrImportantService', essentialService, 'Could the entity provide an essential, important, critical or continuity-relevant service?'],
      ['legal.prescreen.financialEntity', financialEntity, 'Is the entity part of the regulated financial sector?'],
      ['legal.prescreen.personalDataInvolved', personalDataInvolved, 'Could personal data be exposed, altered, unavailable or otherwise affected?'],
      ['legal.prescreen.productManufacturer', productManufacturer, 'Is the entity a manufacturer or responsible digital-product actor?']
    ] as const;
    try {
      let next = snapshot;
      for (const [key, value, observation] of answers) {
        next = await appendEntity(next, {
          eventType: 'FACT_RECORDED',
          key: 'fact',
          entity: makeFact(next, { key, value, observation: `Guided regulatory pre-screen answer — ${observation}: ${value}.`, confidence: value === 'unknown' ? 'UNKNOWN' : 'MEDIUM', now })
        });
      }
      const suggested = guidedProfiles();
      if (suggested[0]) setProfileKey(suggested[0]);
      if (personalDataInvolved === 'yes' || essentialService === 'yes' || financialEntity === 'yes') setTrigger('POSSIBLE');
      setMessage(`Guided pre-screen recorded. Suggested reviewer worksheet${suggested.length === 1 ? '' : 's'}: ${suggested.length ? suggested.join(', ') : 'none indicated; unknowns may still require review'}. This is not a legal conclusion.`);
    } catch (error) {
      setMessage(`Not saved — please retry. ${error instanceof Error ? error.message : ''}`);
    }
  }

  async function assessProfile(): Promise<void> {
    if (!snapshot) return;
    const pack = legalPackByKey(profileKey);
    if (!pack) throw new Error('Unknown legal profile.');
    const base = entityBase(snapshot);
    const context: EntityContext = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      organizationId: snapshot.incident.organizationId ?? newId(), legalEntityName: entityName,
      establishmentCountries: splitList(countries), serviceCountries: splitList(serviceCountries), sectors: splitList(sectors), services: splitList(services),
      regulatedRoles, sizeClass, exemptionsClaimed: splitList(exemptionsClaimed), supervisoryRelationships: splitList(supervisoryRelationships), contracts: splitList(contracts),
      assessorActorId: base.actor.id, assessedAt: base.createdAt, sources: pack.sourceIds,
      notes: assessmentNotes.trim() || 'Operator-entered applicability worksheet; review required.'
    };
    const next = await appendEntity(snapshot, { eventType: 'ENTITY_CONTEXT_UPSERTED', key: 'entityContext', entity: context });
    const profileBase = entityBase(next);
    const profile = profileFromEvaluation(pack, context, {
      id: profileBase.id, schemaVersion: 1, createdAt: profileBase.createdAt, updatedAt: profileBase.updatedAt, caseMode: profileBase.caseMode, provenance: profileBase.provenance,
      assessorActorId: base.actor.id, assessedAt: base.createdAt, reviewAt: optionalInstant(reviewAt)
    });
    const reviewed = { ...profile, incidentTriggerStatus: trigger };
    const withProfile = await appendEntity(next, { eventType: 'LEGAL_PROFILE_UPSERTED', key: 'legalProfile', entity: reviewed });
    await refresh(withProfile.incident.id); setMessage(`${pack.name} assessment recorded as ${reviewed.status}; unresolved questions remain reviewer-owned.`);
  }

  async function recordAnchor(): Promise<void> {
    if (!snapshot) return;
    const base = entityBase(snapshot);
    const range = anchorPrecision === 'RANGE';
    const unknown = anchorPrecision === 'UNKNOWN';
    const instant = unknown || range ? null : parseInstant(anchorAt);
    const fact: TimestampFact = {
      id: newId(), schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, kind: 'LEGAL_DEADLINE_ANCHOR', utcInstant: instant, originalInput: anchorAt,
      zone: zoneFromInput(anchorAt, anchorZone), precision: anchorPrecision, confidence: anchorConfidence,
      rangeStartUtc: range ? parseInstant(anchorRangeStart) : null, rangeEndUtc: range ? parseInstant(anchorRangeEnd) : null,
      actorId: base.actor.id, rationale: `${anchorSemantic}: ${anchorRationale}`, revision: 1
    };
    const next = await appendEntity(snapshot, { eventType: 'TIMESTAMP_FACT_RECORDED', key: 'timestampFact', entity: fact });
    await refresh(next.incident.id); setMessage('Deadline anchor timestamp recorded; clock derivation remains provisional until reviewer confirmation.');
  }

  async function recordSubmission(): Promise<void> {
    if (!snapshot) return;
    const base = entityBase(snapshot);
    const submittedInstant = optionalInstant(submittedAt);
    const receiptInstant = optionalInstant(receiptReceivedAt);
    const submission: SubmissionRecord = {
      id: base.id, schemaVersion: 1, createdAt: base.createdAt, updatedAt: base.updatedAt, caseMode: base.caseMode, provenance: base.provenance,
      caseId: snapshot.incident.id, obligationId, contentVersion: version, channel,
      submittedAt: submittedInstant, sender: sender.trim() || base.actor.displayName, recipientReference: recipientReference.trim() || null,
      receiptReceivedAt: receiptInstant, receiptReference: receiptReference.trim() || null,
      acknowledgementMeaning, followUpRequired,
      notes: submissionNotes.trim() || 'Operator-recorded submission metadata; content itself remains externally preserved.'
    };
    validateSubmission(submission);
    const next = await appendEntity(snapshot, { eventType: 'SUBMISSION_UPSERTED', key: 'submission', entity: submission });
    await refresh(next.incident.id); setMessage('Submission version and receipt metadata recorded.');
  }

  if (!snapshot) return <main className="cirn-main"><h1>Loading legal assessment</h1><p role="status">{message}</p></main>;
  return <main className="cirn-main">
    <p><Link to={`/case/${id}`}>← Back to incident workspace</Link></p>
    <p className="cirn-eyebrow">Explicit legal assessment</p><h1>Regulatory applicability and clocks</h1>
    <p>Profiles are assessment inputs, not automated legal conclusions. Anchors, original input, timezone, uncertainty, sent versions and receipts must be verified.</p>
    <section className="card attention-panel" aria-labelledby="legal-quick-title">
      <h2 id="legal-quick-title">Do this in order</h2>
      <ol className="compact-list">
        <li>Check whether any calculated clock is already due or overdue; escalate that first.</li>
        <li>Record only the assessor-owned applicability facts you know. Uncertainty is acceptable.</li>
        <li>Record the anchor timestamp exactly as evidenced; do not invent precision.</li>
        <li>After the organization sends anything externally, record version, channel, actual time and receipt here.</li>
      </ol>
      <div className="quick-update" data-testid="guided-regulatory-triage">
        <h3>Guided pre-screen — answer what you know</h3>
        <div className="form-grid">
          <label>EU/EEA operations or services<select value={euPresence} onChange={(event) => setEuPresence(event.target.value)}><option value="unknown">Unknown</option><option value="yes">Yes</option><option value="no">No</option></select></label>
          <label>Essential/important/critical service<select value={essentialService} onChange={(event) => setEssentialService(event.target.value)}><option value="unknown">Unknown</option><option value="yes">Yes</option><option value="no">No</option></select></label>
          <label>Regulated financial entity<select value={financialEntity} onChange={(event) => setFinancialEntity(event.target.value)}><option value="unknown">Unknown</option><option value="yes">Yes</option><option value="no">No</option></select></label>
          <label>Personal data may be affected<select value={personalDataInvolved} onChange={(event) => setPersonalDataInvolved(event.target.value)}><option value="unknown">Unknown</option><option value="yes">Yes</option><option value="no">No</option></select></label>
          <label>Digital-product manufacturer/responsible actor<select value={productManufacturer} onChange={(event) => setProductManufacturer(event.target.value)}><option value="unknown">Unknown</option><option value="yes">Yes</option><option value="no">No</option></select></label>
        </div>
        <button type="button" onClick={() => void recordGuidedTriage()}>Record pre-screen and suggest worksheet</button>
        <p><strong>Suggested reviewer worksheets:</strong> {guidedProfiles().length ? guidedProfiles().join(', ') : 'None indicated yet — unknown answers still require reviewer judgment.'}</p>
      </div>
    </section>
    <section aria-labelledby="legal-clocks-title"><h2 id="legal-clocks-title">Calculated clocks</h2><DeadlineList clocks={evaluation?.clocks ?? []} zone="UTC" /></section>
    <section className="card" aria-labelledby="reporting-routes-title">
      <h2 id="reporting-routes-title">Reporting route and form verification</h2>
      <p>These are maintained directory entries, not embedded authority forms and not authorization to submit. Verify the current authority, form version and channel before use.</p>
      {reportingRoutes.length ? <ul className="compact-list">{reportingRoutes.map((route) => <li key={route.id}>
        <strong>{route.authorityLabel}</strong><br />
        Channel: {route.channel}<br />
        Route type: {route.routeType}; verification: {route.verificationStatus}; last checked: {route.lastCheckedAt}<br />
        Form/version status: {route.formVersion}<br />
        Official terminology: {route.officialTerminology}<br />
        {route.url ? <a href={route.url} target="_blank" rel="noreferrer">Open official source page in a new tab</a> : <span>No verified URL is currently recorded.</span>}
        <br />Caution: {route.notes}
      </li>)}</ul> : <p>No universal default route is recorded for the selected profile. The organization must establish the correct authority, channel, form version and fallback procedure.</p>}
    </section>
    <form className="card" onSubmit={(event) => { event.preventDefault(); void assessProfile().catch((error: Error) => setMessage(error.message)); }}>
      <h2>Applicability worksheet</h2>
      <p>Record the assessor-owned entity facts used by the deterministic applicability evaluation. Unknown fields are safer than guessed answers.</p>
      <div className="form-grid">
        <label>Legal entity name<input value={entityName} onChange={(e) => setEntityName(e.target.value)} required /></label>
        <label>Establishment countries, comma-separated<input value={countries} onChange={(e) => setCountries(e.target.value)} required /></label>
        <label>Service countries, comma-separated<input value={serviceCountries} onChange={(e) => setServiceCountries(e.target.value)} /></label>
        <label>Sectors, comma-separated<input value={sectors} onChange={(e) => setSectors(e.target.value)} /></label>
        <label>Services, comma-separated<input value={services} onChange={(e) => setServices(e.target.value)} /></label>
        <label>Size class<select value={sizeClass} onChange={(e) => setSizeClass(e.target.value as EntityContext['sizeClass'])}>{['UNKNOWN','MICRO','SMALL','MEDIUM','LARGE'].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      </div>
      <fieldset>
        <legend>Regulated roles claimed or under assessment</legend>
        <div className="role-choice-grid">
          {REGULATED_ROLES.map((role) => <label key={role}><input type="checkbox" checked={regulatedRoles.includes(role)} onChange={(event) => toggleRegulatedRole(role, event.target.checked)} /> {role}</label>)}
        </div>
      </fieldset>
      <label>Exemptions claimed, comma-separated<input value={exemptionsClaimed} onChange={(e) => setExemptionsClaimed(e.target.value)} /></label>
      <label>Supervisory relationships, comma-separated<input value={supervisoryRelationships} onChange={(e) => setSupervisoryRelationships(e.target.value)} /></label>
      <label>Relevant contracts or notice duties, one per line or comma-separated<textarea value={contracts} onChange={(e) => setContracts(e.target.value)} /></label>
      <label>Assessment notes and uncertainty<textarea value={assessmentNotes} onChange={(e) => setAssessmentNotes(e.target.value)} /></label>
      <div className="form-grid">
        <label>Profile<select value={profileKey} onChange={(e) => setProfileKey(e.target.value)}><option value="NIS2">NIS2</option><option value="DORA">DORA</option><option value="GDPR">GDPR</option><option value="CRA">CRA</option><option value="GREECE_NIS2">Greek overlay</option><option value="NIS2_DIGITAL_PROVIDER">Digital providers</option></select></label>
        <label>Incident trigger<select value={trigger} onChange={(e) => setTrigger(e.target.value as LegalProfile['incidentTriggerStatus'])}>{['NOT_ASSESSED','POSSIBLE','TRIGGERED','NOT_TRIGGERED','REVIEW_REQUIRED'].map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
      </div>
      <label>Review time — optional<input value={reviewAt} onChange={(e) => setReviewAt(e.target.value)} placeholder="2026-02-01T09:00:00Z" aria-describedby="legal-review-time-help" /></label>
      <p id="legal-review-time-help" className="field-help">{timestampHelp('2026-02-01T09:00:00Z')}</p>
      <button type="submit">Record assessor-owned applicability</button>
    </form>
    <form className="card" onSubmit={(event) => { event.preventDefault(); void recordAnchor().catch((error: Error) => setMessage(error.message)); }}>
      <h2>Deadline anchor</h2>
      <label>Anchor time as originally evidenced<input value={anchorAt} onChange={(e) => setAnchorAt(e.target.value)} required placeholder="2026-01-31T14:30:00+02:00[Europe/Athens]" aria-describedby="anchor-time-help" /></label>
      <p id="anchor-time-help" className="field-help">{timestampHelp()}</p>
      <div className="form-grid">
        <label>Declared timezone or zone label<input value={anchorZone} onChange={(e) => setAnchorZone(e.target.value)} required /></label>
        <label>Anchor semantic<input value={anchorSemantic} onChange={(e) => setAnchorSemantic(e.target.value)} required /></label>
        <label>Precision<select value={anchorPrecision} onChange={(e) => setAnchorPrecision(e.target.value as TimestampPrecision)}>{TIMESTAMP_PRECISIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>Confidence<select value={anchorConfidence} onChange={(e) => setAnchorConfidence(e.target.value as ConfidenceLevel)}>{CONFIDENCE_LEVELS.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      </div>
      {anchorPrecision === 'RANGE' ? <div className="form-grid">
        <label>Uncertainty range start<input value={anchorRangeStart} onChange={(e) => setAnchorRangeStart(e.target.value)} required placeholder="2026-01-31T14:00:00+02:00[Europe/Athens]" /></label>
        <label>Uncertainty range end<input value={anchorRangeEnd} onChange={(e) => setAnchorRangeEnd(e.target.value)} required placeholder="2026-01-31T15:00:00+02:00[Europe/Athens]" /></label>
      </div> : null}
      <label>Verification rationale<textarea value={anchorRationale} onChange={(e) => setAnchorRationale(e.target.value)} required /></label>
      <button type="submit">Record anchor timestamp</button>
    </form>
    <form className="card" onSubmit={(event) => { event.preventDefault(); void recordSubmission().catch((error: Error) => setMessage(error.message)); }}>
      <h2>Sent version and receipt</h2>
      <p>Record only metadata about content sent through the organization's external channel. CIRN does not send the submission and does not store the official form content.</p>
      <div className="form-grid">
        <label>Obligation<select value={obligationId} onChange={(e) => setObligationId(e.target.value)} required><option value="">Select obligation</option>{obligations.map((obligation) => <option key={obligation.id} value={obligation.id}>{obligation.id} — {obligation.name}</option>)}</select></label>
        <label>Content version<input value={version} onChange={(e) => setVersion(e.target.value)} required /></label>
        <label>Channel<input value={channel} onChange={(e) => setChannel(e.target.value)} required placeholder="Authority portal, email, secure upload or other verified channel" /></label>
        <label>Sender<input value={sender} onChange={(e) => setSender(e.target.value)} placeholder={snapshot.actors[0]?.displayName ?? 'Sender name or role'} /></label>
        <label>Recipient or authority reference<input value={recipientReference} onChange={(e) => setRecipientReference(e.target.value)} required placeholder="Authority, portal reference, case number or recipient identity" /></label>
        <label>Acknowledgement meaning<select value={acknowledgementMeaning} onChange={(e) => setAcknowledgementMeaning(e.target.value as SubmissionRecord['acknowledgementMeaning'])}>{ACKNOWLEDGEMENT_MEANINGS.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>Submitted at — optional<input value={submittedAt} onChange={(e) => setSubmittedAt(e.target.value)} placeholder="2026-01-31T15:05:00+02:00[Europe/Athens]" aria-describedby="submission-time-help" /></label>
        <label>Receipt received at — optional<input value={receiptReceivedAt} onChange={(e) => setReceiptReceivedAt(e.target.value)} placeholder="2026-01-31T15:12:00+02:00[Europe/Athens]" /></label>
      </div>
      <p id="submission-time-help" className="field-help">{timestampHelp('2026-01-31T15:05:00+02:00[Europe/Athens]')}</p>
      <label>Receipt reference — required when a receipt time is recorded<input value={receiptReference} onChange={(e) => setReceiptReference(e.target.value)} /></label>
      <label className="checkbox-label"><input type="checkbox" checked={followUpRequired} onChange={(e) => setFollowUpRequired(e.target.checked)} /> Follow-up is still required</label>
      <label>Submission notes, uncertainty and external-preservation location<textarea value={submissionNotes} onChange={(e) => setSubmissionNotes(e.target.value)} /></label>
      <button type="submit">Record submission metadata</button>
      <ul>{snapshot.submissions.map((submission) => <li key={submission.id}>{submission.obligationId}: version {submission.contentVersion}, {submission.acknowledgementMeaning}, channel {submission.channel}</li>)}</ul>
    </form>
    <p role="status">{message}</p>
  </main>;
}
