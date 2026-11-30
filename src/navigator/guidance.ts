import type { ActionDefinition } from '@/domain/actionTypes';

export interface OperationalGuidance {
  readonly steps: readonly string[];
  readonly completionProof: readonly string[];
  readonly cautions: readonly string[];
}

const OVERRIDES: Readonly<Record<string, readonly string[]>> = {
  D01: [
    'Write down the original signal exactly as received before interpreting it: source, reporter, first observed time, affected asset/service and exact wording or alert identifier.',
    'Preserve the original alert, email, screenshot reference, ticket or sensor event externally; do not paste secrets or large payloads into CIRN.',
    'Record what is confirmed, what is only reported, and what is currently unknown.'
  ],
  D02: [
    'Ask whether people, safety-critical service, healthcare, industrial control, transport, emergency communication or essential continuity could be affected.',
    'If credible, escalate immediately through the organization’s safety/continuity route before normal cyber triage; do not wait for complete technical certainty.',
    'Record who was informed, when, the immediate protective action and the remaining uncertainty.'
  ],
  D03: [
    'Name one accountable incident lead and one scribe; if the same person holds both roles, record that explicitly.',
    'Agree the immediate objective, decision authority, next briefing time and out-of-band coordination channel.',
    'Record role assignments as local/self-asserted unless verified through the organization’s roster.'
  ],
  D04: [
    'Corroborate or refute the event of interest using independent evidence, then enrich technical indicators with threat intelligence and local false-positive knowledge.',
    'Pivot only enough to inform verification; enterprise-wide IOC hunting belongs to the scope activity after verification.',
    'Record attribution confidence, relevance, attacker capability, time window, data sources examined and the evidence reference.'
  ],
  D05: [
    'Record separate times for first occurrence, first detection, organizational awareness, escalation and each external notification trigger.',
    'Use the best available source and preserve original timezone/input; do not overwrite uncertain times.',
    'Flag disputed or missing anchors because they may affect reporting clocks.'
  ],
  D06: [
    'Build the canonical IOC inventory from verification: file, network, process, configuration, account and behavioral indicators.',
    'Hunt progressively: prioritize critical assets, expand laterally from confirmed systems, then sweep the wider environment as evidence and capacity allow.',
    'Separate confirmed, suspected, ruled-out and unknown scope; document visibility gaps and blind spots.'
  ],
  D07: [
    'Assess functional impact, data impact, affected asset criticality, attacker control, recovery difficulty and uncertainty.',
    'Compare the result with the organization’s severity policy; accept or override severity only with an accountable rationale.',
    'Reassess when scope, control-plane trust, personal-data exposure or safety impact changes.'
  ],
  D08: [
    'Choose one explicit DAIR verification outcome: continue with response, stop as benign or false positive, or defer pending defined additional information.',
    'For continue, present risk, impact and recommended actions to decision-makers so they can allocate resources and engage legal, business or specialist support.',
    'For stop or defer, document evidence, time window, rationale, reviewer, review time and stakeholder notification; silence is not a dismissal decision.'
  ],
  D09: [
    'Identify short-lived evidence first: volatile memory, authentication/session logs, cloud audit trails, DHCP/VPN logs, ephemeral containers, CCTV or supplier-held events.',
    'Ask the responsible system owner to preserve/export it externally before routine containment or reboot destroys it.',
    'Record the external location, custodian, retention/expiry risk and whether preservation is requested, confirmed or verified.'
  ],
  D10: [
    'Assess whether personal data, credentials, financial data, health data, confidential business data or regulated information may be exposed.',
    'Treat legal applicability as reviewer-owned; do not wait for a final legal conclusion before preserving evidence or assessing deadlines.',
    'Record privacy/legal uncertainty explicitly and escalate to the privacy/legal role where appropriate.'
  ],
  D11: [
    'Select all plausible scenario playbooks rather than forcing a single label; unknown remains acceptable.',
    'Use scenario tasks as additions to baseline evidence, communication, continuity and recovery duties.',
    'Review activation when facts change and record why a scenario is active, inactive or still uncertain.'
  ],
  D12: [
    'Identify affected business services, maximum tolerable disruption, current workaround quality and continuity owner.',
    'Connect cyber response to business continuity without delegating incident command away implicitly.',
    'Record recovery priorities and any emergency continuity decision or escalation.'
  ],
  D13: [
    'Maintain the canonical attack-progression timeline: initial compromise, patient zero where knowable, lateral movement, persistence, data access or exfiltration and response milestones.',
    'Mark uncertain and disputed times rather than forcing false precision; annotate the same timeline as eradication and recovery evidence appears.',
    'Use timeline gaps to drive the next scoping iteration and the final debrief narrative.'
  ],
  D14: [
    'Check previous incidents, repeat alerts, open corrective actions and similar affected assets for recurrence or common root cause.',
    'Record whether this is isolated, recurrent, part of a broader campaign or unknown.',
    'Use recurrence to adjust severity, scope hypotheses and systemic remediation.'
  ],
  D15: [
    'Hypothesize initial access, privilege use, persistence, command/control and lateral movement separately; do not treat one hypothesis as fact.',
    'Assess whether identity, administration, backup, endpoint-management or cloud control planes are trusted.',
    'Record what evidence would confirm or refute each access hypothesis before recovery depends on it.'
  ],
  C01: [
    'Assess urgency triggers first: active destruction or encryption, ongoing exfiltration, critical operations or safety impact, and regulatory time pressure.',
    'Compare passive, active, adaptive and deceptive containment approaches, balancing evidence preservation, intelligence value, business disruption and attacker awareness.',
    'Plan coordinated timing across identity, endpoint, network, application, cloud and supplier teams; simultaneous action may be necessary to prevent pivoting.'
  ],
  C02: [
    'Confirm who is authorized to approve the containment action and whether executive/emergency authority is required.',
    'Record affected services, expected disruption, evidence impact, rollback approach, review time and escalation path before execution where possible.',
    'If emergency action occurred first, record the deviation, urgent reason, evidence impact and review deadline immediately afterward.'
  ],
  C03: [
    'Implement scoped network, host, identity, application, cloud or SaaS controls appropriate to the environment rather than defaulting to total shutdown.',
    'Invalidate compromised credentials, sessions, refresh tokens, API keys, OAuth grants, automation tokens and third-party integrations in dependency order.',
    'Preserve investigative access and evidence where possible; record exact changes, operators, times, business impact and rollback.'
  ],
  C04: [
    'Identify compromised or potentially compromised users, service accounts, tokens, sessions, API keys, devices and administrative roles.',
    'Coordinate revocation, reset, reissue or monitoring in dependency order; avoid locking out response/control access unintentionally.',
    'Record which identities remain untrusted and what evidence proves reset or revocation completed.'
  ],
  C05: [
    'Protect backups, snapshots, restore images, directory/identity administration, endpoint management, logging and cloud control planes from attacker influence.',
    'Verify independent administrative access and preserve configuration/state evidence before changing controls.',
    'Treat backup/control-plane compromise as a high-priority scope and recovery constraint.'
  ],
  C06: [
    'Contact affected providers/suppliers through approved channels; request preservation, scope, indicators, actions taken and next update time.',
    'Record independent status evidence rather than relying solely on supplier assurances.',
    'Track contractual or regulatory notification duties separately from operational coordination.'
  ],
  C07: [
    'Validate whether harmful activity, spread, command/control, unauthorized access and exposure have actually stopped or diminished.',
    'Monitor for bypasses, attacker adaptation, incomplete scope, token reuse, hidden persistence and new affected services.',
    'Mark containment effective, partial or ineffective with evidence; trigger another response-loop iteration when needed.'
  ],
  C08: [
    'Assess continuity/workaround impact, data consistency, security exposure and dependency risk before activation.',
    'Record who approved activation, expected duration, rollback conditions and user/service communication.',
    'Monitor whether the workaround preserves essential service without expanding attacker access.'
  ],
  C09: [
    'Re-scope after containment using new indicators, telemetry and control outcomes rather than assuming the original scope remains accurate.',
    'Add newly discovered systems, accounts, services, suppliers and data; preserve new short-lived evidence before expiry.',
    'Update severity, recovery order, communications and playbooks, then decide whether another scope, contain, eradicate or recover iteration is required.'
  ],
  C10: [
    'Identify conflicts among business continuity, evidence preservation, privacy/legal constraints and attacker observation.',
    'Escalate intentional attacker observation or high-disruption containment to authorized leadership/legal review where required.',
    'Record the chosen balance, review time and conditions that would change the decision.'
  ],
  E01: [
    'Conduct focused evidence analysis to determine initial access, exploited weakness, persistence and required treatment scope.',
    'Perform root-cause analysis beyond the visible artifact, including contributing control, process, configuration or supplier causes.',
    'Record confirmed cause, hypotheses, evidence gaps and indicators requiring another scoping pass.'
  ],
  E02: [
    'Choose rebuild, clean, replace, restore, revoke or monitor approaches per asset class and trust level.',
    'Prefer rebuild/replacement when trust cannot be established; document business/evidence impact and rollback approach.',
    'Obtain the correct technical/system-owner approval before destructive or disruptive treatment.'
  ],
  E03: [
    'Remove persistence, unauthorized access, malware, malicious configuration, exposed credentials, tokens, sessions, remote access and command/control paths.',
    'Expand remediation to blast-radius accounts and identity primitives found during scoping, including cloud, hybrid and service-principal trust.',
    'Recheck alternate access paths after each removal; preserve evidence before removal where lawful and operationally possible.'
  ],
  E04: [
    'Remediate the exploited weakness in the affected scope: patch, configuration correction, exposure reduction, credential control or compensating measure.',
    'Verify the weakness is actually closed rather than merely scheduled.',
    'Create systemic corrective work where the same weakness exists elsewhere.'
  ],
  E05: [
    'Re-establish identity trust proportionately: credential reset, session/token revocation, device trust, privileged-access review and control-plane validation.',
    'Do not restore broad access merely because passwords were reset if endpoint, token, MFA or administrative trust remains uncertain.',
    'Record residual identity risk and monitoring requirements.'
  ],
  E06: [
    'Hunt across related assets, identity activity, network telemetry, cloud control planes and supplier scope using revised indicators and access hypotheses.',
    'Treat negative results as bounded by telemetry quality and time coverage, not proof of absence.',
    'If new indicators, reinfection or incomplete eradication appear, trigger another response-loop iteration instead of forcing linear completion.'
  ],
  E07: [
    'Verify for each recovery scope that attacker access/persistence is removed or isolated, exploited weakness is treated and monitoring is in place.',
    'Obtain technical validation before business recovery acceptance.',
    'Record any residual uncertainty that must be monitored after restoration.'
  ],
  V01: [
    'Prioritize restoration using service criticality, dependencies, safety, data integrity, evidence constraints and business continuity objectives.',
    'Restore in dependency order; identity/control-plane trust may need to precede dependent business services.',
    'Record approved recovery objectives, order, owner and criteria for moving to the next service.'
  ],
  V02: [
    'Validate backup/image/configuration integrity, provenance, completeness and possible contamination before use.',
    'Check restoration assets for indicators, persistence, vulnerable configurations and root-cause artifacts.',
    'Do not use unvalidated backups or images merely because they are available.'
  ],
  V03: [
    'Define isolated restoration environment, access controls, monitoring, validation steps, rollback and reconnection criteria.',
    'Approve the plan through the appropriate technical/system/business authority.',
    'Record dependencies, evidence-preservation constraints and rollback triggers.'
  ],
  V04: [
    'Execute restore/rebuild according to the approved plan and record exact versions, sources, times, operators and deviations.',
    'Maintain isolation or restricted access until validation criteria are met.',
    'Record failures honestly and choose remediation rather than hiding unsuccessful restoration.'
  ],
  V05: [
    'Conduct functional and security testing: business function, authentication, logging, security coverage, backup protection, network restrictions and integrations.',
    'Use independent verification where practical and capture test results externally.',
    'Do not reconnect merely because the system boots or users can sign in.'
  ],
  V06: [
    'Reconcile transactions, files, queues, identities, configuration and data changes created during outage or attacker control.',
    'Determine whether data loss, corruption, fraudulent activity or manual re-entry requires business correction.',
    'Record reconciliation owner, exceptions and unresolved integrity concerns.'
  ],
  V07: [
    'Obtain technical acceptance and business/service-owner acceptance separately before reconnection or production use.',
    'Record residual risk, monitoring requirements, rollback criteria and authority.',
    'Do not mark service accepted in CIRN unless both acceptance decisions exist.'
  ],
  V08: [
    'Monitor restored services for recurrence, unauthorized access, performance/data anomalies and control failures.',
    'Define monitoring owner, duration, indicators, escalation thresholds and review time.',
    'Escalate recurrence immediately and reassess eradication/scope rather than treating recovery as complete.'
  ],
  V09: [
    'Compare actual outage/data loss with recovery-time and recovery-point objectives or organizational expectations.',
    'Record deviations, causes and business impact without hiding behind technical success.',
    'Convert systemic recovery weaknesses into corrective actions.'
  ],
  V10: [
    'Confirm restoration is validated, accepted, monitored and communicated; record residual risks and ongoing operational ownership.',
    'Remove or relax containment only deliberately: inventory each control and document why it is retained, reversed or transferred.',
    'Do not treat recovery completion as incident closure; debrief, evidence, communication and improvement may continue.'
  ],
  H01: [
    'Register evidence as metadata only: source, owner, location/reference, purpose, collection method, sensitivity and preservation authority.',
    'Do not paste secrets, memory dumps or large raw artifacts into CIRN.',
    'Record whether preservation is merely requested, externally confirmed or independently verified.'
  ],
  H02: [
    'Record custody transfers, verification events, hash status when applicable, access restrictions and acquisition limitations.',
    'A hash or reference does not prove lawful collection or admissibility by itself; preserve context and provenance.',
    'Correct custody mistakes through a new attributed correction event rather than overwriting history.'
  ],
  H03: [
    'Assess retention, legal hold, regulatory, contractual and investigative requirements with the appropriate legal/evidence owner.',
    'Record scope, basis, reviewer, exceptions and review schedule.',
    'Do not dispose of or overwrite evidence while hold/retention status is unresolved.'
  ],
  H04: [
    'Periodically verify that important evidence remains accessible, readable, complete and consistent with recorded hashes/references.',
    'Prioritize volatile, supplier-held and short-retention evidence.',
    'Record failed verification immediately and reassess investigative impact.'
  ],
  X01: [
    'Brief the team on current objective, confirmed facts, uncertainty, assignments, blockers, safety/privacy concerns and next decision points.',
    'Record next briefing time and ownership changes.',
    'Use short recurring briefings rather than relying on chat memory.'
  ],
  X02: [
    'Write audience-specific factual content; separate confirmed facts, uncertainty, actions underway, impact and next update time.',
    'Obtain recorded approval before external or sensitive communication.',
    'CIRN never transmits the communication; record channel/status after the approved organization sends it.'
  ],
  X04: [
    'Record material decisions with owner, authority, rationale, options considered, impact, risk and review time.',
    'Do not bury irreversible containment, notification, recovery or closure decisions in free-form notes.',
    'Correct decisions through superseding decisions rather than rewriting history.'
  ],
  X05: [
    'Check DAIR iteration triggers: new IOCs, incomplete eradication or reinfection, forensic findings that expand scope, changed business priorities or changed regulatory obligations.',
    'Reassess facts, severity, scope, containment, eradication, recovery order, legal relevance and resources with decision-makers.',
    'Record whether another response-loop iteration is required, who approved loop exit, residual uncertainty and monitoring plans.'
  ],
  X06: [
    'At handover, brief current objective, active/blocked work, evidence risk, legal clocks, recovery state, communications due and decisions pending.',
    'Name the incoming owner/scribe and next briefing time.',
    'Record unresolved uncertainty explicitly rather than relying on memory.'
  ],
  X07: [
    'Before ending the browser session, generate and copy or print the report, evidence references, decision summary and open questions into the organization’s authorized records system.',
    'Confirm the user understands CIRN cannot recover the session after tab closure.',
    'Do not treat manual copying as automatic backup or as a CIRN export.'
  ],
  X08: [
    'Escalate when the incident exceeds available authority, expertise, capacity, legal/privacy knowledge, forensic capability or responder endurance.',
    'Record what assistance is requested, why, urgency, information shared and expected response time.',
    'Use external support through approved organizational channels only.'
  ]
};

