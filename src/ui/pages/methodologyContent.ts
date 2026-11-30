export interface MethodologySourceRow {
  readonly source: string;
  readonly use: string;
  readonly boundary: string;
}

export const standardsRows: readonly MethodologySourceRow[] = [
  {
    source: 'NIST Cybersecurity Framework (CSF) 2.0',
    use: 'Provides the six-function risk-management taxonomy — Govern, Identify, Protect, Detect, Respond and Recover — used for topic-level traceability of CIRN actions.',
    boundary: 'CSF alignment is not organizational CSF implementation, certification or endorsement. CIRN does not establish governance, controls, asset inventory or enterprise risk tolerance.'
  },
  {
    source: 'NIST SP 800-61 Revision 3',
    use: 'Informs declaration, analysis, coordination, evidence handling, mitigation, recovery, communication and improvement activities. The in-application action traceability uses CSF categories such as DE.AE, RS.AN, RS.MA, RS.CO, RS.MI, RC.RP and ID.IM where relevant.',
    boundary: 'CIRN is not “NIST compliant” or “NIST certified.” SP 800-61r3 is organizational guidance; conformity depends on the organization’s people, authority, controls, suppliers, records and decisions.'
  },
  {
    source: 'SANS Dynamic Approach to Incident Response (DAIR)',
    use: 'Supplies the responder-facing activity language: Detect, concurrent Verify & Triage, Scope, Contain, Eradicate, Recover and Debrief. CIRN treats Scope, Contain, Eradicate and Recover as an iterative response-actions loop rather than a rigid waterfall.',
    boundary: 'CIRN adapts concepts at topic level under the work’s CC BY 4.0 license. It does not reproduce the book, implement a SANS-approved product or claim SANS endorsement.'
  },
  {
    source: 'ISO/IEC 27035-1, -2, -3 and -4',
    use: 'Used as abstract alignment for incident-management principles, preparation and learning, ICT response operations and multi-organization coordination.',
    boundary: 'Only catalogue abstracts and topic-level relationships are represented. CIRN does not reproduce licensed ISO text and does not certify conformity with ISO/IEC 27035.'
  },
  {
    source: 'NIST SP 800-184',
    use: 'Informs recovery planning, restoration validation, rollback awareness, service acceptance and post-restoration improvement.',
    boundary: 'CIRN does not restore systems, validate backups or prove that a recovered service is clean.'
  },
  {
    source: 'NIST SP 800-150 and FIRST TLP 2.0',
    use: 'Inform information-sharing sensitivity, coordination and the use of Traffic Light Protocol labels when recording communications or external sharing context.',
    boundary: 'A TLP label is a sharing restriction label, not legal advice, classification authority or proof that recipients complied with it.'
  },
  {
    source: 'NIST SP 800-88 Revision 2',
    use: 'Informs evidence disposition and media-sanitization caution, especially where legal holds or uncertain ownership intersect with destruction or reuse decisions.',
    boundary: 'CIRN does not perform sanitization and never treats a sanitization action as authorized merely because it is technically possible.'
  },
  {
    source: 'CISA ransomware guidance and incident/vulnerability response playbooks',
    use: 'Provide operational topic alignment for ransomware, phishing, endpoint, cloud, supplier and other scenario checklists.',
    boundary: 'United States federal playbook duties are not universal organizational or European Union duties. CIRN adapts operational topics rather than copying a jurisdictional obligation.'
  },
  {
    source: 'MITRE ATT&CK, CIS Controls and OWASP ASVS',
    use: 'May provide optional adversary-behavior tags, improvement mapping and application-security verification context.',
    boundary: 'ATT&CK is a knowledge base, not an incident lifecycle; CIS Controls and ASVS are improvement or verification references, not the core CIRN response workflow.'
  },
  {
    source: 'CISSP-informed professional practice',
    use: 'Informs the emphasis on accountability, evidence, communication, business continuity, recovery, ethics, documentation and lessons learned.',
    boundary: '“CISSP-informed” describes design influence only. CIRN is not certified, endorsed or approved by ISC2, and software use does not confer professional certification or judgment.'
  }
];


