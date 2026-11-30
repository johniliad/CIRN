import { z } from 'zod';
import { CASE_STATUSES, PHASES, PHASE_STATES, SEVERITIES } from '@/domain/enums';
import type { CaseStatus, Phase, PhaseState } from '@/domain/enums';
import type {
  ActionInstance,
  Actor,
  AssessmentResult,
  CaseJournalEvent,
  CaseSnapshot,
  Communication,
  CorrectiveAction,
  CustodyEvent,
  Decision,
  EvidenceRecord,
  Fact,
  LegalHold,
  ServiceTrack,
  TimestampFact
} from '@/domain/types';
import type { EntityContext, LegalProfile, SubmissionRecord } from '@/domain/legalTypes';
import { validateCaseInvariant, validateJournalSequence } from '@/domain/invariants';
import { entityPayload, upsertById } from '@/domain/journalPayloads';
import { canTransition, setPhaseState, transitionCaseStatus } from '@/domain/transitions';
import {
  actionInstanceSchema,
  actorSchema,
  assessmentResultSchema,
  communicationSchema,
  correctiveActionSchema,
  custodyEventSchema,
  decisionSchema,
  evidenceSchema,
  factSchema,
  legalHoldSchema,
  serviceTrackSchema,
  timestampFactSchema,
  entityContextSchema,
  legalProfileEntitySchema,
  submissionRecordEntitySchema
} from '@/domain/schemas';

const phasePayloadSchema = z.object({
  phase: z.enum(PHASES),
  state: z.enum(PHASE_STATES),
  reason: z.string().trim().min(1).max(20_000)
}).strict();


const incidentDetailsPayloadSchema = z.object({
  severityAccepted: z.enum(SEVERITIES).nullable().optional(),
  severityOverrideReason: z.string().trim().max(20_000).nullable().optional(),
  severityOverrideDecisionId: z.string().trim().max(200).nullable().optional(),
  workingTypes: z.array(z.string().trim().min(1).max(200)).max(30).optional(),
  primaryFocus: z.enum(PHASES).optional(),
  shortObservation: z.string().trim().min(1).max(20_000).optional()
}).strict();

const statusPayloadSchema = z.object({
  to: z.enum(CASE_STATUSES),
  reason: z.string().trim().min(1).max(20_000)
}).strict();

