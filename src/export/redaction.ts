import type { CaseSnapshot } from '@/domain/types';

export function redactCase(snapshot: CaseSnapshot, profile: 'FULL' | 'EXECUTIVE' | 'REDACTED'): CaseSnapshot {
  if (profile === 'FULL') return snapshot;
  const redact = (value: string): string => value ? '[redacted]' : value;
  const executive = profile === 'EXECUTIVE';
  return {
    ...snapshot,
    actors: snapshot.actors.map((actor) => ({ ...actor, displayName: executive ? actor.displayName : redact(actor.displayName), contactReference: null })),
    facts: snapshot.facts.map((fact) => ({ ...fact, observation: redact(fact.observation), source: redact(fact.source) })),
    decisions: snapshot.decisions.map((decision) => ({ ...decision, rationale: executive ? decision.rationale : redact(decision.rationale), optionsConsidered: executive ? decision.optionsConsidered : [] })),
    evidence: snapshot.evidence.map((evidence) => ({ ...evidence, description: redact(evidence.description), externalLocationReference: redact(evidence.externalLocationReference) })),
    communications: snapshot.communications.map((communication) => ({ ...communication, factualContent: redact(communication.factualContent), recipientReference: null }))
  };
}

export function summarizeExportFields(snapshot: CaseSnapshot, profile: string): string[] {
  const base = [`incident:${snapshot.incident.title}`, `phases:${snapshot.incident.phases.length}`, `evidence:${snapshot.evidence.length}`, `decisions:${snapshot.decisions.length}`];
  if (profile === 'REDACTED') return [...base, 'personal identifiers redacted', 'locations and rationale redacted'];
  if (profile === 'EXECUTIVE') return [...base, 'contact references removed', 'considered alternatives omitted'];
  return [...base, 'full journal-related case material'];
}
