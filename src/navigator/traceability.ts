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

type CuratedMapping = {
  readonly functions: readonly string[];
  readonly categories: readonly string[];
  readonly relationship: string;
  readonly rationale: string;
};

function m(functions: readonly string[], categories: readonly string[], relationship: string, rationale: string): CuratedMapping {
  return { functions, categories, relationship, rationale };
}

/**
 * Curated, human-reviewed topic alignment. These are not clauses, legal conclusions,
 * certifications, endorsements or claims of organizational compliance.
 */
const CURATED: Readonly<Record<string, CuratedMapping>> = {
  D01: m(['DETECT', 'RESPOND'], ['DE.AE', 'RS.AN'], 'Adverse-event observation and investigation record', 'Preserves the original signal, source and time before interpretation so later analysis distinguishes observation from inference.'),
  D02: m(['RESPOND'], ['RS.MA'], 'Incident prioritization and harm escalation', 'Addresses immediate safety and continuity harm before normal technical convenience, consistent with impact-driven incident management.'),
  D03: m(['GOVERN', 'RESPOND'], ['GV.RR', 'RS.MA'], 'Response roles and accountable incident management', 'Establishes lead, scribe, authority and coordination arrangements needed for accountable response.'),
  D04: m(['DETECT', 'RESPOND'], ['DE.AE', 'RS.AN'], 'Signal validation and investigation', 'Corroborates or refutes the signal while preserving uncertainty instead of treating incomplete evidence as proof.'),
  D05: m(['RESPOND'], ['RS.AN', 'RS.MA'], 'Incident chronology and reporting-anchor analysis', 'Separates occurrence, detection, awareness and decision times because response and reporting analysis depend on distinct events.'),
  D06: m(['RESPOND'], ['RS.AN'], 'Incident magnitude and scope estimation', 'Builds explicit affected and suspected scope hypotheses across assets, services, identities, data and dependencies.'),
  D07: m(['RESPOND'], ['RS.MA'], 'Incident categorization, prioritization and escalation', 'Uses impact, criticality, attacker control, recoverability and uncertainty to support severity decisions.'),
  D08: m(['RESPOND'], ['RS.MA'], 'Incident declaration and response activation', 'Records declare, dismiss or continue-triage decisions with authority, rationale and review obligations.'),
  D09: m(['DETECT', 'RESPOND'], ['DE.AE', 'RS.AN'], 'Volatile evidence preservation', 'Prioritizes short-lived observations before operational action or expiry destroys investigation value.'),
  D10: m(['RESPOND'], ['RS.AN', 'RS.CO'], 'Incident analysis with communication relevance', 'Identifies regulated or sensitive information while legal applicability and notification conclusions remain reviewer-owned.'),
  D11: m(['RESPOND'], ['RS.AN', 'RS.MA'], 'Scenario-aware response activation', 'Activates specialist playbook work from facts and uncertainty without forcing premature attribution or one incident label.'),
  D12: m(['RESPOND', 'RECOVER'], ['RS.MA', 'RC.RP'], 'Business-impact analysis and recovery initiation', 'Connects incident impact, continuity workarounds and recovery priorities.'),
  D13: m(['RESPOND'], ['RS.AN'], 'Event reconstruction and investigative analysis', 'Maintains an uncertainty-aware chronology for scope, recurrence, decisions and reporting.'),
  D14: m(['IDENTIFY', 'RESPOND'], ['ID.IM', 'RS.AN'], 'Recurrence and systemic-improvement analysis', 'Uses prior incidents and corrective-action effectiveness to identify recurrence or shared systemic causes.'),
  D15: m(['RESPOND'], ['RS.AN'], 'Attack-path and persistence analysis', 'Keeps access hypotheses explicit and connects evidence, containment, eradication and recovery trust decisions.'),

  C01: m(['RESPOND'], ['RS.MI'], 'Containment-option analysis', 'Compares benefit, impact, evidence effect, reversibility and authority before mitigation is selected.'),
  C02: m(['RESPOND'], ['RS.MI', 'RS.MA'], 'Authorized containment decision-making', 'Records accountable authorization, emergency deviation, evidence impact, rollback and review requirements.'),
  C03: m(['RESPOND'], ['RS.MI'], 'Containment execution', 'Coordinates scoped isolation and validates whether attacker control, spread or harm actually stopped.'),
  C04: m(['RESPOND'], ['RS.MI'], 'Identity and session mitigation', 'Addresses compromised accounts, tokens, sessions and administrative trust in dependency order.'),
  C05: m(['RESPOND', 'RECOVER'], ['RS.MI', 'RC.RP'], 'Protection of recovery and management control planes', 'Protects backups and administration planes because recovery on untrusted infrastructure can reintroduce compromise.'),
  C06: m(['RESPOND'], ['RS.MI', 'RS.CO'], 'Coordinated supplier/provider mitigation', 'Coordinates externally dependent containment while independently tracking supplier evidence, obligations and uncertainty.'),
  C07: m(['RESPOND'], ['RS.MI', 'RS.AN'], 'Mitigation effectiveness validation', 'Tests whether containment worked rather than equating requested controls with effective containment.'),
  C08: m(['RESPOND', 'RECOVER'], ['RS.MI', 'RC.RP'], 'Continuity and workaround decision-making', 'Balances harm reduction, service continuity, security exposure and rollback during temporary operations.'),
  C09: m(['RESPOND'], ['RS.AN', 'RS.MI'], 'Post-containment scope reassessment', 'Refreshes scope and attacker-control assumptions after containment.'),
  C10: m(['RESPOND'], ['RS.MI', 'RS.MA'], 'Containment trade-off governance', 'Makes business, evidence, privacy/legal and observation conflicts explicit.'),

  E01: m(['RESPOND'], ['RS.MI', 'RS.AN'], 'Root-cause and eradication-scope analysis', 'Bounds cause and treatment scope before visible artifacts are mistaken for the whole intrusion.'),
  E02: m(['RESPOND'], ['RS.MI'], 'Eradication planning and authorization', 'Selects rebuild, clean, replace, restore or monitoring approaches with evidence and business consequences explicit.'),
  E03: m(['RESPOND'], ['RS.MI'], 'Removal of unauthorized access and persistence', 'Removes attacker-controlled access and verifies alternate paths rather than treating artifact deletion as eradication.'),
  E04: m(['RESPOND'], ['RS.MI'], 'Exploited weakness remediation and verification', 'Remediates exploited weaknesses and verifies closure within affected and systemic scope.'),
  E05: m(['RESPOND'], ['RS.MI'], 'Identity-trust restoration', 'Restores identity trust proportionately rather than assuming a password reset resolves tokens, devices or privileged access.'),
  E06: m(['RESPOND'], ['RS.AN', 'RS.MI'], 'Related-scope investigation and hunt', 'Searches related assets and telemetry while recording blind spots and negative-result limitations.'),
  E07: m(['RESPOND', 'RECOVER'], ['RS.MI', 'RC.RP'], 'Eradication verification before recovery', 'Connects eradication validation to safe recovery and monitoring requirements.'),

  H01: m(['RESPOND'], ['RS.AN'], 'Evidence registration and preservation', 'Maintains metadata-only evidence provenance, sensitivity, authority and preservation state.'),
  H02: m(['RESPOND'], ['RS.AN'], 'Evidence integrity and custody', 'Documents custody, verification and acquisition limitations without overstating what a hash or reference proves.'),
  H03: m(['RESPOND'], ['RS.AN'], 'Evidence retention and legal-hold analysis', 'Keeps retention, holds, reviewer authority and exceptions visible before disposal or overwriting.'),
  H04: m(['RESPOND'], ['RS.AN'], 'Evidence accessibility and integrity review', 'Periodically verifies important evidence remains usable and treats failed verification as response-relevant information.'),
  H05: m(['RESPOND'], ['RS.AN'], 'Controlled evidence disposition review', 'Requires explicit review before disposal and preserves exceptions, holds and investigative impact.'),
  H06: m(['RESPOND'], ['RS.AN'], 'External evidence disposition record', 'Records externally performed disposition or retention outcomes while CIRN remains metadata-only.'),

  V01: m(['RECOVER'], ['RC.RP'], 'Recovery prioritization and dependency ordering', 'Prioritizes restoration using criticality, dependencies, evidence constraints and approved objectives.'),
  V02: m(['RECOVER'], ['RC.RP'], 'Restoration-asset validation', 'Validates backups, images and configurations for integrity and contamination before use.'),
  V03: m(['RECOVER'], ['RC.RP'], 'Controlled recovery planning', 'Defines isolated restoration, monitoring, access, validation and rollback before execution.'),
  V04: m(['RECOVER'], ['RC.RP'], 'Controlled recovery execution', 'Records actual restore/rebuild execution, deviations, versions and operators.'),
  V05: m(['RECOVER'], ['RC.RP'], 'Recovery control and function validation', 'Verifies technical controls, security monitoring and business functionality before production acceptance.'),
  V06: m(['RECOVER'], ['RC.RP'], 'Restored-data and transaction integrity', 'Reconciles data, transactions and operational changes created during disruption or attacker control.'),
  V07: m(['RECOVER'], ['RC.RP'], 'Technical and business recovery acceptance', 'Separates technical verification from accountable business/service-owner acceptance.'),
  V08: m(['RECOVER'], ['RC.RP'], 'Post-restoration monitoring', 'Monitors restored services for recurrence and escalates indications that eradication assumptions were wrong.'),
  V09: m(['RECOVER', 'IDENTIFY'], ['RC.RP', 'ID.IM'], 'Recovery-objective evaluation and improvement', 'Compares actual outage and data loss with recovery objectives and converts gaps into improvement.'),
  V10: m(['RECOVER'], ['RC.RP', 'RC.CO'], 'Recovery completion and communication', 'Confirms validated, accepted, monitored recovery and communicates restoration state without equating recovery with closure.'),

  X01: m(['RESPOND'], ['RS.CO', 'RS.MA'], 'Internal coordination and situational awareness', 'Maintains shared objectives, assignments, uncertainty and next briefing times.'),
  X02: m(['RESPOND'], ['RS.CO'], 'Approved stakeholder communication', 'Tracks factual content, uncertainty, audience, approval and lifecycle without automatic transmission.'),
  X03: m(['RESPOND'], ['RS.CO'], 'External reporting coordination and evidence', 'Records versions, channels, submission times and acknowledgements while avoiding automated legal conclusions.'),
  X04: m(['RESPOND'], ['RS.MA'], 'Material decision accountability', 'Records accountable decisions, rationale, risk, evidence and review requirements.'),
  X05: m(['RESPOND'], ['RS.AN', 'RS.MA'], 'Ongoing incident reassessment and reprioritization', 'Reassesses facts, uncertainty, severity and legal relevance as scope and evidence evolve.'),
  X06: m(['RESPOND'], ['RS.MA', 'RS.CO'], 'Responder continuity and shift handover', 'Transfers objectives, blockers, deadlines, decisions and uncertainty across staffing changes.'),
  X07: m(['RESPOND'], ['RS.MA'], 'Incident-record handover and session boundary', 'Prompts controlled transfer of approved records because CIRN is a temporary workspace, not the records repository.'),
  X08: m(['RESPOND'], ['RS.MA', 'RS.CO'], 'Specialist escalation and coordination', 'Escalates capability, authority, capacity and expertise gaps through approved organizational channels.'),

  M01: m(['IDENTIFY'], ['ID.IM'], 'Systemic contributing-cause analysis', 'Turns incident evidence into systemic-cause analysis rather than only local technical fixes.'),
  M02: m(['IDENTIFY'], ['ID.IM'], 'Corrective-action creation', 'Creates owned, measurable corrective actions instead of unassigned lessons.'),
  M03: m(['IDENTIFY'], ['ID.IM'], 'Corrective-action implementation and handover', 'Transfers improvements into controlled organizational ownership without implying CIRN retains them.'),
  M04: m(['IDENTIFY'], ['ID.IM'], 'Improvement effectiveness validation', 'Tests whether implemented improvements reduce recurrence and operational risk.'),
  M05: m(['IDENTIFY'], ['ID.IM'], 'Residual improvement-risk management', 'Keeps deferred corrective risk visible with owner and review date.'),
  M06: m(['IDENTIFY'], ['ID.IM'], 'Recurrence and improvement-effectiveness review', 'Connects recurrence evidence back to prior corrective-action effectiveness.'),
  J01: m(['IDENTIFY'], ['ID.IM'], 'Facilitated post-incident review', 'Supports factual review of what happened, what helped and what failed.'),
  J02: m(['IDENTIFY'], ['ID.IM'], 'Detection, decision and coordination lessons', 'Examines detection quality, decision timing, coordination and information-sharing gaps.'),
  J03: m(['IDENTIFY'], ['ID.IM'], 'Evidence and reporting lessons', 'Reviews evidence preservation, record quality, reporting accuracy and deadline performance.'),
  J04: m(['IDENTIFY'], ['ID.IM'], 'Lesson approval and corrective backlog', 'Converts review findings into approved, owned corrective work.'),
  J05: m(['GOVERN', 'IDENTIFY'], ['GV.PO', 'ID.IM'], 'Plan, playbook and training improvement', 'Feeds validated lessons into response plans, playbooks, training and authority arrangements.'),
  J06: m(['IDENTIFY'], ['ID.IM'], 'Continuous-improvement tracking', 'Tracks effectiveness and recurrence rather than closing lessons because documentation exists.'),
  L01: m(['RECOVER', 'IDENTIFY'], ['RC.RP', 'ID.IM'], 'Scope and recovery acceptance review', 'Confirms scope, acceptance, residual uncertainty and open services before closure.'),
  L02: m(['RESPOND'], ['RS.CO', 'RS.MA'], 'Communication and obligation reconciliation', 'Reconciles outstanding communications, drafts, acknowledgements and external duties before closure.'),
  L03: m(['RESPOND'], ['RS.MA'], 'Residual-risk and open-work acceptance', 'Requires accountable acceptance or handover of residual risk and open work.'),
  L04: m(['RESPOND'], ['RS.AN', 'RS.MA'], 'Final incident summary', 'Produces a factual summary preserving uncertainty, decisions, recovery and remaining work.'),
  L05: m(['RESPOND'], ['RS.AN'], 'Evidence retention handover', 'Assigns external retention, holds and preservation responsibility before session end or closure.'),
  L06: m(['IDENTIFY'], ['ID.IM'], 'Review scheduling and operational handover', 'Ensures learning and improvement continue after response work.'),
  L07: m(['RESPOND'], ['RS.MA'], 'Accountable closure decision', 'Uses explicit closure authority and gates rather than passive disappearance of open work.')
};

