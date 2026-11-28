import type { OrganizationPolicy } from '@/domain/actionTypes';
import type { Severity } from '@/domain/enums';
import type { CaseSnapshot, Fact } from '@/domain/types';
import { factTruth, resolveFact } from '@/rules/factResolver';

export interface SeverityRuleResult {
  readonly severity: Severity;
  readonly matchedRuleIds: readonly string[];
  readonly inputFactIds: readonly string[];
  readonly inputFactRevisions: Readonly<Record<string, number>>;
  readonly unknownInputs: readonly string[];
  readonly policyVersion?: string | undefined;
  readonly override?: undefined | { readonly severity: Severity; readonly justification: string; readonly actorId: string; readonly recordedAt: string };
}

const CRITICAL = ['safetyConsequenceCredible', 'ongoingDestructiveSpreading', 'criticalServiceAffected', 'controlPlaneCompromised', 'broadAccessCredible', 'criticalOutageExceedsMtd'] as const;
const HIGH = ['unauthorizedPrivilegedAccessConfirmed', 'sensitiveDataExposureConfirmed', 'workaroundValidated', 'criticalTransactionIntegrityUncertainty'] as const;
const MEDIUM_TRUE = ['boundedNoncriticalCompromiseValidated', 'credibleIncidentDetected'] as const;
const LOW_TRUE = ['demonstratedLowImpactValidated'] as const;

function fact(snapshot: CaseSnapshot, key: string): Fact | undefined {
  return resolveFact(snapshot, `facts.${key}`);
}

function anyTrue(snapshot: CaseSnapshot, keys: readonly string[]): string[] {
  return keys.filter((key) => factTruth(fact(snapshot, key)) === 'TRUE' && fact(snapshot, key)?.value === true);
}

function anyUnknown(snapshot: CaseSnapshot, keys: readonly string[]): string[] {
  return keys.filter((key) => factTruth(fact(snapshot, key)) === 'UNKNOWN');
}

function keysTrueOrUnknown(snapshot: CaseSnapshot, keys: readonly string[]): string[] {
  return keys.filter((key) => {
    const current = fact(snapshot, key);
    return factTruth(current) === 'UNKNOWN' || (factTruth(current) === 'TRUE' && current?.value === true);
  });
}

export function evaluateSeverity(snapshot: CaseSnapshot, policy: OrganizationPolicy | undefined): SeverityRuleResult {
  const keys = [...CRITICAL, ...HIGH, ...MEDIUM_TRUE, ...LOW_TRUE];
  const relevant = keys.map((key) => fact(snapshot, key)).filter((item): item is Fact => item !== undefined);
  const inputFactRevisions = Object.fromEntries(relevant.map((item) => [item.id, item.revision]));
  const criticalTrue = anyTrue(snapshot, CRITICAL);
  const highTrue = anyTrue(snapshot, HIGH);
  const criticalUnknown = anyUnknown(snapshot, CRITICAL);
  const highUnknown = anyUnknown(snapshot, HIGH);
  const matchedRuleIds: string[] = [];
  let severity: Severity;
  if (criticalTrue.length > 0) {
    severity = 'CRITICAL';
    matchedRuleIds.push('SEV-CRITICAL');
  } else if (highTrue.length > 0) {
    severity = 'HIGH';
    matchedRuleIds.push('SEV-HIGH');
  } else if (anyTrue(snapshot, MEDIUM_TRUE).length > 0 || criticalUnknown.length > 0 || highUnknown.length > 0) {
    severity = 'MEDIUM';
    matchedRuleIds.push('SEV-MEDIUM');
  } else if (anyTrue(snapshot, LOW_TRUE).length > 0 && keysTrueOrUnknown(snapshot, [...CRITICAL, ...HIGH]).length === 0) {
    severity = 'LOW';
    matchedRuleIds.push('SEV-LOW');
  } else {
    severity = 'MEDIUM';
    matchedRuleIds.push('SEV-DEFAULT-UNCERTAIN');
  }
  return {
    severity,
    matchedRuleIds,
    inputFactIds: relevant.map((item) => item.id).sort(),
    inputFactRevisions,
    unknownInputs: [...criticalUnknown, ...highUnknown].sort(),
    policyVersion: policy?.severityPolicyVersion,
    override: snapshot.incident.severityOverrideReason && snapshot.incident.severityAccepted ? { severity: snapshot.incident.severityAccepted, justification: snapshot.incident.severityOverrideReason, actorId: snapshot.incident.severityOverrideDecisionId ?? 'unattributed-decision', recordedAt: snapshot.incident.updatedAt } : undefined,
  };
}
