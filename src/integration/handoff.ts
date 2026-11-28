import type { CaseSnapshot } from '@/domain/types';

export const HANDOFF_FORMAT_VERSION = 1 as const;
export type HandoffKind = 'REGULATORY_ASSESSMENT' | 'EXECUTIVE_BRIEFING' | 'THREAT_CONTEXT' | 'READINESS_CONTEXT';

export interface HandoffPackage {
  readonly format: 'CIRN_SUITE_HANDOFF';
  readonly formatVersion: typeof HANDOFF_FORMAT_VERSION;
  readonly kind: HandoffKind;
  readonly casePseudonymousId: string;
  readonly generatedAt: string;
  readonly sourceApp: 'CIRN';
  readonly targetApp: 'THREATPULSE' | 'CYBERPULSE' | 'QUICKRISK' | 'EU_CYBER_INCIDENT' | 'BRIG' | 'BOARDSIM';
  readonly fields: Readonly<Record<string, unknown>>;
}

export interface HandoffOptions {
  readonly kind: HandoffKind;
  readonly targetApp: HandoffPackage['targetApp'];
  readonly selectedFields: readonly string[];
  readonly nowUtc: string;
}

function pseudonymousCaseId(caseId: string): string {
  return `case-${caseId.replaceAll('-', '').slice(0, 12)}`;
}

function selected(snapshot: CaseSnapshot, fields: readonly string[]): Record<string, unknown> {
  const available: Record<string, unknown> = {
    title: snapshot.incident.title,
    status: snapshot.incident.status,
    severity: snapshot.incident.severityAccepted ?? snapshot.incident.severityRecommendation,
    workingTypes: snapshot.incident.workingTypes,
    timestamps: snapshot.timestampFacts.map((fact) => ({ kind: fact.kind, utcInstant: fact.utcInstant, precision: fact.precision, confidence: fact.confidence })),
    entityContexts: snapshot.entityContexts,
    serviceTracks: snapshot.serviceTracks.map((track) => ({ serviceName: track.serviceName, criticality: track.criticality, state: track.state })),
    legalProfiles: snapshot.legalProfiles,
    unresolvedQuestions: snapshot.assessments.flatMap((assessment) => assessment.unknowns)
  };
  return Object.fromEntries(fields.map((field) => [field, available[field] ?? null]));
}

export function createHandoffPackage(snapshot: CaseSnapshot, options: HandoffOptions): HandoffPackage {
  if (!options.selectedFields.length) throw new Error('At least one handoff field must be explicitly selected.');
  if (options.selectedFields.some((field) => field.includes('passphrase') || field.includes('ciphertext'))) throw new Error('Secrets and ciphertext cannot be included in suite handoffs.');
  return {
    format: 'CIRN_SUITE_HANDOFF', formatVersion: HANDOFF_FORMAT_VERSION, kind: options.kind,
    casePseudonymousId: pseudonymousCaseId(snapshot.incident.id), generatedAt: options.nowUtc, sourceApp: 'CIRN', targetApp: options.targetApp,
    fields: selected(snapshot, options.selectedFields)
  };
}

export function serializeHandoff(packageValue: HandoffPackage): string {
  return JSON.stringify(packageValue, null, 2);
}

export function validateHandoffOrigin(origin: string, allowedOrigins: readonly string[]): boolean {
  if (!allowedOrigins.length || allowedOrigins.includes('*')) return false;
  try {
    const parsed = new URL(origin);
    return parsed.protocol === 'https:' && allowedOrigins.includes(parsed.origin);
  } catch {
    return false;
  }
}

export function validateImportedHandoff(value: unknown): HandoffPackage {
  const candidate = value as HandoffPackage;
  if (!candidate || candidate.format !== 'CIRN_SUITE_HANDOFF' || candidate.formatVersion !== HANDOFF_FORMAT_VERSION) throw new Error('Unsupported CIRN suite handoff package.');
  if (!candidate.casePseudonymousId || !candidate.targetApp || typeof candidate.fields !== 'object' || candidate.fields === null) throw new Error('Invalid CIRN suite handoff package.');
  return candidate;
}
