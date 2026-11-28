import type { CaseStatus, Phase, PhaseState } from '@/domain/enums';
import type { CaseSnapshot, IncidentCase, PhaseProgress } from '@/domain/types';

const TRANSITION_TARGETS: Readonly<Record<CaseStatus, readonly CaseStatus[]>> = {
  DRAFT: ['TRIAGE'],
  TRIAGE: ['ACTIVE', 'DISMISSED', 'MERGED'],
  ACTIVE: ['MONITORING', 'OPERATIONALLY_CLOSED', 'MERGED'],
  MONITORING: ['ACTIVE', 'OPERATIONALLY_CLOSED'],
  OPERATIONALLY_CLOSED: ['ACTIVE', 'ARCHIVED'],
  ARCHIVED: [],
  DISMISSED: [],
  MERGED: []
};

export function canTransition(snapshot: CaseSnapshot, target: CaseStatus): { allowed: boolean; blockers: string[] } {
  const current = snapshot.incident.status;
  const blockers: string[] = [];
  if (!TRANSITION_TARGETS[current].includes(target)) {
    blockers.push(`Transition from ${current} to ${target} is not permitted.`);
  }
  if (target === 'TRIAGE' && (!snapshot.incident.shortObservation.trim() || !snapshot.incident.reporterActorId)) {
    blockers.push('Initial report and reporter/recorder identity are required.');
  }
  if (target === 'ACTIVE' && current === 'TRIAGE') {
    if (!snapshot.incident.provisionalLeadActorId) blockers.push('A lead or provisional lead is required for activation.');
    if (!snapshot.incident.declaredAt || !snapshot.incident.declarationDecisionId) {
      blockers.push('A declaration decision and time are required for activation.');
    } else {
      const declarationDecision = snapshot.decisions.find((decision) => decision.id === snapshot.incident.declarationDecisionId);
      if (!declarationDecision || declarationDecision.kind !== 'DECLARATION') {
        blockers.push('The declaration decision reference must identify a declaration decision.');
      }
    }
    if (snapshot.incident.workingTypes.length === 0) blockers.push('An initial scope or working incident type is required.');
  }
  if (target === 'MONITORING') {
    if (!snapshot.serviceTracks.some((track) => track.monitoringOwnerActorId !== null)) {
      blockers.push('A monitoring plan with a named owner is required.');
    }
  }
  if (target === 'OPERATIONALLY_CLOSED') {
    blockers.push(...closureBlockers(snapshot));
  }
  if (target === 'ARCHIVED') {
    if (!snapshot.incident.operationallyClosedAt) blockers.push('Archive requires prior operational closure.');
    const review = snapshot.incident.phases.find((phase) => phase.phase === 'POST_INCIDENT_REVIEW');
    if (!review || !['COMPLETE', 'NOT_APPLICABLE'].includes(review.state)) {
      blockers.push('Archive requires post-incident review and handover to be complete or explicitly excepted.');
    }
    if (snapshot.legalHolds.some((hold) => hold.active && !hold.releaseAuthority.trim())) {
      blockers.push('Active legal holds must have assigned release authority before archive.');
    }
  }
  if (target === 'DISMISSED' && !snapshot.decisions.some((decision) => decision.kind === 'DISMISSAL' && decision.approverActorId !== null && decision.rationale.trim())) {
    blockers.push('Dismissal requires a reviewer decision with reason and follow-up route.');
  }
  return { allowed: blockers.length === 0, blockers };
}

export function closureBlockers(snapshot: CaseSnapshot): string[] {
  const blockers: string[] = [];
  const unresolvedTracks = snapshot.serviceTracks.filter((track) => !['ACCEPTED', 'HANDED_OVER', 'NOT_APPLICABLE'].includes(track.state));
  if (unresolvedTracks.length > 0) {
    blockers.push(`Unresolved service scopes remain: ${unresolvedTracks.map((track) => track.serviceName).join(', ')}.`);
  }
  if (!snapshot.decisions.some((decision) => decision.kind === 'CLOSURE' && decision.approvalBasis !== 'NOT_APPROVED' && decision.rationale.trim())) {
    blockers.push('An accountable closure or residual-risk decision is required.');
  }
  if (snapshot.correctiveActions.some((action) => action.state === 'PROPOSED')) {
    blockers.push('Proposed corrective actions must be accepted, cancelled or transferred to named owners before closure.');
  }
  if (snapshot.communications.some((communication) => communication.deliveryStatus === 'DRAFT' && communication.externalObligationId !== null)) {
    blockers.push('External obligation communications remain in draft.');
  }
  if (snapshot.evidence.some((evidence) => evidence.preservationStatus === 'REQUESTED' || evidence.preservationStatus === 'UNKNOWN')) {
    blockers.push('Evidence preservation has unresolved requested or unknown states.');
  }
  if (snapshot.legalHolds.some((hold) => hold.active && !hold.custodianNoticeAt)) {
    blockers.push('Active legal holds lack recorded custodian notification.');
  }
  if (!snapshot.incident.operationallyClosedAt && snapshot.incident.phases.some((phase) => phase.phase === 'POST_INCIDENT_REVIEW' && phase.state === 'NOT_STARTED')) {
    blockers.push('Post-incident review must be scheduled or explicitly excepted.');
  }
  return blockers;
}

export function setPhaseState(snapshot: CaseSnapshot, phase: Phase, state: PhaseState, reason: string, nowUtc = snapshot.incident.updatedAt): CaseSnapshot {
  if (!reason.trim()) {
    throw new Error('Phase state changes require a recorded reason.');
  }
  const now = nowUtc;
  const phases: PhaseProgress[] = snapshot.incident.phases.map((progress) => {
    if (progress.phase !== phase) return progress;
    return {
      ...progress,
      state,
      reason,
      updatedAt: now,
      completionInvalidatedByEventId: progress.state === 'COMPLETE' && state !== 'COMPLETE' ? progress.completionInvalidatedByEventId : null
    };
  });
  if (!phases.some((progress) => progress.phase === phase)) {
    throw new Error(`Phase ${phase} is not present in this case.`);
  }
  const incident: IncidentCase = {
    ...snapshot.incident,
    phases,
    updatedAt: now,
    revision: snapshot.incident.revision + 1
  };
  return { ...snapshot, incident };
}

export function transitionCaseStatus(snapshot: CaseSnapshot, target: CaseStatus, nowUtc: string): CaseSnapshot {
  const result = canTransition(snapshot, target);
  if (!result.allowed) {
    throw new Error(result.blockers.join(' '));
  }
  const incident: IncidentCase = {
    ...snapshot.incident,
    status: target,
    operationallyClosedAt: target === 'OPERATIONALLY_CLOSED' ? nowUtc : snapshot.incident.operationallyClosedAt,
    archivedAt: target === 'ARCHIVED' ? nowUtc : snapshot.incident.archivedAt,
    updatedAt: nowUtc,
    revision: snapshot.incident.revision + 1
  };
  return { ...snapshot, incident };
}
