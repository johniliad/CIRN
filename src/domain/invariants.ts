import type { CaseStatus } from '@/domain/enums';
import { PHASES } from '@/domain/enums';
import type { CaseSnapshot } from '@/domain/types';

const ALLOWED_TRANSITIONS: Readonly<Record<CaseStatus, readonly CaseStatus[]>> = {
  DRAFT: ['TRIAGE'],
  TRIAGE: ['ACTIVE', 'DISMISSED', 'MERGED'],
  ACTIVE: ['MONITORING', 'OPERATIONALLY_CLOSED', 'MERGED'],
  MONITORING: ['ACTIVE', 'OPERATIONALLY_CLOSED'],
  OPERATIONALLY_CLOSED: ['ACTIVE', 'ARCHIVED'],
  ARCHIVED: [],
  DISMISSED: [],
  MERGED: []
};

export function validateCaseInvariant(snapshot: CaseSnapshot): string[] {
  const errors: string[] = [];
  if (snapshot.schemaVersion < 1) errors.push('Snapshot schemaVersion must be positive.');
  if (snapshot.incident.schemaVersion !== snapshot.schemaVersion) {
    errors.push('Incident schemaVersion must match snapshot schemaVersion.');
  }
  if (!snapshot.incident.title.trim()) errors.push('Incident title is required.');
  if (!snapshot.incident.shortObservation.trim()) errors.push('Incident observation is required.');
  if (!snapshot.incident.reporterActorId) errors.push('Incident reporter is required.');
  if (!snapshot.timestampFacts.some((fact) => fact.id === snapshot.incident.observedTimestampId)) {
    errors.push('Observed timestamp fact is missing.');
  }
  const declarationDecision = snapshot.decisions.find((decision) => decision.id === snapshot.incident.declarationDecisionId);
  if (snapshot.incident.declarationDecisionId && !declarationDecision) {
    errors.push('Declaration decision reference is missing.');
  } else if (declarationDecision && declarationDecision.kind !== 'DECLARATION') {
    errors.push('Declaration decision reference does not identify a declaration decision.');
  }
  const severityOverrideDecision = snapshot.decisions.find((decision) => decision.id === snapshot.incident.severityOverrideDecisionId);
  if (snapshot.incident.severityOverrideDecisionId && !severityOverrideDecision) {
    errors.push('Severity override decision reference is missing.');
  } else if (severityOverrideDecision && severityOverrideDecision.kind !== 'SEVERITY_OVERRIDE') {
    errors.push('Severity override decision reference does not identify a severity override decision.');
  }
  if (
    snapshot.incident.severityRecommendation !== null &&
    snapshot.incident.severityAccepted !== null &&
    snapshot.incident.severityRecommendation !== snapshot.incident.severityAccepted &&
    (!snapshot.incident.severityOverrideReason || !snapshot.incident.severityOverrideDecisionId)
  ) {
    errors.push('Severity override requires reason and a decision preserving actor, time and scope.');
  }
  const phases = new Set(snapshot.incident.phases.map((phase) => phase.phase));
  for (const required of PHASES) {
    if (!phases.has(required)) errors.push(`Required phase ${required} is missing.`);
  }
  if (!phases.has(snapshot.incident.primaryFocus)) errors.push('Primary focus must be one of the incident phases.');
  for (const fact of snapshot.facts) {
    if (fact.caseId !== snapshot.incident.id) errors.push(`Fact ${fact.id} belongs to another case.`);
    if (fact.status === 'REFUTED' && fact.value === null) {
      errors.push(`Refuted fact ${fact.id} must preserve the refuted value rather than null.`);
    }
    if (fact.status === 'SUPERSEDED' && !fact.supersededByFactId) {
      errors.push(`Superseded fact ${fact.id} must reference its replacement.`);
    }
  }
  for (const track of snapshot.serviceTracks) {
    if (track.caseId !== snapshot.incident.id) errors.push(`Service track ${track.id} belongs to another case.`);
    if (track.state === 'ACCEPTED') {
      const technicalDecision = snapshot.decisions.find((decision) => decision.id === track.technicalAcceptanceDecisionId);
      const businessDecision = snapshot.decisions.find((decision) => decision.id === track.businessAcceptanceDecisionId);
      if (!technicalDecision || !businessDecision) {
        errors.push(`Accepted service track ${track.id} requires technical and business acceptance decisions.`);
      } else if (technicalDecision.kind !== 'RECOVERY_ACCEPTANCE' || businessDecision.kind !== 'RECOVERY_ACCEPTANCE') {
        errors.push(`Accepted service track ${track.id} acceptance references must be recovery acceptance decisions.`);
      }
    }
  }
  for (const decision of snapshot.decisions) {
    if (decision.caseId !== snapshot.incident.id) errors.push(`Decision ${decision.id} belongs to another case.`);
    if ((decision.kind === 'EMERGENCY_DEVIATION') !== decision.emergencyDeviation) {
      errors.push(`Decision ${decision.id} has inconsistent emergency-deviation kind and flag.`);
    }
    if (decision.emergencyDeviation) {
      if (!decision.deviationAction || !decision.deviationUrgentReason || !decision.deviationReviewDeadline) {
        errors.push(`Emergency deviation decision ${decision.id} lacks action, urgent reason or review deadline.`);
      }
    } else if (decision.deviationAction || decision.deviationUrgentReason || decision.deviationEvidenceImpact || decision.deviationCompensatingRecords.length > 0) {
      errors.push(`Decision ${decision.id} records emergency-deviation details while marked as a non-deviation.`);
    }
  }
  for (const evidence of snapshot.evidence) {
    if (evidence.caseId !== snapshot.incident.id) errors.push(`Evidence ${evidence.id} belongs to another case.`);
    if (evidence.hashStatus === 'NOT_COMPUTED' && evidence.hashDigest !== null) {
      errors.push(`Evidence ${evidence.id} cannot invent a digest when hash status is NOT_COMPUTED.`);
    }
  }
  if (snapshot.incident.status === 'ARCHIVED' && snapshot.legalHolds.some((hold) => hold.active && !hold.releaseAuthority)) {
    errors.push('Archived case with active hold must retain release authority.');
  }
  return errors;
}

export function assertValidTransition(from: CaseStatus, to: CaseStatus, snapshot: CaseSnapshot): void {
  if (snapshot.incident.status !== from) {
    throw new Error(`Case is not in source status ${from}.`);
  }
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new Error(`Case status transition ${from} to ${to} is not allowed.`);
  }
  if (to === 'ARCHIVED' && snapshot.correctiveActions.some((action) => action.state === 'PROPOSED' || action.state === 'ACCEPTED' || action.state === 'IN_PROGRESS')) {
    throw new Error('Archive requires corrective work to be transferred or otherwise assigned.');
  }
}

export { validateJournalSequence } from '@/domain/journalSequence';

export function isTerminalCaseStatus(status: CaseStatus): boolean {
  return status === 'ARCHIVED' || status === 'DISMISSED' || status === 'MERGED';
}