export function applyCaseEvent(snapshot: CaseSnapshot, event: CaseJournalEvent): CaseSnapshot {
  if (event.caseId !== snapshot.incident.id) {
    throw new Error('Journal event belongs to a different case.');
  }
  let next: CaseSnapshot = snapshot;
  if (event.eventType === 'CASE_CREATED') {
    next = snapshot;
  } else if (event.eventType === 'ACTOR_UPSERTED') {
    const actor = entityPayload(actorSchema, event, 'actor') as Actor;
    next = { ...snapshot, actors: upsertById(snapshot.actors, actor) };
  } else if (event.eventType === 'TIMESTAMP_FACT_RECORDED' || event.eventType === 'TIMESTAMP_FACT_CORRECTED') {
    const timestampFact = entityPayload(timestampFactSchema, event, 'timestampFact') as TimestampFact;
    const existing = snapshot.timestampFacts.find((candidate) => candidate.id === timestampFact.id);
    if (event.eventType === 'TIMESTAMP_FACT_CORRECTED') {
      if (!existing) throw new Error(`Corrected timestamp fact ${timestampFact.id} does not exist in this case.`);
      appendOnlyCorrection(existing, timestampFact);
    }
    next = { ...snapshot, timestampFacts: upsertById(snapshot.timestampFacts, timestampFact) };
  } else if (event.eventType === 'FACT_RECORDED' || event.eventType === 'FACT_CORRECTED') {
    const fact = entityPayload(factSchema, event, 'fact') as Fact;
    const existing = snapshot.facts.find((candidate) => candidate.id === fact.id);
    if (event.eventType === 'FACT_CORRECTED') {
      if (!existing) throw new Error(`Corrected fact ${fact.id} does not exist in this case.`);
      appendOnlyCorrection(existing, fact);
    }
    const withSuperseded = event.eventType === 'FACT_RECORDED'
      ? snapshot.facts.map((candidate) => (
        candidate.key === fact.key && (candidate.scopeId ?? null) === (fact.scopeId ?? null) && candidate.id !== fact.id && candidate.status !== 'SUPERSEDED'
          ? { ...candidate, status: 'SUPERSEDED' as const, supersededByFactId: fact.id, updatedAt: fact.recordedAt }
          : candidate
      ))
      : snapshot.facts;
    next = { ...snapshot, facts: upsertById(withSuperseded, fact) };
  } else if (event.eventType === 'PHASE_STATE_CHANGED') {
    const payload = phasePayloadSchema.parse(event.payload);
    const prior = snapshot.incident.phases.find((progress) => progress.phase === payload.phase);
    next = setPhaseState(snapshot, payload.phase as Phase, payload.state as PhaseState, payload.reason, event.occurredAt);
    if (prior?.state === 'COMPLETE' && payload.state !== 'COMPLETE') {
      next = {
        ...next,
        incident: {
          ...next.incident,
          phases: next.incident.phases.map((progress) => (
            progress.phase === payload.phase ? { ...progress, completionInvalidatedByEventId: event.id } : progress
          ))
        }
      };
    }
  } else if (event.eventType === 'INCIDENT_DETAILS_UPSERTED') {
    const wrapped = event.payload as Readonly<Record<string, unknown>>;
    const payload = incidentDetailsPayloadSchema.parse(wrapped.incidentDetails ?? event.payload);
    next = {
      ...snapshot,
      incident: {
        ...snapshot.incident,
        ...(payload.severityAccepted !== undefined ? { severityAccepted: payload.severityAccepted } : {}),
        ...(payload.severityOverrideReason !== undefined ? { severityOverrideReason: payload.severityOverrideReason } : {}),
        ...(payload.severityOverrideDecisionId !== undefined ? { severityOverrideDecisionId: payload.severityOverrideDecisionId } : {}),
        ...(payload.workingTypes !== undefined && payload.workingTypes.length > 0 ? { workingTypes: payload.workingTypes } : {}),
        ...(payload.primaryFocus !== undefined ? { primaryFocus: payload.primaryFocus } : {}),
        ...(payload.shortObservation !== undefined ? { shortObservation: payload.shortObservation } : {})
      }
    };
  } else if (event.eventType === 'CASE_STATUS_CHANGED' || event.eventType === 'CLOSURE_RECORDED' || event.eventType === 'REOPEN_RECORDED') {
    const payload = statusPayloadSchema.parse(event.payload);
    next = transitionCaseStatus(snapshot, payload.to as CaseStatus, event.occurredAt);
  } else if (event.eventType === 'SERVICE_TRACK_UPSERTED') {
    const track = entityPayload(serviceTrackSchema, event, 'serviceTrack') as ServiceTrack;
    next = { ...snapshot, serviceTracks: upsertById(snapshot.serviceTracks, track) };
  } else if (event.eventType === 'DECISION_RECORDED') {
    const decision = entityPayload(decisionSchema, event, 'decision') as Decision;
    next = { ...snapshot, decisions: upsertById(snapshot.decisions, decision) };
    if (decision.kind === 'DECLARATION') {
      next = { ...next, incident: { ...next.incident, declaredAt: decision.decisionAt, declarationDecisionId: decision.id } };
      if (next.incident.status === 'TRIAGE' && canTransition(next, 'ACTIVE').allowed) {
        next = transitionCaseStatus(next, 'ACTIVE', event.occurredAt);
      }
    } else if (decision.kind === 'DISMISSAL' && canTransition(next, 'DISMISSED').allowed) {
      next = transitionCaseStatus(next, 'DISMISSED', event.occurredAt);
    } else if (decision.kind === 'CLOSURE' && ['ACTIVE', 'MONITORING'].includes(next.incident.status) && canTransition(next, 'OPERATIONALLY_CLOSED').allowed) {
      next = transitionCaseStatus(next, 'OPERATIONALLY_CLOSED', event.occurredAt);
    }
  } else if (event.eventType === 'EVIDENCE_REGISTERED') {
    const evidence = entityPayload(evidenceSchema, event, 'evidence') as EvidenceRecord;
    next = { ...snapshot, evidence: upsertById(snapshot.evidence, evidence) };
  } else if (event.eventType === 'CUSTODY_EVENT_RECORDED') {
    const custodyEvent = entityPayload(custodyEventSchema, event, 'custodyEvent') as CustodyEvent;
    if (snapshot.custodyEvents.some((candidate) => candidate.id === custodyEvent.id)) {
      throw new Error(`Custody event ${custodyEvent.id} is immutable; record a correcting event instead.`);
    }
    next = { ...snapshot, custodyEvents: upsertById(snapshot.custodyEvents, custodyEvent) };
  } else if (event.eventType === 'LEGAL_HOLD_RECORDED') {
    const hold = entityPayload(legalHoldSchema, event, 'legalHold') as LegalHold;
    next = { ...snapshot, legalHolds: upsertById(snapshot.legalHolds, hold) };
  } else if (event.eventType === 'COMMUNICATION_UPSERTED') {
    const communication = entityPayload(communicationSchema, event, 'communication') as Communication;
    next = { ...snapshot, communications: upsertById(snapshot.communications, communication) };
  } else if (event.eventType === 'CORRECTIVE_ACTION_UPSERTED') {
    const action = entityPayload(correctiveActionSchema, event, 'correctiveAction') as CorrectiveAction;
    next = { ...snapshot, correctiveActions: upsertById(snapshot.correctiveActions, action) };
  } else if (event.eventType === 'ACTION_INSTANCE_UPSERTED') {
    const action = entityPayload(actionInstanceSchema, event, 'actionInstance') as ActionInstance;
    next = { ...snapshot, actionInstances: upsertById(snapshot.actionInstances, action) };
  } else if (event.eventType === 'ASSESSMENT_RECORDED') {
    const assessment = entityPayload(assessmentResultSchema, event, 'assessment') as AssessmentResult;
    next = { ...snapshot, assessments: upsertById(snapshot.assessments, assessment) };
  } else if (event.eventType === 'ENTITY_CONTEXT_UPSERTED') {
    const entityContext = entityPayload(entityContextSchema, event, 'entityContext') as EntityContext;
    next = { ...snapshot, entityContexts: upsertById(snapshot.entityContexts, entityContext) };
  } else if (event.eventType === 'LEGAL_PROFILE_UPSERTED') {
    const profile = entityPayload(legalProfileEntitySchema, event, 'legalProfile') as LegalProfile;
    next = { ...snapshot, legalProfiles: upsertById(snapshot.legalProfiles, profile) };
  } else if (event.eventType === 'SUBMISSION_UPSERTED') {
    const submission = entityPayload(submissionRecordEntitySchema, event, 'submission') as SubmissionRecord;
    next = { ...snapshot, submissions: upsertById(snapshot.submissions, submission) };
  }
  if (next !== snapshot && next.incident.revision === snapshot.incident.revision) {
    next = {
      ...next,
      incident: {
        ...next.incident,
        updatedAt: event.recordedAt,
        revision: snapshot.incident.revision + 1
      }
    };
  }
  const invariantErrors = validateCaseInvariant(next);
  if (invariantErrors.length > 0) {
    throw new Error(`Case invariant violation after event ${event.id}: ${invariantErrors.join(' ')}`);
  }
  return next;
}

export function rebuildCase(initial: CaseSnapshot, events: readonly CaseJournalEvent[]): CaseSnapshot {
  const sequenceErrors = validateJournalSequence(events);
  if (sequenceErrors.length > 0) {
    throw new Error(`Invalid journal sequence: ${sequenceErrors.join(' ')}`);
  }
  const rebuilt = events.reduce((snapshot, event) => applyCaseEvent(snapshot, event), initial);
  const invariantErrors = validateCaseInvariant(rebuilt);
  if (invariantErrors.length > 0) {
    throw new Error(`Rebuilt case invariant violation: ${invariantErrors.join(' ')}`);
  }
  return rebuilt;
}

export function appendOnlyCorrection<T extends { readonly revision: number }>(current: T, correction: T): T {
  if (correction.revision <= current.revision) {
    throw new Error('Corrections must increase the revision and be appended as new events.');
  }
  return correction;
}
