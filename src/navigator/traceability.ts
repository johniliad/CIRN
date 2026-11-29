import type { ActionDefinition } from '@/domain/actionTypes';
import { actionWorkArea, type NavigatorWorkArea } from '@/navigator/model';

export interface ActionNistTraceability {
  readonly actionId: string;
  readonly actionTitle: string;
  readonly cirnArea: NavigatorWorkArea;
  readonly cirnPhase: ActionDefinition['phase'];
  readonly nistFunctions: readonly string[];
  readonly csfCategories: readonly string[];
  readonly sp80061Relationship: string;
  readonly rationale: string;
  readonly claimLevel: 'TOPIC_ALIGNMENT';
  readonly provenance: readonly string[];
}

function categoriesFor(action: ActionDefinition): { functions: readonly string[]; categories: readonly string[]; relationship: string; rationale: string } {
  const title = action.title.toLowerCase();
  const communication = /communicat|stakeholder|provider|supplier|report|notification/.test(title);
  const evidence = /evidence|custody|log|observation|timeline|forensic|preserv/.test(title);
  if (action.phase === 'PREPARATION') {
    if (/role|authority|plan|severity|escalation/.test(title)) return { functions: ['GOVERN'], categories: ['GV.OC', 'GV.RM', 'GV.RR'], relationship: 'Preparation and incident-response governance', rationale: 'Establishes authority, roles, plans and escalation expectations before an incident.' };
    if (/critical services|dependencies/.test(title)) return { functions: ['IDENTIFY'], categories: ['ID.AM', 'ID.RA'], relationship: 'Organizational context, asset understanding and risk identification', rationale: 'Builds the service, dependency and risk context needed for prioritization.' };
    return { functions: ['PROTECT'], categories: ['PR.AT', 'PR.DS', 'PR.IR'], relationship: 'Protective readiness, resilience and training', rationale: 'Prepares people, evidence handling, restoration assets and resilient operating procedures.' };
  }
  if (action.phase === 'DETECTION') {
    if (evidence) return { functions: ['DETECT', 'RESPOND'], categories: ['DE.AE', 'RS.AN'], relationship: 'Adverse-event analysis and investigation records', rationale: 'Preserves and analyzes observations needed to understand the incident without treating uncertainty as fact.' };
    return { functions: ['DETECT', 'RESPOND'], categories: ['DE.AE', 'RS.MA'], relationship: 'Incident detection analysis, triage and management', rationale: 'Supports validation, categorization, prioritization, declaration and escalation of a possible incident.' };
  }
  if (action.phase === 'CONTAINMENT') {
    return { functions: ['RESPOND'], categories: communication ? ['RS.MI-01', 'RS.CO'] : ['RS.MI-01'], relationship: 'Containment and mitigation of incident expansion', rationale: 'Supports authorized actions that limit expansion while recording dependencies, trade-offs and coordination.' };
  }
  if (action.phase === 'ERADICATION') {
    return { functions: ['RESPOND'], categories: ['RS.MI-02'], relationship: 'Eradication of incident causes', rationale: 'Supports removal of unauthorized access, persistence, malware, exploited weaknesses and verification of eradication.' };
  }
  if (action.phase === 'RECOVERY') {
    return { functions: ['RECOVER'], categories: communication ? ['RC.RP', 'RC.CO'] : ['RC.RP'], relationship: 'Recovery planning, execution, validation and restoration communication', rationale: 'Supports prioritized restoration, integrity validation, monitoring, acceptance and recovery communication.' };
  }
  if (action.phase === 'EVIDENCE_RETENTION') {
    return { functions: ['RESPOND'], categories: ['RS.AN'], relationship: 'Incident investigation, evidence integrity and preservation', rationale: 'Supports documented provenance, custody, integrity, retention and controlled disposition of evidence references.' };
  }
  if (action.phase === 'REMEDIATION' || action.phase === 'POST_INCIDENT_REVIEW' || action.phase === 'CLOSURE') {
    return { functions: ['IDENTIFY'], categories: ['ID.IM'], relationship: 'Continuous improvement from incident response and recovery', rationale: 'Converts incident evidence, lessons and corrective actions into improved readiness and controlled closure.' };
  }
  return { functions: ['RESPOND'], categories: ['RS.MA'], relationship: 'Cross-cutting incident management', rationale: 'Supports coordination, decision quality, accountability and session-safe incident administration.' };
}

export function traceabilityForAction(action: ActionDefinition): ActionNistTraceability {
  const mapped = categoriesFor(action);
  return {
    actionId: action.id,
    actionTitle: action.title,
    cirnArea: actionWorkArea(action),
    cirnPhase: action.phase,
    nistFunctions: mapped.functions,
    csfCategories: mapped.categories,
    sp80061Relationship: mapped.relationship,
    rationale: mapped.rationale,
    claimLevel: 'TOPIC_ALIGNMENT',
    provenance: action.sourceMappings.map((source) => source.sourceId)
  };
}

export function buildNistTraceability(actions: readonly ActionDefinition[]): readonly ActionNistTraceability[] {
  return actions.map(traceabilityForAction);
}
