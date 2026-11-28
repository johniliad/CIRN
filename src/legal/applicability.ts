import type { ProfileState } from '@/domain/enums';
import type { EntityContext, LegalProfile } from '@/domain/legalTypes';
import { entityContextQuestions } from '@/legal/entityContext';
import type { LegalPack } from '@/legal/packSchemas';

export type EntityTestOutcome = 'MATCHED' | 'MISMATCHED' | 'UNKNOWN';

export interface ApplicabilityEvaluation {
  readonly profileKey: string;
  readonly status: ProfileState;
  readonly outcome: EntityTestOutcome;
  readonly matchedCriteria: readonly string[];
  readonly missingCriteria: readonly string[];
  readonly mismatchCriteria: readonly string[];
  readonly questions: readonly string[];
  readonly automaticNotApplicableAllowed: boolean;
  readonly rationale: string;
}

function intersects(left: readonly string[], right: readonly string[]): boolean {
  return left.some((value) => right.includes(value));
}

function criterion(label: string, required: readonly string[], actual: readonly string[]): { readonly label: string; readonly outcome: EntityTestOutcome } {
  if (required.length === 0) return { label, outcome: 'MATCHED' };
  if (actual.length === 0) return { label, outcome: 'UNKNOWN' };
  return { label, outcome: intersects(required, actual) ? 'MATCHED' : 'MISMATCHED' };
}

export function evaluateApplicability(pack: LegalPack, context: EntityContext): ApplicabilityEvaluation {
  const checks = [
    criterion('regulated role', pack.entityTests.requiredRoles, context.regulatedRoles),
    criterion('sector', pack.entityTests.sectorsAny, context.sectors),
    criterion('country', pack.entityTests.countriesAny, [...context.establishmentCountries, ...context.serviceCountries]),
    criterion('service', pack.entityTests.servicesAny, context.services),
    criterion('size', pack.entityTests.sizeIn, [context.sizeClass]),
  ];
  const mismatched = checks.filter((check) => check.outcome === 'MISMATCHED').map((check) => check.label);
  const missing = checks.filter((check) => check.outcome === 'UNKNOWN').map((check) => check.label);
  const matched = checks.filter((check) => check.outcome === 'MATCHED').map((check) => check.label);
  const contextQuestions = entityContextQuestions(context);
  let outcome: EntityTestOutcome = 'MATCHED';
  if (missing.length > 0 || contextQuestions.length > 0) outcome = 'UNKNOWN';
  if (mismatched.length > 0 && missing.length === 0) outcome = 'MISMATCHED';
  let status: ProfileState;
  if (outcome === 'MISMATCHED' && pack.entityTests.explicitMismatchMeansNotApplicable) status = 'NOT_APPLICABLE';
  else if (outcome === 'MISMATCHED') status = 'REVIEW_REQUIRED';
  else if (outcome === 'UNKNOWN') status = 'REVIEW_REQUIRED';
  else if (pack.verificationStatus !== 'ARTICLE_VERIFIED') status = 'POTENTIALLY_APPLICABLE';
  else status = 'APPLICABLE';
  return {
    profileKey: pack.profileKey,
    status,
    outcome,
    matchedCriteria: matched,
    missingCriteria: missing,
    mismatchCriteria: mismatched,
    questions: [...contextQuestions, ...missing.map((label) => `Assessor must establish whether the ${label} criterion for ${pack.name} applies.`)],
    automaticNotApplicableAllowed: outcome === 'MISMATCHED' && pack.entityTests.explicitMismatchMeansNotApplicable,
    rationale: `${pack.name} applicability remains assessor-owned; CIRN evaluates only declared entity facts and never infers applicability from sector labels alone.`,
  };
}

export function profileFromEvaluation(pack: LegalPack, context: EntityContext, entityBase: Omit<LegalProfile, 'status' | 'incidentTriggerStatus' | 'verificationStatus' | 'sourceIds' | 'unresolvedQuestions' | 'profileKey' | 'name' | 'jurisdiction' | 'entityContextId' | 'enabled'>): LegalProfile {
  const evaluation = evaluateApplicability(pack, context);
  return {
    ...entityBase,
    profileKey: pack.profileKey,
    name: pack.name,
    jurisdiction: pack.jurisdiction,
    entityContextId: context.id,
    status: evaluation.status,
    incidentTriggerStatus: 'NOT_ASSESSED',
    verificationStatus: pack.verificationStatus,
    sourceIds: pack.sourceIds,
    unresolvedQuestions: [...evaluation.questions, ...pack.unresolvedMappings],
    enabled: evaluation.status !== 'NOT_APPLICABLE',
  };
}

export function triggerStatusFromFact(profile: LegalProfile, value: boolean | null): LegalProfile['incidentTriggerStatus'] {
  if (profile.status === 'NOT_APPLICABLE') return 'NOT_TRIGGERED';
  if (value === true) return profile.status === 'APPLICABLE' || profile.status === 'POTENTIALLY_APPLICABLE' ? 'TRIGGERED' : 'REVIEW_REQUIRED';
  if (value === false) return 'NOT_TRIGGERED';
  return 'NOT_ASSESSED';
}