function familyGuidance(action: ActionDefinition): readonly string[] {
  const output = action.completionChecks[0] ?? 'a clear operational result';
  if (action.phase === 'PREPARATION') return [
    `Translate the preparedness item into an organizational artifact or verified arrangement: ${output}.`,
    'Name the accountable owner, reviewer, evidence/reference location and review date; preparation is organizational work, not a promise created by ticking a box.',
    'Record gaps honestly and convert them into corrective or readiness actions.'
  ];
  if (action.phase === 'REMEDIATION') return [
    `Connect the lesson or systemic cause to a controlled improvement producing: ${output}.`,
    'Assign an owner, sponsor, due/review date and objective effectiveness measure.',
    'Do not mark improvement effective merely because a change was implemented; verify that recurrence risk actually decreased.'
  ];
  if (action.phase === 'CLOSURE' || action.phase === 'POST_INCIDENT_REVIEW') return [
    `Use evidence, timeline, decisions, communications, recovery acceptance and open corrective work to produce: ${output}.`,
    'Separate facts from opinions, identify uncertainty and preserve accountability for residual risk.',
    'Ensure lessons become owned corrective actions and do not imply CIRN retains records after session end.'
  ];
  if (action.scenarios.length === 1 && action.scenarios[0] !== 'BASELINE') return [
    action.steps[0] ?? `Perform the scenario-specific work required for: ${action.title}.`,
    'Record actor, time, scope, uncertainty, evidence reference and whether the result confirms, refutes or leaves the scenario hypothesis open.'
  ];
  return [
    `Confirm the affected scope, authority, dependency and evidence constraints for: ${action.title}.`,
    `Perform the operational work needed to produce: ${output}.`,
    'Record the result, actor, time, uncertainty, supporting reference and any follow-up or rollback requirement.'
  ];
}

export function guidanceForAction(action: ActionDefinition): OperationalGuidance {
  const specific = OVERRIDES[action.id];
  return {
    steps: specific ?? familyGuidance(action),
    completionProof: action.completionChecks,
    cautions: [
      ...(action.executionRisk === 'BUSINESS_DISRUPTION' ? ['Potentially disruptive: confirm authority, expected service impact, rollback and review time.'] : []),
      ...(action.executionRisk === 'EVIDENCE_LOSS' ? ['Evidence may expire or change: preserve externally before destructive or routine operational action where possible.'] : []),
      ...(action.executionRisk === 'SAFETY' ? ['Safety or essential continuity may be affected: escalate immediately rather than waiting for perfect certainty.'] : []),
      ...(action.executionRisk === 'PRIVILEGE_CHANGE' ? ['Privileged trust changes can lock out responders or conceal attacker access; coordinate carefully.'] : [])
    ]
  };
}