function genericCurated(action: ActionDefinition): CuratedMapping {
  if (action.phase === 'PREPARATION') return m(['GOVERN', 'IDENTIFY', 'PROTECT'], ['GV.RM', 'ID.AM', 'PR.AT'], 'Preparedness across governance, context and protective readiness', 'Supports organizational preparation; CIRN does not itself establish policy, authority, asset knowledge or resilience.');
  if (action.id.startsWith('SC-RAN')) return m(['RESPOND', 'RECOVER'], ['RS.MI', 'RC.RP'], 'Ransomware-specific containment and recovery considerations', 'Adds ransomware-focused evidence, decision and restoration checks to baseline response.');
  if (action.id.startsWith('SC-PHI')) return m(['RESPOND'], ['RS.AN', 'RS.MI'], 'Phishing and credential-compromise response', 'Adds targeted analysis and mitigation for malicious messages, credential use, sessions and recipient exposure.');
  if (action.id.startsWith('SC-PDB')) return m(['RESPOND'], ['RS.AN', 'RS.CO'], 'Personal-data breach analysis and coordination', 'Adds privacy-sensitive fact gathering and communication tracking while legal conclusions remain reviewer-owned.');
  if (action.id.startsWith('SC-DOS')) return m(['RESPOND', 'RECOVER'], ['RS.MI', 'RC.RP'], 'Availability attack mitigation and restoration', 'Adds provider coordination, traffic-control validation and service restoration checks.');
  if (action.id.startsWith('SC-END')) return m(['RESPOND'], ['RS.AN', 'RS.MI'], 'Endpoint compromise analysis and mitigation', 'Adds endpoint-specific isolation, collection, rebuild and monitoring work.');
  if (action.id.startsWith('SC-CLD')) return m(['RESPOND'], ['RS.AN', 'RS.MI'], 'Cloud/control-plane analysis and mitigation', 'Adds tenant, identity, audit-log, configuration and control-plane trust checks.');
  if (action.id.startsWith('SC-SUP')) return m(['RESPOND'], ['RS.CO', 'RS.MI'], 'Supplier incident coordination and mitigation', 'Adds supplier evidence, independent status, contractual coordination and downstream impact work.');
  if (action.id.startsWith('SC-INS')) return m(['RESPOND'], ['RS.AN', 'RS.MI'], 'Insider/misuse investigation and mitigation', 'Adds proportionate access analysis, HR/legal coordination, evidence preservation and access mitigation.');
  return m(['RESPOND'], ['RS.MA'], 'Cross-cutting incident management', 'Supports accountable coordination, record quality and response administration.');
}

function categoriesFor(action: ActionDefinition): CuratedMapping {
  return CURATED[action.id] ?? genericCurated(action);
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