export const baselineRuleRows = [
  ['R-SAFE-01', 'Safety', 'D02 incomplete → assess immediate harm, safety and urgency.'],
  ['R-EVID-01', 'Legal/evidence urgent', 'D09 incomplete → preserve short-lived observations and evidence.'],
  ['R-LEAD-01', 'Critical question', 'D03 incomplete → establish incident leadership and decision coordination.'],
  ['R-REG-01', 'Critical question', 'D08 incomplete → choose the verification outcome: continue, stop or defer.'],
  ['R-CONT-01', 'Control trust', 'Potential significance, recorded containment or completed verification → assess containment urgency and strategy.'],
  ['R-CONT-02', 'Control trust', 'C01 complete but C02 incomplete → authorize coordinated containment.'],
  ['R-CONT-03', 'Control trust', 'C01 complete but C03 incomplete → coordinate network, host, identity and cloud containment.'],
  ['R-CONT-04', 'Control trust', 'Control-plane compromise confirmed → address compromised identities and sessions.'],
  ['R-BC-01', 'Critical question', 'D12 incomplete → establish business impact, priorities and continuity route.'],
  ['R-SCOPE-01', 'Critical question', 'D06 incomplete → scope progressively from indicators and dependencies.'],
  ['R-PRIV-01', 'Normal', 'D10 incomplete → assess personal-data and legal relevance without treating this as a breach conclusion.'],
  ['R-ID-01', 'Normal', 'D15 incomplete → establish attacker-access and persistence hypotheses.'],
  ['R-EVID-02', 'Legal/evidence urgent', 'Relevant logs or volatile data near expiry → reprioritize evidence preservation.'],
  ['R-REC-01', 'Normal', 'Recovery requested → prioritize service recovery while missing trust evidence remains visible.'],
  ['R-REC-02', 'Control trust', 'Compromise found after restoration → hunt for incomplete eradication and related compromise.'],
  ['R-CLOSE-01', 'Normal', 'Closure requested → review loop exit, scope and recovery acceptance instead of automatic closure.'],
  ['R-PIR-01', 'Normal', 'Operational closure recorded → facilitate debrief, after-action review and corrective transfer.'],
  ['R-HOLD-01', 'Legal/evidence urgent', 'Active hold intersects evidence scope → proposed disposal requires authorized review.'],
  ['R-OFF-01', 'Normal', 'Session-loss risk present → complete the session-end records checkpoint.'],
  ['R-CLOCK-01', 'Legal/evidence urgent', 'Deadline anchor missing, ranged or disputed → assess submission/clock evidence rather than inventing an anchor.'],
  ['R-LOOP-01', 'Critical question', 'New affected service confirmed or post-restore compromise found → review response-loop triggers and reassess.'],
  ['R-UPDATE-01', 'Normal', 'Compatible methodology update available → review before activation; no silent mid-incident migration.']
] as const;

export const legalRows: readonly MethodologySourceRow[] = [
  {
    source: 'GDPR — Regulation (EU) 2016/679 and EDPB breach guidance',
    use: 'Supports controller/processor applicability worksheets, awareness timestamps, breach-risk facts, documentation, notification planning and provisional deadline handling.',
    boundary: 'CIRN does not decide whether a personal-data breach is notifiable, which authority is competent, whether an exception applies or whether a draft is legally sufficient.'
  },
  {
    source: 'NIS2 — Directive (EU) 2022/2555, Implementing Regulation (EU) 2024/2690 and ENISA technical guidance',
    use: 'Supports entity/service applicability questions, significance inputs, early-warning/notification/final-report clock concepts and evidence expectations for covered digital sectors.',
    boundary: 'National transposition, entity status, sector exceptions, significance and reporting route must be assessed by the organization and qualified advisers. CIRN never displays a universal “NIS2 compliant” result.'
  },
  {
    source: 'Greek cybersecurity framework — Law 5160/2024 and National Cybersecurity Authority route',
    use: 'Supports a Greece-specific worksheet and a maintained reference to the national reporting route where applicability has been assessed.',
    boundary: 'The route reference is not an embedded authoritative form and does not replace verification of the current law, authority assignment, sector exception or portal version.'
  },
  {
    source: 'DORA — Regulation (EU) 2022/2554 and related delegated/implementing regulations',
    use: 'Supports financial-entity applicability, major-incident classification inputs, awareness/report submission timestamps, adjusted-clock concepts and separate report versions.',
    boundary: 'CIRN does not infer financial-entity status, major classification, exemption, holiday adjustment or official form completeness from generic severity labels.'
  },
  {
    source: 'Cyber Resilience Act — Regulation (EU) 2024/2847',
    use: 'Supports manufacturer/product applicability questions and separate awareness concepts for actively exploited vulnerabilities and severe product incidents.',
    boundary: 'Ordinary enterprise malware does not create CRA duties by itself. Product scope, manufacturer role, transitional dates, measure availability and reporting procedure require assessment.'
  },
  {
    source: 'Contractual, sectoral, internal and custom obligations',
    use: 'Allows separate obligation records, source versions, anchors, recipients, clocks and submission evidence to be represented rather than forcing every duty into a statutory template.',
    boundary: 'CIRN cannot know private contracts or internal policy. A shorter internal target must not be confused with a statutory outer limit.'
  }
];
