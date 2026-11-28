# Cyber Incident Response Navigator (CIRN)
## Product, methodology, architecture, content and implementation contract

**Version:** 1.0 — comprehensive replacement specification  
**Research cut-off:** 28 November 2026  
**Specification language and initial application language:** English  
**Audience:** Incident response teams in organizations across sectors in Greece and the EU  
**Primary use:** Real incident handling  
**Architecture:** Client-first; independently useful with no application server or database  
**Suite context:** Tools4U / ILIADIS Cyber Intelligence Suite  
**Delivery status:** Detailed implementation baseline; deployment-specific legal applicability and licensed-standard clause validation remain explicit release controls.

> Build an explainable incident response navigator that remains usable when the organization's normal infrastructure is unavailable. The core product must help a human team decide what to do next, record what it did and why, preserve relevant records, restore services responsibly, and carry improvements through to verified completion.

## Document navigation

1. Authority, scope and resolved decisions
2. Findings from the supplied material and research
3. Source register and verification rules
4. Product requirements and delivery boundaries
5. Nine-phase lifecycle and concurrent workstreams
6. Roles, authority and working under pressure
7. Incident facts, classification and severity
8. Deterministic recommendation engine
9. Baseline action catalogue
10. Scenario playbooks
11. Regulatory profiles and deadline engine
12. Evidence preservation, custody and retention
13. Recovery, remediation, closure and review
14. Communications, reporting and suite handoffs
15. Screens and interaction contracts
16. Client architecture and offline boot
17. Local security and encrypted storage
18. Data contracts and schemas
19. Portable incident packages and imports
20. Optional PHP/MySQL collaboration service
21. Methodology governance and updates
22. Training mode
23. Security and privacy assurance
24. Test fixtures and acceptance criteria
25. Build sequence, repository layout and completion contract
26. Traceability, assumptions and remaining deployment decisions

---

# 1. Authority, scope and resolved decisions

## 1.1 Instruction precedence

This document supersedes version 1.0 where they differ. Apply the user's confirmed requirements first. Do not reintroduce server dependence, rename the app, turn the product into a training-only simulator, or substitute a generic task manager.

The coding agent SHALL read this entire document, produce a requirement-to-implementation checklist, and implement by milestone. It SHALL NOT silently reduce the content catalogue, skip offline tests, invent law, or replace deterministic rules with an LLM.

Within this specification, SHALL/MUST identifies a CIRN product requirement. It does **not** by itself identify a legal obligation imposed on a user organization. Legal requirements need a separate applicability assessment and source reference.

## 1.2 Confirmed product decisions

| Decision | Required implementation |
|---|---|
| Name | Cyber Incident Response Navigator; abbreviation CIRN |
| Operational purpose | Real incident handling is primary |
| Geography | EU baseline plus Greece jurisdiction profile; organizations across sectors |
| Language | English specification and English UI; externalize strings for future translation |
| Processing | Classification, guidance, clocks, reports, search and ordinary persistence run in browser |
| Backend | Optional; PHP/MySQL may provide explicitly enabled shared services |
| Offline | After verified client download, continue core work when API, database, identity provider or network fails |
| Human control | Advise and document; execute no endpoint, cloud, network or account response actions |
| Evidence | Metadata and repository references in the baseline; no mandatory raw artifact uploads |
| Regulatory support | Useful local assessments and clocks; external regulatory tool is optional |
| Training | Secondary, isolated mode; may follow the operational release |
| AI | Not required and absent from the baseline implementation |

## 1.3 Explicit engineering defaults

These are design choices, not facts inferred about a particular organization:

- Build a static TypeScript application with React, Vite, IndexedDB and a service worker. Package all runtime dependencies locally. Pin tested versions at project creation, using versions supported at that time.
- Use a dedicated HTTPS origin for production. Support subpath hosting by build configuration, with hash routing to avoid mandatory rewrite rules.
- Make single-device operation complete before optional collaboration.
- Use encrypted persistent local workspaces for live incidents; provide an explicit memory-only emergency workspace if persistence is unavailable.
- Separate organization preparation records from case-specific incident records.
- Use metadata-only evidence references initially. Never make browser storage the only intended repository for forensic originals.
- Do not introduce accounts for local-only operation. An application passphrase unlocks a local vault; it is not an authenticated corporate identity.
- Ship a general operational profile for all sectors. Enable DORA, CRA manufacturer and sector-specific NIS2 modules only through explicit context.

## 1.4 Product exclusions

CIRN is not a SIEM, SOAR, EDR, forensic acquisition suite, legal advice service, compliance certification tool, enterprise evidence vault or autonomous incident commander. No automatic regulator/customer submissions, ransom payment processing, live attack simulation, production scanning, malware execution or destructive remediation.

IT service management may supply tickets and workarounds, but restoring a service ticket is not sufficient evidence of security incident closure.

---

# 2. Findings from the supplied material and research

## 2.1 What version 1.0 contributes

Preserve its central proposition: state-aware recommendations, source provenance, human decisions, eight initial scenario families, methodology versioning, suite handoffs and post-incident learning. Replace its implicit server-centric entity model with a local domain model and optional replication. Replace a single linear stage machine with parallel phase and service-scope tracking. Replace the overloaded “MUST DO” label with distinct obligation basis, operational priority and workflow requirement fields.

Version 1.0 deferred reporting, custom policies and some recovery features too far. Basic local reports, export/import, organization preparation, evidence retention and recovery validation are operational baseline requirements here.

## 2.2 Supplied `ir-cisso.odf`

The uploaded file is actually a ten-page PDF extract, with printed pages 502–511, headed “Domain 7 Security Operations.” Its complete book title, edition and licensing provenance are not established. Treat it as user-supplied educational material, not binding or independently verified authority.

Use its ideas concerning coordination, preparation exercises, third parties, documentation, reporting, recovery, remediation and facilitated lessons learned. Do not reproduce its prose or identify its publisher by guesswork.

Correct or qualify the following before implementing advice:

- An incident need not already have produced measurable damage before investigation or response starts.
- A personal data breach can involve destruction, loss or alteration, as well as unauthorized disclosure or access. Exfiltration is not the only relevant event.
- Apparent containment by an automated tool does not establish complete scope or remove the need for appropriate assessment.
- Select responders from dependencies and required expertise; an initial Windows symptom does not exclude identity, Linux, network, SaaS or business expertise.
- Do not recommend organization-wide password resets or stopping all email as generic phishing defaults.
- Law enforcement reporting is contextual, not an unconditional duty for every cyber incident.
- Card-payment requirements are often contractual/industry obligations; label them accurately rather than presenting PCI as a public regulator.
- Evidence preservation begins when potentially relevant material is identified, including before formal declaration.
- Recovery may overlap containment and analysis, but reconnection requires scope-specific safety checks.
- Media sanitization or cryptographic erasure is not a universal safe deletion recipe, particularly with SSDs, shared keys, cloud replicas or legal holds.

## 2.3 Important research corrections

- NIST SP 800-61 Rev. 3 is final, published April 2025, and supersedes Rev. 2. Use its CSF 2.0 context; CIRN's nine phases are a product normalization, not NIST's purported nine-step lifecycle. [S01]
- NIST IR 8374 Rev. 1 is final as of June 2026; do not leave it described as a draft. [S05]
- DORA classification, report deadlines and forms need distinct instruments: 2024/1772, 2025/301 and 2025/302. [S14–S16]
- CRA Article 14 reporting applies from 11 September 2026, before general application on 11 December 2027. [S19]
- ISO abstracts support broad alignment, but this research did not obtain paid full standards. Do not claim verified clause-level ISO conformity. [S06–S09]
- The 2024/2690 implementing regulation and ENISA implementation guidance address specified digital sectors. They are not a single threshold regime for all NIS2 entities. [S11–S12]
- Evidence retention, communications, analysis and legal assessment must remain visible across phases.

## 2.4 Interpretation boundaries

Detailed workflows, schemas, scoring rules, test cases, UI behavior, cryptographic packaging and acceptance thresholds below are **CIRN engineering and operational design**, unless expressly attributed to a source. Alignment with a source is not a claim that the source prescribes every field or task.

Legal pack calculations assist an accountable assessor. Organizational applicability, competent authority, national amendments, exemptions and conflicting duties require validated context. No timer is a guarantee of compliance.

---

# 3. Source register and verification rules

## 3.1 Research status legend

- **TEXT:** Public primary text or substantive official extracted text reviewed for the stated topic.
- **ABSTRACT:** Official public abstract/metadata reviewed; full licensed text not reviewed.
- **PARTIAL:** Official indexed extracts and/or landing page reviewed; full-text or consolidated-status verification incomplete.
- **REFERENCE:** Identified for additional build-time validation; no claim of detailed review.

Some EUR-Lex direct pages returned access challenges. Relevant official indexed legal extracts were reviewed through alternate official results. Do not mistake an access-challenge page for a verified full text. The implementation must record article-level verification and the actual consolidated version before marking a legal pack production-verified.

The following register was checked on **2026-11-28**. That date is a research date, not a promise that every amendment in every jurisdiction was exhaustively ruled out.

| ID | Primary source and link | Status / intended use |
|---|---|---|
| S01 | [NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final), April 2025; [full publication](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-61r3.pdf) | TEXT; integrated response, analysis, evidence, recovery, improvement |
| S02 | [NIST CSF 2.0](https://csrc.nist.gov/pubs/cswp/29/the-nist-cybersecurity-framework-csf-20/final) | REFERENCE; six-function taxonomy; mappings corroborated through S01 |
| S03 | [NIST SP 800-184](https://csrc.nist.gov/pubs/sp/800/184/final), December 2016 | PARTIAL; recovery planning, testing and improvement |
| S04 | [NIST SP 800-150](https://csrc.nist.gov/pubs/sp/800/150/final), October 2016 | PARTIAL; information-sharing relationships and policy |
| S05 | [NIST IR 8374 Rev. 1](https://csrc.nist.gov/pubs/ir/8374/r1/final), June 2026 | PARTIAL; ransomware CSF profile and readiness context |
| S06 | [ISO/IEC 27035-1:2023](https://www.iso.org/standard/78973.html) | ABSTRACT; principles and process |
| S07 | [ISO/IEC 27035-2:2023](https://www.iso.org/standard/78974.html) | ABSTRACT; preparation and learning |
| S08 | [ISO/IEC 27035-3:2020](https://www.iso.org/standard/74033.html) | ABSTRACT; ICT response operations; published, review status shown by catalogue |
| S09 | [ISO/IEC 27035-4:2024](https://www.iso.org/standard/80973.html) | ABSTRACT; coordination between organizations |
| S10 | [NIS2 Directive (EU) 2022/2555](https://eur-lex.europa.eu/eli/dir/2022/2555/oj), Arts. 4, 21, 23 | PARTIAL; applicability, risk measures and reporting |
| S11 | [Implementing Regulation (EU) 2024/2690](https://eur-lex.europa.eu/eli/reg_impl/2024/2690/oj) | PARTIAL; specified digital-sector requirements and significance rules |
| S12 | [ENISA NIS2 Technical Implementation Guidance](https://www.enisa.europa.eu/publications/nis2-technical-implementation-guidance), June 2025 v1.0 | PARTIAL; practical implementation and evidence; accompanying mapping table has separate versioning |
| S13 | [DORA Regulation (EU) 2022/2554](https://eur-lex.europa.eu/eli/reg/2022/2554/oj), Arts. 1(2), 17–20 | PARTIAL; financial-entity context and incident governance |
| S14 | [Delegated Regulation (EU) 2024/1772](https://eur-lex.europa.eu/eli/reg_del/2024/1772/oj), Arts. 1–9 | PARTIAL; DORA classification and recurring incidents |
| S15 | [Delegated Regulation (EU) 2025/301](https://eur-lex.europa.eu/eli/reg_del/2025/301/oj), Art. 5 | PARTIAL; DORA reporting clocks and exceptions |
| S16 | [Implementing Regulation (EU) 2025/302](https://eur-lex.europa.eu/eli/reg_impl/2025/302/oj) | PARTIAL; DORA forms, reporting procedures and instructions |
| S17 | [Delegated Regulation (EU) 2024/1774](https://eur-lex.europa.eu/eli/reg_del/2024/1774/oj) | REFERENCE; ICT risk management; validate applicable provisions before detailed mapping |
| S18 | [GDPR Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj), Arts. 4(12), 5, 32–34 | PARTIAL; personal data breaches, documentation and notification |
| S19 | [CRA Regulation (EU) 2024/2847](https://eur-lex.europa.eu/eli/reg/2024/2847/oj), Arts. 14, 16, 69, 71 | PARTIAL; product/manufacturer reporting and application dates |
| S20 | [EDPB Guidelines 9/2022, final v2.0](https://www.edpb.europa.eu/documents/guideline/guidelines-92022-on-personal-data-breach-notification-under-gdpr_en), 4 April 2023 | PARTIAL; breach notification interpretation; use final version rather than consultation |
| S21 | [EDPB Guidelines 01/2021, examples](https://www.edpb.europa.eu/documents/guideline/guidelines-012021-on-examples-regarding-personal-data-breach-notification_en) | PARTIAL; scenario examples; no universal notification shortcut |
| S22 | [Greek National Cybersecurity Authority reporting page](https://cyber.gov.gr/kyvernoepitheseis/anafora-symvanton/) | TEXT; national reporting route and forms under Law 5160/2024 Art. 16 |
| S23 | [Greek NCA legislation index](https://cyber.gov.gr/nomothesia/elliniki-nomothesia-gia-tin-kyvernoasfaleia/) | PARTIAL; locate official gazette and amendments to Law 5160/2024, Gazette A 195/27-11-2024 |
| S24 | [Commission Guidelines on NIS2 Art. 4](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A52023XC0918%2801%29) | PARTIAL; sector-specific equivalence, including DORA |
| S25 | [CISA #StopRansomware Guide](https://www.cisa.gov/stopransomware/ransomware-guide) | PARTIAL; official indexed extracts; direct access restricted during research |
| S26 | [CISA federal response playbooks](https://www.cisa.gov/sites/default/files/publications/Cybersecurity_Incident_Vulnerability_Response_Playbooks_508C_0.pdf), November 2021 | PARTIAL; adaptable operational checklist; US federal duties do not become EU duties |
| S27 | [FIRST TLP 2.0](https://www.first.org/tlp/) | TEXT; sharing labels and restrictions |
| S28 | [MITRE ATT&CK](https://attack.mitre.org/) | REFERENCE; optional adversary-behavior tags, not a response lifecycle |
| S29 | [CIS Controls](https://www.cisecurity.org/controls) | REFERENCE; optional improvement mapping, not core legal logic |
| S30 | [OWASP ASVS](https://owasp.org/projects/ASVS), stable 5.0.0 | PARTIAL; security verification baseline |
| S31 | [MDN service worker guide](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) | TEXT; offline technical constraints |
| S32 | [MDN storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) | TEXT; persistence limits and failure handling |
| S33 | [NIST SP 800-88 Rev. 2](https://csrc.nist.gov/pubs/sp/800/88/r2/final), September 2025 | PARTIAL; current sanitization reference; supersedes Rev. 1 |
| U01 | User-supplied `ir-cisso.odf`, actual PDF, printed pp. 502–511 | Supplied material; educational provenance incomplete |
| U02 | User-supplied CIRN coding specification v1.0 | Product baseline; superseded by this document |

## 3.2 Provenance contract

Every production action has at least one provenance mapping. Allowed bases are `LAW`, `REGULATOR_INSTRUCTION`, `OFFICIAL_GUIDANCE`, `STANDARD_GUIDANCE`, `ORGANIZATION_POLICY`, `CONTRACT`, `CIRN_DESIGN` and `PRACTITIONER_GUIDANCE`. Do not force a single hierarchy to resolve legal conflicts automatically. EU primacy, national transposition, sector-specific rules and organizational contracts require a recorded legal assessment where they interact.

A mapping records source ID, version, exact article/section when actually checked, interpretation, scope, verification level, verifier and date. `TOPIC_ALIGNMENT` is allowed for general guidance. `CLAUSE_VERIFIED` requires access to the actual clause. `PENDING` must not appear as a verified legal command.

Full licensed ISO text SHALL NOT be bundled or reconstructed. Use public metadata and original CIRN wording. Detailed ISO compliance statements remain disabled until a licensed reviewer verifies the mapping.

## 3.3 Source governance

A methodology build fails for invented references, missing source IDs, unavailable action definitions, unsupported legal assertions, invalid effective dates or executable content in a data pack. An unverified optional legal profile may remain available as a visibly labeled assessment worksheet; it must not display a definitive legal classification badge.

Pin source versions with each case. Source updates never rewrite old decisions, initial awareness records or submitted report versions. Display “last verified” and offline source availability separately. Keep a human-reviewed source register in the repository.

---

# 4. Product requirements and delivery boundaries

## 4.1 What the product must answer

For each case, show what is known, uncertain and contradicted; active phases and affected service scopes; next actions and their rationale; decisions needing authority; evidence at risk; communications and legal assessments due; recovery prerequisites; and improvements that remain open after operational closure.

## 4.2 Release packages

| Package | Required scope |
|---|---|
| Core operational release | All nine phases; local vault; baseline and eight playbooks; deterministic rules; evidence metadata/custody; local regulatory worksheets/clocks; reports; import/export; offline validation |
| Greece profile | NIS2 national context, authority link, verified contacts/form metadata, applicability assessment; no assumption that every Greek organization is in scope |
| Sector profiles | DORA financial entities; CRA manufacturers; 2024/2690 named digital-provider categories; selected explicitly |
| Optional collaboration | PHP/MySQL, server authentication, case permissions, sync conflicts and shared audit anchors |
| Secondary training | Synthetic cases, exercise clock and injects; separate from live cases |
| Later integrations | SIEM/EDR/ticket/CMDB adapters, BRIG, EU Cyber Incident and other suite apps |

“All sectors” means generic operational usefulness plus explicit regulatory applicability. It does not mean every sector-specific reporting law is preimplemented. Telecom, healthcare, energy, public sector, payment-card, securities-market, contractual and cross-border rules may require organization-specific overlays. Capture these as assessed custom obligations without inventing their content.

## 4.3 Independence requirements

An unavailable backend, IdP, reporting portal, external source link or another Tools4U app must not stop local creation, triage, recommendations, action recording, decisions, evidence metadata, recovery checks, clocks, reports or export. No premium API is required. No runtime CDN, web font, external chart, geolocation, analytics, AI model, license-check server or remote rule fetch is part of the critical path.

---

# 5. Nine-phase lifecycle and concurrent workstreams

## 5.1 Exact visible phases

Preserve the user's nine phases as the primary navigation. Detection includes reporting, triage, declaration, analysis and scoping; those remain explicit activities rather than disappearing into a single checkbox.

| Phase ID | Visible name | Purpose | Minimum phase outputs |
|---|---|---|---|
| PREPARATION | Preparation | Establish readiness before and during incidents | Roles, plans, contacts, authority, inventories, response resources and exercises |
| DETECTION | Detection | Validate signals and establish a defensible working understanding | Initial report, awareness records, scope hypotheses, severity, declaration decision |
| CONTAINMENT | Containment | Limit continuing harm and spread | Scoped options, approved boundaries, measured effectiveness and continuity decision |
| ERADICATION | Eradication | Remove attacker access, persistence and immediate causes | Treatment records, clean/rebuild decisions, credential and persistence assessment |
| RECOVERY | Recovery | Restore trusted services and data in an approved sequence | Restoration plan, tests, reconciliation, monitoring and business acceptance |
| REMEDIATION | Remediation | Reduce recurrence by correcting underlying weaknesses | Root-cause-linked corrective actions with owners, dates and effectiveness tests |
| CLOSURE | Closure | Conclude active coordination under explicit criteria | Closure decision, residual risks, handover and outstanding obligations |
| POST_INCIDENT_REVIEW | Post-Incident Review | Learn and improve technical and organizational response | Review report, lessons, playbook changes and tracked improvement decisions |
| EVIDENCE_RETENTION | Retention of Evidence | Preserve, review, transfer and eventually dispose of records appropriately | Custody, access restrictions, hold status, retention schedule and disposition approval |

## 5.2 Nonlinear behavior

Every phase has `NOT_STARTED`, `ACTIVE`, `BLOCKED`, `COMPLETE` or `NOT_APPLICABLE`. Multiple phases can be active. Preparation exists as an organization workspace independent of any incident. Evidence preservation runs from first relevant observation through final disposition; the ninth navigation item is not a prompt to start preserving only after review.

Keep one primary coordination focus for orientation, plus active workstreams. Phase completion may be invalidated by new facts. Reopening must show what changed and which validations need repetition. Preserve previous completion events.

Use `ServiceResponseTrack` records to contain/recover systems or services independently. Example: email may recover while identity recovery remains blocked. A service's acceptance does not close the entire incident.

## 5.3 Incident coordination status

Use a small independent status model:

`DRAFT`, `TRIAGE`, `ACTIVE`, `MONITORING`, `OPERATIONALLY_CLOSED`, `ARCHIVED`, `DISMISSED`, `MERGED`.

Allowed transitions:

| From | To | Required basis |
|---|---|---|
| DRAFT | TRIAGE | Initial report and reporter/recorder identity |
| TRIAGE | ACTIVE | Declaration decision, lead or provisional lead, initial scope |
| TRIAGE | DISMISSED | Reason, supporting observations, reviewer and follow-up route |
| TRIAGE/ACTIVE | MERGED | Explicit target case; retained source history; deadline reconciliation |
| ACTIVE | MONITORING | Immediate response objectives met for declared scope; monitoring plan |
| MONITORING | ACTIVE | Recurrence, new compromise or failed validation |
| ACTIVE/MONITORING | OPERATIONALLY_CLOSED | Closure gate, recorded exceptions and accountable approval |
| OPERATIONALLY_CLOSED | ACTIVE | Reopen decision and preserved earlier closure record |
| OPERATIONALLY_CLOSED | ARCHIVED | Review and handover complete; retention/hold responsibilities assigned |

Archive does not delete records, end a legal hold or cancel outstanding corrective actions. Dismissal is not evidence destruction. An event can be security-relevant even if it is not declared a cyber incident.

## 5.4 Continuous workstreams

Always accessible: analysis and scope; evidence; communications; legal/regulatory assessment; business continuity; decisions and risk acceptance; responder handovers; wellbeing and staffing; third-party coordination; remediation tracking.

## 5.5 Framework alignment

CIRN's phase vocabulary is its own. High-level mapping: preparation aligns with governance/readiness themes; detection with Detect; containment/eradication with Respond; recovery with Recover; remediation/review with Improvement. S01 supports this broader integration; S06–S09 provide ISO topic alignment only. Do not display “NIST certified lifecycle” or claim identical phase models.

---

# 6. Roles, authority and working under pressure

## 6.1 Role catalogue

| Role | Responsibilities |
|---|---|
| INCIDENT_COMMANDER | Coordinates objectives, priorities, scope, escalations and closure |
| DEPUTY_COMMANDER | Continuity of command and shift handovers |
| TECHNICAL_LEAD | Coordinates technical investigation and proposed treatments |
| ANALYST | Validates facts, hypotheses, scope and observations |
| EVIDENCE_CUSTODIAN | Preservation references, custody, access, holds and disposition requests |
| SYSTEM_OWNER | System-specific treatment and technical restoration validation |
| BUSINESS_OWNER | Business impact, workarounds, priorities and service acceptance |
| IDENTITY_LEAD | Privileged accounts, tokens, federation and trust recovery |
| NETWORK_LEAD | Segmentation, connectivity and provider coordination |
| CLOUD_LEAD | Tenant/service audit and cloud control-plane investigation |
| LEGAL | Applicability, legal risks, disclosure and evidence constraints |
| PRIVACY_LEAD | Personal data assessment and DPO coordination; DPO retains independent advisory role |
| REGULATORY_OWNER | Classification worksheet, authority contact and submission receipts |
| COMMUNICATIONS | Approved stakeholder and public messaging |
| CONTINUITY_LEAD | BC/DR activation and business recovery dependencies |
| EXECUTIVE_APPROVER | Business risk acceptance and authority above delegated limits |
| SUPPLIER_LIAISON | Supplier facts, evidence, commitments and downstream impact |
| SCRIBE | Contemporaneous records and handover summaries |
| REVIEWER | Independent validation where feasible |
| OBSERVER | Read-only permitted scope |

One person may hold multiple roles. Capture substitutions and conflicts. Do not block emergency incident creation for lack of a formally assigned team. Assign a provisional lead and surface unfilled responsibilities.

## 6.2 Authority and limitations

Local role assignment is workflow attribution. It cannot enforce separation against the person controlling the browser. In a local workspace, record actor as `SELF_ASSERTED`; do not label an approval “corporately authenticated.” Server mode can enforce server-side role and case permissions for shared records.

A decision needs accountable owner, scope, time, rationale, options, expected impact, risks, supporting evidence and approval basis. High-impact actions need explicit authorization records. CIRN never executes them.

## 6.3 Emergency deviations

Do not make preservation checklists delay action needed to prevent immediate safety harm or continuing severe compromise. Provide “Record emergency deviation”: action, urgent reason, scope, authority, evidence lost or deferred, compensating records and review deadline. Deviation satisfies a workflow exception only; it does not waive law, prove safety or change the underlying task to completed.

## 6.4 Responder continuity

Maintain shift owner, next briefing time, next decision, work in progress, evidence risks, open hypotheses, changed credentials/contacts, pending supplier requests and regulatory clocks. Out-of-band coordination is a prompt with verified contact references; never assume compromised email/chat remains trusted. Maintain an offline printable contact sheet with data minimization.

---

# 7. Incident facts, classification and severity

## 7.1 Minimum incident creation

Ask only: title, live/training mode, observed time with timezone, short observation, affected service if known, reporter, working incident type (including unknown), and provisional lead. Save immediately after required validation. Unknown values are legitimate. Organization regulatory profile can be attached later without changing original times.

## 7.2 Separate timestamps

Store occurrence, first observable signal, detection, report receipt, organizational awareness of an ICT incident, awareness of NIS2 significance, awareness of personal data breach, DORA major classification, CRA vulnerability awareness, CRA severe incident awareness, declaration, report submissions, containment, restoration, operational closure and review separately.

Each time has original input, offset/zone, normalized UTC instant, precision, confidence, actor and rationale. For uncertainty allow a range. Never populate legal awareness times from declaration automatically. Offer a proposed mapping only after explicit confirmation.

## 7.3 Facts and hypotheses

For every material fact store typed value/unit, scope, observation/source, evidence refs, confidence, observed time, recorded time, author, expiry/recheck date, and status `UNKNOWN`, `ASSERTED`, `CONFIRMED`, `DISPUTED`, `REFUTED` or `SUPERSEDED`.

Use explicit three-valued logic for relevant boolean predicates: true, false, unknown. Conflicted facts evaluate as unknown until resolved. Missing, null and zero are not interchangeable. A lack of exfiltration evidence is not a confirmed negative.

Changing a fact creates a revision and reevaluates dependent recommendations. Keep the reasoning history for previous recommendations and classifications.

## 7.4 Working classification

Allow multiple labels: ransomware, identity compromise, phishing/BEC, endpoint compromise, data breach, availability attack, cloud compromise, third-party incident, insider, exploitation, destructive activity, accidental exposure and unknown. A data-breach label does not itself establish a GDPR decision. Separate event/incident declaration, operational severity and each regulatory classification.

## 7.5 Deterministic baseline severity policy

This is an editable CIRN policy, not a NIST score or legal threshold:

1. **CRITICAL:** credible immediate safety consequence; or ongoing destructive/spreading compromise affecting a critical service; or compromised identity/control plane with credible broad ongoing access; or critical service outage exceeding the organization's maximum tolerable disruption.
2. **HIGH:** confirmed unauthorized privileged access; confirmed sensitive-data exposure; critical service affected without a validated workaround; or material integrity uncertainty in critical transactions.
3. **MEDIUM:** validated compromise within a bounded noncritical scope and no higher condition established; or a credible incident with critical impact/scope facts still unknown.
4. **LOW:** investigated limited event with demonstrated low impact and no unresolved higher-impact indicator. Unknown critical facts prohibit automatically recommending LOW.

Evaluate in that order. Explicit unknowns produce a visible uncertainty banner and high-priority fact gathering; uncertainty alone does not mean CRITICAL. An analyst may escalate immediately before confirmation.

Return recommended severity, matched rule IDs, input fact versions, unknowns, next review and policy version. Allow override with reason, actor, time and scope. Preserve both values. When new CRITICAL evidence appears, surface a fresh urgent recommendation even if an earlier override remains recorded.

## 7.6 Impact worksheet

Capture affected assets/services, dependency criticality, confidentiality/integrity/availability/authenticity effects, people and safety, clients, counterparties, transactions, geography, direct/indirect costs, data sensitivity, downtime, recovery estimate, workaround quality and uncertainty. Counts need denominators and reference periods. Financial amounts need currency and conversion date/source where used.

---

# 8. Deterministic recommendation engine

## 8.1 Pure engine contract

`evaluate(caseSnapshot, methodologyPack, organizationPolicy, clockContext)` returns recommendations, questions, blockers, candidate classifications, clocks and explanation records. It performs no network access, random calls, persistence, UI effects or action execution. Time and IDs are injected. Identical versioned inputs produce identical outputs.

Rule evaluation must be usable in unit tests and optionally a Web Worker. UI components do not embed response advice or legal thresholds.

## 8.2 Predicate language

Use a small declarative AST, validated by JSON Schema. Operators: `all`, `any`, `not`, `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `exists`, `known`, `elapsedGte`, `actionState`, `phaseState`, `profileEnabled`. Fact paths come from a typed allowlist. No `eval`, dynamic JavaScript, arbitrary JSONPath execution, remote code or unrestricted regular expressions.

For three-valued logic: `all` is false if any operand is false, true if all true, otherwise unknown; `any` is true if any true, false if all false, otherwise unknown; `not(unknown)` remains unknown. Numeric comparisons with unknown values remain unknown.

## 8.3 Recommendation lifecycle

Rule matches create **proposals**, not silently performed tasks. Instantiate each task once using `(incidentId, actionDefinitionId, scopeId, occurrenceKey, packVersion)`. Reevaluate eligibility and explain why a task becomes stale, blocked or needs revalidation. Do not delete previously seen tasks when facts change.

Action states: `PROPOSED`, `READY`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `DEFERRED`, `NOT_APPLICABLE`, `WAIVED`, `CANCELLED`, `REVALIDATION_REQUIRED`.

Completed requires a structured completion result, actor, recorded time and required evidence/decision fields. Deferred requires reason, owner, review date and risk. Not applicable requires a scope-specific reason. Waived requires authorized policy exception; legal applicability is a separate determination. Dependencies define explicitly which terminal states satisfy them.

## 8.4 Priority and obligation are independent

Fields:

- `urgency`: IMMEDIATE, HIGH, NORMAL, LOW.
- `recommendationStrength`: REQUIRED_BY_POLICY, STRONGLY_RECOMMENDED, CONTEXTUAL, OPTIONAL.
- `obligationBasis`: one or more bases from section 3.
- `legalApplicability`: UNASSESSED, POSSIBLE, CONFIRMED, NOT_APPLICABLE, DISPUTED.
- `workflowGate`: NONE, REQUIRED_FOR_TRANSITION, EMERGENCY_EXCEPTION_ALLOWED.
- `executionRisk`: LOW, BUSINESS_DISRUPTION, EVIDENCE_LOSS, SAFETY, PRIVILEGE_CHANGE.

Never style a CIRN policy requirement as a legal mandate.

## 8.5 Stable recommendation ordering

Use this priority tuple, ascending:

1. Immediate safety or continuing destructive-harm response.
2. Confirmed legal deadline overdue or due soon, and evidence with imminent loss.
3. Urgent containment or loss of control-plane trust.
4. Critical unanswered assessment questions.
5. Gate blockers for the user's selected objective.
6. Other ready tasks sorted by urgency, due time, dependency depth, creation sequence, action ID.

Show top seven by default plus all tasks. Never hide an urgent item solely because it belongs to another phase. Preserve analyst pinning without changing the underlying recommendation rationale.

## 8.6 Required baseline rules

| Rule | Condition | Result |
|---|---|---|
| R-SAFE-01 | Credible immediate safety consequence | Immediate safety/continuity escalation; human-led response |
| R-LEAD-01 | No lead assigned | Assign provisional commander |
| R-EVID-01 | Any relevant evidence identified | Preservation and volatility assessment |
| R-EVID-02 | Relevant logs near expiry | Urgent preservation request; do not assume retention extension occurred |
| R-PRIV-01 | Personal data involved or involvement unknown with credible exposure | Privacy assessment task |
| R-REG-01 | Applicable profile and possible significance | Classification worksheet and explicit awareness capture |
| R-BC-01 | Critical service affected | Continuity assessment and business owner engagement |
| R-ID-01 | Identity/control-plane compromise suspected | Identity workstream and clean coordination-device prompt |
| R-SCOPE-01 | Confirmed new affected service | Add scope track and appropriate tasks |
| R-CONT-01 | Containment action recorded | Effectiveness check and revisit time |
| R-REC-01 | Recovery requested | Evaluate service recovery gate; list missing outputs |
| R-REC-02 | Post-restore compromise found | Reopen affected tracks and reconsider containment |
| R-CLOSE-01 | Closure requested | Evaluate closure gate and outstanding duties |
| R-PIR-01 | Operational closure | Review scheduling and corrective-action handover |
| R-HOLD-01 | Active hold intersects evidence scope | Block product disposal workflow |
| R-OFF-01 | API unreachable | Local mode banner; preserve writes; no login redirect |
| R-CLOCK-01 | Deadline anchor missing/disputed | Indeterminate/provisional clock and assessment task |
| R-UPDATE-01 | New methodology available | Preview only; no mid-incident silent migration |

## 8.7 Explainability output

Every displayed action includes: what, why now, affected scope, owner role, urgency, risk, preconditions, steps, evidence/output, completion checks, dependencies, applicable exception path, source mappings and methodology version. Expand “Why this action?” to show matched facts and exact rule ID; distinguish unknown from false.

---

# 9. Baseline action catalogue

## 9.1 How to implement this catalogue

The following rows are required seed content, not illustrative placeholders. Each row becomes a data-driven action definition. Expand its concise instructions into the standard action card using the schema in section 18. Keep wording operational, vendor-neutral and conditional. The row's output is the minimum completion criterion. Use source basis `CIRN_DESIGN` with topic alignment to the indicated sources; do not label the whole row as a verbatim external requirement.

Defaults: preparation tasks NORMAL; early active response tasks HIGH; other tasks NORMAL unless the engine raises them. Default owner is the row's role. Evidence references may be documents, repository objects, decisions or structured observations. Dependencies below are minimums; scenario-specific dependencies can add scope-specific checks.

## 9.2 Preparation actions

| ID | Action / owner | Required output | Basis |
|---|---|---|---|
| P01 | Approve incident plan and authority / commander | Plan version, approver, delegated limits, review date | S06/S07 |
| P02 | Assign primary/deputy roles and contacts / commander | Tested roster and escalation tree | S07 |
| P03 | Establish trusted alternate coordination / technical lead | Verified out-of-band channels and clean-device access plan | CIRN design |
| P04 | Map critical services and dependencies / business owner | Service inventory, owners, recovery order, RTO/RPO/maximum tolerable disruption where defined | S03 |
| P05 | Prepare evidence handling and repositories / custodian | Preservation, acquisition authority, location, access and custody procedure | CIRN design |
| P06 | Inventory log sources and expiry / analyst | Log owners, scope, timezone and retention windows | S12 topic |
| P07 | Establish legal/contractual reporting matrix / regulatory owner | Applicability owner, triggers, recipients, routes and source versions | S12 topic |
| P08 | Validate backups and restore exercises / system owner | Tested restoration evidence and protected access path | S03 |
| P09 | Prepare supplier/DFIR/insurer engagement / supplier liaison | Contacts, engagement conditions and contractual notice references | S09 topic |
| P10 | Rehearse incident and continuity plans / continuity lead | Exercise record, gaps, owners and dates | S07 topic |
| P11 | Prepare CIRN offline access and exports / commander | Offline-ready check, vault unlock and backup-import rehearsal | CIRN design |
| P12 | Establish severity and escalation policy / executive approver | Approved thresholds, authority and review intervals | CIRN design |

## 9.3 Detection and analysis actions

| ID | Action / owner | Required output | Basis |
|---|---|---|---|
| D01 | Record initial signal faithfully / analyst | Original observation, source, observed/recorded times | CIRN design |
| D02 | Assess immediate harm and safety / commander | Safety/continuity decision and urgent escalation if relevant | CIRN design |
| D03 | Assign provisional lead and scribe / commander | Named owners, start time and next briefing | CIRN design |
| D04 | Validate signal against available evidence / analyst | Confirmed/refuted/uncertain assessment with rationale | S08 topic |
| D05 | Record separate awareness events / regulatory owner | Each relevant awareness timestamp, confidence and basis | CIRN design |
| D06 | Build scope and dependency hypotheses / technical lead | Known/suspected/unaffected/unknown assets with evidence | CIRN design |
| D07 | Assess severity and uncertainty / commander | Recommended/accepted severity and next review | CIRN design |
| D08 | Declare, dismiss or continue triage / commander | Decision, rationale and unresolved questions | S08 topic |
| D09 | Preserve short-lived observations / custodian | Preservation requests, completion or loss/deviation record | CIRN design |
| D10 | Assess personal data and legal relevance / privacy lead | Contextual assessment tasks and owners | S18/S20 |
| D11 | Activate relevant specialist playbooks / technical lead | Selected playbooks and scope; no single-type restriction | CIRN design |
| D12 | Establish business impact and BC route / business owner | Impact estimate, workaround and continuity decision | S03 topic |
| D13 | Reconstruct a working event timeline / analyst | Attributed events, uncertainties and supporting references | CIRN design |
| D14 | Check related/recurring incidents / analyst | Related cases, root-cause hypothesis and recurrence review | CIRN design |
| D15 | Establish attacker access and persistence hypotheses / technical lead | Entry vectors, privileges, persistence and unknowns | CIRN design |

## 9.4 Containment actions

| ID | Action / owner | Required output | Basis |
|---|---|---|---|
| C01 | Compare containment options / technical lead | Scope, benefit, business impact, evidence risk, reversibility | S08 topic |
| C02 | Authorize containment / commander | Decision within authority or executive escalation | CIRN design |
| C03 | Coordinate scoped isolation / system owner | External execution record, time, scope and responsible operator | CIRN design |
| C04 | Address compromised identities and sessions / identity lead | Scoped containment plan and verification; no password-only assumption | CIRN design |
| C05 | Protect backups and management planes / technical lead | Access review and preservation of trusted restoration options | S05 topic |
| C06 | Engage providers and suppliers / supplier liaison | Requests, acknowledgments, evidence preservation and response commitments | S09 topic |
| C07 | Validate containment effectiveness / analyst | Measured indicators, residual paths and recheck time | CIRN design |
| C08 | Decide continuity/workaround activation / continuity lead | Approved BC/DR decision and impact | S03 topic |
| C09 | Refresh scope after containment / technical lead | New affected assets and updated hypotheses | CIRN design |
| C10 | Reassess containment business/evidence conflicts / commander | Tradeoff decision, compensating records and review | CIRN design |

## 9.5 Eradication actions

| ID | Action / owner | Required output | Basis |
|---|---|---|---|
| E01 | Confirm immediate cause and treatment scope / technical lead | Supported cause hypothesis and uncertainty | S08 topic |
| E02 | Approve rebuild/clean/replace plan / system owner | Chosen treatment, trust basis, rollback and evidence impact | CIRN design |
| E03 | Remove persistence and unauthorized access paths / technical lead | External treatment records and independent verification | CIRN design |
| E04 | Remediate exploited weaknesses in affected scope / system owner | Patches/configuration records and compensating controls | CIRN design |
| E05 | Restore identity trust appropriately / identity lead | Credentials, tokens, keys, federation/apps/trust assessed as relevant | CIRN design |
| E06 | Hunt across related scope / analyst | Search plan, coverage, limitations and findings | CIRN design |
| E07 | Verify eradication for recovery scope / reviewer | Cleanliness/trust assessment and unresolved risks | CIRN design |

## 9.6 Recovery actions

| ID | Action / owner | Required output | Basis |
|---|---|---|---|
| V01 | Prioritize service recovery / business owner | Dependency-aware order and approved objectives | S03 |
| V02 | Validate restoration assets before use / system owner | Integrity/trust checks for backup/image/configuration | S01 RC.RP-03 |
| V03 | Approve isolated restoration plan / technical lead | Environment, access, monitoring and rollback | CIRN design |
| V04 | Record restore/rebuild execution / system owner | External execution times, versions and restored scope | CIRN design |
| V05 | Test technical controls and functionality / reviewer | Auth, logging, protection and functional test results | CIRN design |
| V06 | Reconcile restored data and transactions / business owner | Loss/gap/duplication assessment and reconciliation evidence | CIRN design |
| V07 | Accept service for reconnection / business owner | Technical approval, business acceptance and residual risk | CIRN design |
| V08 | Monitor restored service / analyst | Monitoring window, indicators, owner and escalation triggers | S03 topic |
| V09 | Evaluate RTO/RPO outcomes / continuity lead | Targets, actuals, unknowns and documented deviations | CIRN design |
| V10 | Declare service recovery complete / commander | Scope-specific acceptance after V05–V08 | S01 RC.RP-06 topic |

## 9.7 Remediation actions

| ID | Action / owner | Required output | Basis |
|---|---|---|---|
| M01 | Identify systemic contributing causes / technical lead | Evidence-based causes and confidence; avoid forced single cause | CIRN design |
| M02 | Create corrective actions / business owner | Cause link, owner, due date, priority and test | CIRN design |
| M03 | Implement or hand over improvements / assigned owner | Change/evidence references and accountable acceptance | CIRN design |
| M04 | Validate effectiveness / reviewer | Measurable before/after or exercise result | CIRN design |
| M05 | Record deferred risk and review date / executive approver | Residual risk, compensating controls and expiry | CIRN design |
| M06 | Check recurrence against prior improvements / analyst | Linked incidents and effectiveness reassessment | CIRN design |

## 9.8 Closure actions

| ID | Action / owner | Required output | Basis |
|---|---|---|---|
| L01 | Review scope and recovery acceptance / commander | All active scopes resolved or expressly handed over | CIRN design |
| L02 | Reconcile duties and communications / regulatory owner | Submitted/pending/not-applicable statuses and owners | CIRN design |
| L03 | Approve residual risks and open work / executive approver | Time-bounded risk acceptance and improvement handover | CIRN design |
| L04 | Finalize incident summary / scribe | Versioned factual narrative with limitations | CIRN design |
| L05 | Assign evidence retention and holds / custodian | Retention plan, custodian, active holds and review date | CIRN design |
| L06 | Schedule review and operational handover / commander | Review date, participants, monitoring and duty transfer | CIRN design |
| L07 | Record closure decision / commander | Time, approver, gate results and exceptions | CIRN design |

## 9.9 Post-incident review actions

| ID | Action / owner | Required output | Basis |
|---|---|---|---|
| J01 | Facilitate a factual review / reviewer | Participants, timeline, contributing factors and uncertainties | U01/S07 topic |
| J02 | Examine detection/decision/coordination gaps / reviewer | What worked, failed or delayed and why | CIRN design |
| J03 | Review evidence and reporting performance / regulatory owner | Missing evidence, duty decisions, delays and improvements | CIRN design |
| J04 | Approve lessons and corrective backlog / commander | Accepted/rejected lessons with reasons and linked actions | CIRN design |
| J05 | Update plans/playbooks/training / methodology owner | Versioned changes and validation/rehearsal references | S07 topic |
| J06 | Track improvement effectiveness / reviewer | Verification results and reopened failed actions | CIRN design |

## 9.10 Evidence-retention actions

| ID | Action / owner | Required output | Basis |
|---|---|---|---|
| H01 | Register evidence and preservation authority / custodian | Metadata, collection/preservation owner and purpose | CIRN design |
| H02 | Record integrity and custody / custodian | Hash status if applicable, transfers and verification events | S01 RS.AN-06/07 topic |
| H03 | Assess retention/hold requirements / legal | Basis, scope, schedule, exceptions and reviewer | CIRN design |
| H04 | Periodically verify accessibility/integrity / custodian | Readability and integrity results or recorded inability | CIRN design |
| H05 | Review proposed disposal / legal | Hold check, authority, scope and approval | CIRN design |
| H06 | Record external disposition / custodian | Method, executor, date, verification and exceptions | S33 topic |

## 9.11 Cross-cutting actions

| ID | Action / owner | Required output | Basis |
|---|---|---|---|
| X01 | Brief team and record objectives / commander | Current objectives, changes, assignments and next briefing |
| X02 | Prepare approved stakeholder update / communications | Audience, factual draft, uncertainties and approval |
| X03 | Record authority/report submission / regulatory owner | Actual submission time, channel, version and receipt |
| X04 | Record material decision / decision owner | Options, rationale, authority and review condition |
| X05 | Reassess facts, severity and legal relevance / commander | Changed inputs, decisions and next review |
| X06 | Transfer shift ownership / deputy commander | Accepted handover with open clocks and blockers |
| X07 | Export encrypted case checkpoint / scribe | Package creation and last successful restore-test status |
| X08 | Request specialist assistance / commander | Scope, contact validation, engagement and constraints |

Cross-cutting actions use CIRN_DESIGN provenance unless a specific additional mapping is verified. No action titled “send” is evidence of a sent communication until the user records actual external transmission.

---

# 10. Scenario playbooks

## 10.1 Shared playbook contract

Each playbook defines entry signals, disambiguating questions, scoped actions, dependencies, decisions, cautions, recovery checks, recurrence controls and test paths. Activate several playbooks together. Scenario-specific tasks extend the baseline; they do not replace legal review, evidence preservation, continuity or communications.

For each numbered task below create an ID `SC-<CODE>-NN`. Its owner defaults to TECHNICAL_LEAD unless specified; its completion output is the stated observation, decision or verification. Its source basis defaults to CIRN_DESIGN. Add only verified topic mappings. Scenario advice is vendor-neutral; no untested platform commands are shipped in the baseline.

## 10.2 Ransomware and data extortion — code RAN

**Entry:** Encryption, ransom note, mass modification, extortion claim, inaccessible files or backup sabotage. Confirm whether encryption, exfiltration, destructive behavior or only an unverified claim is observed.

1. Record affected services, earliest signs and ongoing damage. Check critical operations and safety with business/continuity owners.
2. Establish clean coordination and administration access if identity or management-plane compromise is plausible.
3. Compare scoped isolation paths and record authorized containment. Isolation should consider continuing damage, evidence volatility and business dependencies. Do not impose universal shutdown or universal keep-running advice.
4. Preserve representative notes, identifiers, relevant logs and volatile evidence where feasible; do not open suspicious executables in CIRN.
5. Protect backup administration and assess whether backup systems, replicas and restore credentials share the compromised trust boundary.
6. Assess lateral movement, privileged access and persistence. Add identity/cloud playbooks if relevant.
7. Investigate potential exfiltration separately from encryption. “No encryption” and “restored from backup” do not resolve exposure questions.
8. Engage appropriate DFIR, legal, insurer and provider contacts using verified channels; record notice/consent conditions without promising coverage.
9. Plan clean recovery with trusted restoration material, controlled access and service-by-service acceptance.
10. Reconcile business data, maintain enhanced monitoring and test whether the original access path remains possible.
11. Address systemic causes and recovery-plan failures through assigned corrective actions.
12. If extortion decisions arise, route to authorized executives and legal specialists. CIRN provides a decision record, no payment facilitation, blanket legal conclusion or promise of decryption/deletion.

**Decisions:** Isolation versus continuity; evidence loss versus immediate harm; trusted recovery path; residual risk of reconnection.

**Recovery:** V02–V08 plus identity trust and backup-path assessment. No “malware scan clean” shortcut.

**Tests:** Single bounded host; spreading encryption with identity compromise; exfiltration-only extortion; backup control-plane compromised; false extortion claim. S05 supplies ransomware-risk context and S25 operational topic alignment; detailed tasks above are CIRN design.

## 10.3 Phishing, credential compromise and BEC — code PHI

**Entry:** Suspicious message, malicious link interaction, credential entry, fraudulent payment request or unexpected session. Distinguish message received, link clicked, payload executed, credentials entered, session stolen and payment acted upon.

1. Preserve original message metadata/headers through the approved mail process. Do not fetch remote message content or URLs from CIRN.
2. Determine user interaction and affected accounts, devices and financial processes.
3. For a credible payment fraud path, alert the business/treasury owner immediately and document trusted counterparty/bank verification; CIRN makes no bank transaction.
4. Assess affected sessions, authentication methods, delegated applications, OAuth grants, recovery settings, mailbox rules and forwarding as applicable.
5. Plan scoped session/token revocation and credential/security-method recovery from trusted administration context. Password change alone is not a sufficient universal completion criterion.
6. Scope other recipients and related activity. Message removal and tenant-wide actions require appropriate authority and impact review.
7. Investigate mailbox/data access and sent-message impersonation; activate privacy/cloud/endpoint workstreams as indicated.
8. Validate restored account control and business workflows, then monitor recurrence.
9. Record preventive improvements addressing technical and process weaknesses; avoid using user blame as root-cause analysis.

**Recovery:** Access control, persistence checks and account owner acceptance. **Tests:** Unclicked lure; token theft despite MFA; BEC without malware; legitimate message falsely reported.

## 10.4 Personal data breach — code PDB

**Entry:** Possible loss, unavailability, alteration, unauthorized disclosure or access involving personal data. Can coexist with any other incident.

1. Ask what personal data, processing role, data subjects and countries may be involved; permit unknown counts.
2. Record the observation and separate organizational awareness assessment. Engage privacy/legal roles without waiting for complete forensic certainty.
3. Identify whether confidentiality, integrity or availability is affected and what consequences could follow for people.
4. Separate confirmed scope from estimates, and record estimation method and updates.
5. Assess controller/processor relationships and any other controller notification routes.
6. Preserve a breach register entry and the notification/communication reasoning, including any decision not to notify.
7. Draft audience-specific information with facts, uncertainties, consequences, measures and contact role. Route for approval.
8. Track actual submissions and phased updates independently from draft creation.
9. Verify containment, affected-person protections and follow-up measures.

**Recovery:** Service restoration does not close notification and individual-impact work. **Tests:** Lost encrypted device with uncertain key security; deleted customer records restored from backup; accidental disclosure; processor discovers breach; no personal data after verified investigation. S18/S20/S21 inform assessment context; section 11 defines clocks.

## 10.5 DDoS and availability disruption — code DOS

**Entry:** Unavailability, overload, traffic anomaly or provider notice. Distinguish malicious traffic from capacity, dependency, configuration and provider incidents.

1. Record actual service/user impact, geography, start estimate and dependency health.
2. Confirm scope through trusted monitoring; do not assume all simultaneous failures have one cause.
3. Engage ISP/CDN/DNS/cloud/application providers as relevant; preserve provider observations and time references.
4. Compare filtering, traffic diversion, capacity, degraded service and continuity options; record cost, side effects and authority.
5. Monitor whether mitigations restore real user service and whether legitimate traffic is blocked.
6. Check for simultaneous intrusion, data access or control-plane abuse using proportional investigation.
7. Establish rollback criteria and staged withdrawal of temporary controls.
8. Validate stable service, transaction backlog and recurrence monitoring.

**Tests:** True DDoS; accidental overload; upstream DNS failure; mitigation harms customers; attack masking intrusion. Do not equate an availability incident with confirmed unauthorized access.

## 10.6 Malware and endpoint compromise — code END

**Entry:** Endpoint alert, suspicious execution, persistence or unauthorized activity.

1. Validate the alert and affected business scope; keep the original telemetry reference.
2. Choose proportionate isolation with awareness of remote evidence access, critical operations and continued damage.
3. Assess credential/session exposure and adjacent assets.
4. Preserve relevant evidence before cleaning when feasible; log emergency deviations.
5. Evaluate persistence, entry vector and coverage limitations rather than trusting a single detection verdict.
6. Approve clean/rebuild/replace choice based on trust requirements and specialist advice.
7. Treat exposed credentials and exploited weakness as applicable; validate endpoint and management protections.
8. Reconnect only after scoped acceptance and monitoring.

**Tests:** False positive; bounded malware; privileged credential theft; recurrence after superficial cleanup; unsupported endpoint requiring specialist handling.

## 10.7 Cloud, SaaS and identity compromise — code CLD

**Entry:** Unauthorized sign-in, role change, application grant, key use, resource action, data access or provider notification.

1. Record tenant/subscription/account/project and service boundaries; identify cloud versus customer responsibilities for this event.
2. Preserve audit/sign-in/activity logs and request provider preservation before expiry where appropriate.
3. Assess federation, administrative roles, applications, service principals, API credentials, keys, security methods and recovery channels as relevant.
4. Establish trusted administration access and avoid unplanned lockout of the response team.
5. Contain affected tokens, keys and principals with scope-specific verification and propagation/limitation notes.
6. Investigate persistence, new trust relationships, data access, resource changes and unexpected costs.
7. Coordinate provider evidence and service limits; record unavailable telemetry rather than treating it as negative evidence.
8. Restore tenant/account trust, validate least-privilege configuration and monitor re-entry.

**Tests:** Leaked API key; malicious OAuth grant; federation compromise; provider-side outage; impossible-travel false positive. An on-premises AD compromise can activate this playbook when it affects hybrid identity.

## 10.8 Third-party and supply-chain incident — code SUP

**Entry:** Supplier notice, compromised update, outsourced service outage or suspected shared access abuse.

1. Validate the notice using known contacts; record notice confidence and contractual relationship.
2. Map supplied services, data, access rights, integrations and downstream customers.
3. Request facts, scope, timestamps, evidence preservation, contact lead and next update, without assuming supplier completeness.
4. Assess suspending trust, updates, connectivity or shared credentials against business/safety consequences.
5. Coordinate ownership boundaries; preserve separate supplier claims and internally verified findings.
6. Assess the organization's own reporting/contractual duties; supplier notification does not automatically satisfy them.
7. Validate fixed update/service and trust restoration through an appropriate acceptance process.
8. Review concentration, exit plans, evidence access and contractual improvements.

**Tests:** Compromised signed update; supplier outage without intrusion; supplier refuses detail; multiple affected suppliers; supplier claim later disproved. S09 supports coordination topic alignment.

## 10.9 Insider and privileged-user incident — code INS

**Entry:** Suspected intentional or accidental misuse, data access or privilege abuse.

1. Restrict case access on a need-to-know basis; involve legal/HR according to approved policy.
2. Preserve relevant records under lawful authority. Do not recommend covert surveillance by default.
3. Separate allegation, observed behavior, technical facts and inferred intent.
4. Assess proportionate access restriction and continuity; avoid alerting a suspect through careless notifications.
5. Identify devices, accounts, data, third-party access and possible collusion without assuming guilt.
6. Coordinate evidence, interview and employment processes with accountable specialists.
7. Restore appropriate access/control and record business/security validation.
8. Review segregation, access lifecycle, monitoring and process weaknesses without exposing unnecessary personnel information.

**Tests:** Accidental misuse; privileged malicious activity; compromised credentials misattributed to employee; shared-account ambiguity.

## 10.10 Unknown, nonmalicious and safety-critical routes

Unknown incidents use the baseline and targeted questions. CIRN must support configuration errors, failed changes and provider outages when security-relevant or initially ambiguous. Do not force malicious attribution.

For OT, medical, industrial or other safety-critical environments, display a scoped caution and specialist escalation. Do not propose generic power-off, scanning, patching or network isolation as automatically safe. Generic CIRN does not replace a validated sector-specific safety procedure.

---

# 11. Regulatory profiles and deadline engine

## 11.1 Common applicability worksheet

Capture entity and establishment, services/sector, countries, regulated roles, size/exemptions where relevant, supervisory relationships, controller/processor roles, manufacturer/product role, contracts, assessor, assessment date and sources. Never infer DORA applicability solely from “financial services.” Each legal entity has its own assessment; group membership is not a single universal determination.

Profile status: `NOT_ASSESSED`, `POTENTIALLY_APPLICABLE`, `APPLICABLE`, `NOT_APPLICABLE`, `REVIEW_REQUIRED`. Incident trigger status is separate. Unknown information produces an assessment action and provisional planning, not a clean compliance result.

Maintain statutory obligations, regulator instructions, contractual notices and internal targets as separate records. A faster internal target never changes the statutory deadline. A contractual clock may start from a different event.

## 11.2 NIS2 baseline

For applicable significant incidents, Article 23 uses awareness-based early warning within 24 hours and notification within 72 hours; trust service providers have a 24-hour notification rule. Intermediate reporting may be requested. The final report is due within one month of notification; ongoing incidents use a progress report and subsequent final report within one month of handling. Significant-service recipient communication may also need assessment. Preserve “without undue delay” independently of the outer limit. [S10]

**Product behavior:** Capture significance and awareness explicitly; show final-report anchors from actual notification. Preserve pending authority requests, ongoing-incident status and recipient communications. Do not use a fixed 30-day month or reset awareness when the lead declares the incident. An unavailable portal creates an alternate-channel task, not a paused clock.

## 11.3 Greece profile

Law 5160/2024, Article 16, is the national reporting anchor identified by the NCA. Its reporting page provides early-warning and 72-hour/final forms and a reporting channel. Store the official page as a maintained directory entry, with form version and last checked date. [S22/S23]

CIRN shall not scrape forms during an incident or silently embed an unversioned template. Allow manually recorded submission through the organization's verified process. National authority labels may call the 72-hour form “intermediate”; retain both official local terminology and the EU milestone mapping to avoid confusing this with an on-request update.

**Release control:** Validate current consolidated national law, relevant decisions and the actual competent authority for each enabled sector. Do not claim that the general NCA route replaces all financial, privacy, telecom or other authority routes.

## 11.4 NIS2 digital-provider extension

2024/2690 applies to its named provider categories, including DNS, cloud, data-centre, managed services and specified online/trust services. It combines general and service-specific significance criteria and a recurring-incident rule. For example, relevant financial loss uses the lower of EUR 500,000 or 5% of preceding-year turnover; recurring aggregation has distinct conditions. Never apply this number to all sectors. [S11]

**Implementation:** Separate provider packs with exact article mappings and boundary fixtures. Until each category's complete criteria are verified, expose its worksheet as incomplete and prevent an automatic “not significant” conclusion. S12 supplies implementation guidance, not an expansion of legal scope.

## 11.5 DORA overlay

DORA supplies financial-sector incident governance; for covered entities, its sector-specific relationship with NIS2 must be assessed before duplicate duties are generated. GDPR and other genuinely independent duties remain assessable. National additional routing must be checked. [S13/S24]

**Classification summary:** Under 2024/1772, critical-service criteria combine with the special successful malicious unauthorized-access/data-loss route or at least two other materiality categories. Category thresholds include clients >10% or >100,000; counterparties >30%; transaction number/value >10% or relevant clients; reputation; duration >24h or critical-function downtime >2h; at least two Member States; adverse data effects; costs/losses >EUR 100,000 or likely above. Count categories, not multiple indicators within one category. Recurring incidents need separate aggregation and exemptions. [S14]

This compact summary is **not** the executable definition. The legal pack must reproduce the logical structure, qualifiers, denominators, Article 6 conditions, Article 9(5)(b) route, Article 2 reputation conditions, estimation rules and Article 8(2) exemptions in independently reviewed structured rules. If these mappings are incomplete, classification remains `ASSESSMENT_REQUIRED`. No shortcut based on severity or two arbitrary thresholds is allowed.

**Reporting summary:** 2025/301 Article 5 sets initial reporting as early as possible, within four hours of major classification and ordinarily within 24 hours of awareness; classification after the first 24 hours uses four hours from classification. Intermediate reporting is within 72 hours of initial submission, with updates including recovery; final reporting is within a month of the intermediate or latest updated intermediate report. Weekend/holiday relief is entity- and report-dependent; certain entities cannot use it for initial/intermediate reports. Delay explanations do not cancel duties. [S15]

Executable normal-path formula:

```text
if majorClassifiedAt <= ictAwarenessAt + 24h:
    initialOuterLimit = min(majorClassifiedAt + 4h, ictAwarenessAt + 24h)
else:
    initialOuterLimit = majorClassifiedAt + 4h
```

Only a verified legal pack may apply an eligible working-day adjustment. Preserve both unadjusted and adjusted deadlines, legal basis and holiday-calendar version. Unknown eligibility displays the earlier unadjusted planning limit plus a review task; never quietly grants relief. Do not treat a delayed classification as curing earlier delay.

2025/302 contains forms and reporting instructions. Maintain a versioned mapping from CIRN fields to the relevant form fields; generic incident JSON is not an official submission template. Significant cyber-threat voluntary notification is distinct from major-incident reporting. [S16]

## 11.6 GDPR overlay

GDPR Article 4(12) includes confidentiality, integrity and availability breaches. A controller assesses authority notification without undue delay and, where feasible, within 72 hours of awareness, unless risk to individuals is unlikely. A processor notifies its controller without undue delay. Article 34 uses high risk for individual communication, with contextual exceptions; it is not a universal 72-hour subject-notification clock. Record breaches and notification reasoning, including non-notification and delays. [S18]

**Product behavior:** Separate role-specific tasks, authority notification, subject communication, phased updates and documentation. Use privacy/legal assessment rather than inferring risk from affected-record count. Record the awareness basis using the final EDPB guidance as an interpretation aid. [S20] Do not assume encrypted data removes all risks or that a restored backup removes an availability breach. [S21]

## 11.7 CRA overlay

For an applicable manufacturer/product context, Article 14 has separate tracks: actively exploited vulnerabilities use awareness-based 24/72-hour notifications and a final report within 14 days of corrective/mitigating measure availability; severe product-security incidents use 24/72 hours and a final report within one month of incident notification. Article 14 applies from 11 September 2026; most provisions apply from 11 December 2027. Assess product/role and transitional scope; using a product alone does not make an organization its manufacturer. [S19]

**Product behavior:** Separate vulnerability and severe-incident clocks, collect measure-availability timestamp, support linked product identifiers and route to the current official reporting process. Link requested updates and user-facing measures. Do not generate CRA duties from an ordinary enterprise malware incident without the product/role assessment.

## 11.8 Custom obligations

Allow legal/regulatory owners to add a custom duty with source/reference, applicable organization, trigger, anchor, time basis, recipient, timezone, required fields, approver and verification state. Label it organization-configured. Support elapsed hours, elapsed days, calendar months, a specific date/time, “without undue delay” and manually assessed business-calendar rules. Do not label a custom rule as nationally verified by CIRN.

## 11.9 Clock record and display

Each clock stores obligation ID, incident/legal entity, applicability, trigger evidence, anchor fact ID/version, original anchor, computed due instant, timezone, duration type, exceptions, policy version, provisional/confirmed status, last calculated instant, actual submission and receipt.

States: `AWAITING_ANCHOR`, `PROVISIONAL`, `RUNNING`, `DUE_SOON`, `OVERDUE`, `SUBMITTED_UNCONFIRMED`, `ACKNOWLEDGED`, `NOT_APPLICABLE`, `SUPERSEDED`. A downloaded draft does not mean submitted. Acknowledgment is not acceptance of report completeness.

Display exact due local date/time and UTC, remaining/overdue time, reason, owner and next action. Internal reminders default to 50% elapsed, 75% elapsed, two hours before, one hour before and overdue; deduplicate inappropriate/negative offsets. These are product reminders, not legal deadlines. No reliable closed-browser alerts are promised in local-only mode.

## 11.10 Time arithmetic and corrections

- Inject a `Clock` interface for tests. Live mode uses actual wall time; training uses a separate clock.
- Store instants in UTC and display explicit offsets plus IANA zone. Do not parse ambiguous free-form dates silently.
- Elapsed 24/72 hours use real elapsed time across DST. Calendar-month obligations use a separately tested legal period calculator; apply the relevant EU period-computation rules after review. Record month-end and nonworking-day assumptions. If interpretation is unverified, display a conservative planning deadline and manual-review status rather than a falsely confirmed date.
- Never implement a month by adding 30 days or 720 hours. Include fixtures for January 31, leap years, DST changes and local holiday exceptions.
- Future awareness entries, reversed timestamps and impossible chronology require correction or an explicit disputed-time record.
- If awareness is a range, show earliest and latest candidate deadlines and plan against the earlier until assessed.
- Changing an anchor creates a revision with actor and reason. Preserve previous deadlines and any resulting overdue history.
- Reopening, merging and scenario changes do not reset clocks. Imported older reports do not replace newer submitted versions silently.
- Detect suspicious backward clock movement or large wall/monotonic drift while running; warn that device time needs verification. Offline time is not independently certified.

---

# 12. Evidence preservation, custody and retention

## 12.1 Evidence classes and storage boundary

Distinguish incident/investigative material, action proof, decision basis, communications/submission records and regulatory assessment material. A record may have several classes. Store metadata and stable repository references by default. Do not upload or embed malware, credentials, raw mailbox exports, memory images or full personal datasets as ordinary case attachments.

CIRN metadata references do not preserve the underlying source. Display whether preservation is requested, confirmed externally, independently verified, failed or unknown. Repository permission/retention is not established merely by entering a URL.

## 12.2 Evidence record

Required: ID, case, title/description, class, scope, source, source-system owner, original/working-copy status, collector, collection/preservation method, authority/purpose, observed/collected/recorded times, timezone, external location/reference, sensitivity, access restrictions, custody owner and preservation status.

Optional but explicit: size, MIME/type, hash algorithm/digest, hash method/time/tool, volatile-data risk, expected expiry, acquisition limitations, related actions/decisions, linked derivatives and hold/retention records.

A hash can establish a comparison between byte sequences; it does not establish lawful collection, truthful content, origin or admissibility. If no bytes were hashed, say `NOT_COMPUTED`; never invent a digest. Hash metadata and artifact hashes are different fields.

## 12.3 Preservation guidance

Prompt for short-lived logs, volatile observations and provider retention limits. Ask what might be lost by isolation, shutdown, cleanup, restore, key rotation or account removal. Prioritize human safety and stopping severe ongoing harm while recording tradeoffs. Do not perform acquisition from inside the navigator or prescribe a universal order-of-volatility list as safe for every system.

Originals belong in an approved repository with appropriate access and preservation controls. Working copies and redactions retain parent reference and transformation metadata. Record gaps and collection failures candidly.

## 12.4 Chain of custody

A custody event includes evidence ID, event type, from/to custodian, transfer/verification time, purpose, location, seal/reference where relevant, hash verification status, actor and acknowledgment. Events append; corrections refer to previous records. Export a custody register. A self-asserted local entry is not a legally authenticated signature.

S01 RS.AN-06 and RS.AN-07 support protecting investigation records, data integrity and provenance. CIRN's detailed fields and custody UI are product design, with no guarantee of court admissibility.

## 12.5 Retention and holds

No universal retention duration is hard-coded. A schedule needs record class, purpose, legal/contractual/policy basis, responsible owner, start trigger, duration/review date, geographic constraints and disposition method. Distinguish review due from authorized deletion due.

Legal holds contain scope, reason, issuer/authority, effective time, custodian notification, release authority and review events. A hold overrides normal product disposal eligibility. Expiry of an estimated retention period never releases a hold automatically.

CIRN does not autonomously delete evidence or external records. It may generate a disposal review task. Disposal records require authorization, external execution reference and verification/exception record. Browser cache clearing or deleting a pointer is not certified media sanitization. Use current S33 guidance with organization-approved procedures for actual media.

## 12.6 Record integrity limits

Local append-only event design and hash chaining reveal some accidental changes and inconsistent imports. A browser owner or attacker with code execution can rewrite an entire local history. A self-contained hash chain is not immutable, nonrepudiable, independently timestamped or proof against complete rollback. Optional independent server anchors or a trusted external timestamp/notarization service improve specific guarantees only when correctly designed and operated.

---

# 13. Recovery, remediation, closure and review

## 13.1 Service recovery gate

For every service/scope proposed for return to operation, require:

1. Documented containment/treatment position and any unresolved compromise risk.
2. Trusted restoration source or an explicitly approved alternative treatment basis.
3. Appropriate identity, administrative and dependency trust assessment.
4. Functional, security-control and data-integrity checks relevant to the service.
5. Business transaction/data reconciliation or an explicit applicability decision.
6. Logging/monitoring available and a named observation owner.
7. Rollback/isolation plan and escalation triggers.
8. Technical and business acceptance with remaining risk recorded.

New evidence can invalidate the gate. Partial recovery is allowed per service. The UI must not invent a single “87% recovered” metric by counting tasks. Show accepted services versus in-scope services, weighted only if the organization explicitly defines and labels weights. S03 informs recovery planning; the gate is CIRN policy.

## 13.2 Eradication versus remediation

Eradication addresses the active compromise and access/persistence needed for safe restoration. Remediation addresses recurrence and systemic weaknesses, such as change governance, identity architecture, logging, supplier terms, staffing and exercises. A corrective action can be identified during detection. Do not defer an immediate exploited-weakness fix merely because it could also be called remediation.

Corrective actions have cause/finding linkage, owner, accountable sponsor, priority, due date, planned control change, resources, acceptance measure, reviewer, evidence and state. `IMPLEMENTED` is distinct from `EFFECTIVENESS_VERIFIED`. Failed verification reopens the action. Risk acceptance needs expiry and review.

## 13.3 Closure gate

Operational closure requires an accountable commander decision; scoped recovery/containment acceptance; current summary and evidence references; open legal/contractual submissions assigned; retention/holds assigned; unresolved hypotheses/residual risk accepted with limits; remaining corrective actions transferred to named owners; monitoring/BAU handover accepted; and post-incident review scheduled or a justified exception.

Long-term improvements and evidence retention may continue after operational closure. Do not keep every incident active for years merely because a retention period remains open. Conversely, do not label outstanding regulatory work “complete” to permit closure.

## 13.4 Review and learning

Use a configurable organizational target, initially ten business days after operational closure, explicitly labeled internal policy. Business-day calculations require a chosen calendar; if unavailable, request a manual due date. Capture participating roles and suppliers, factual timeline, impact, detection/decision/containment/recovery performance, successes, gaps, uncertainty, evidence loss, communications, duties, staffing and decisions under pressure.

A neutral facilitator is recommended. Avoid blame and unsupported certainty. Record lessons as proposed findings, with evidence and accepted/rejected rationale. Link accepted findings to corrective actions and methodology changes. A review meeting alone does not close the improvement loop.

## 13.5 Metrics

Report clearly defined intervals: detection-to-triage, detection-to-declaration, awareness-to-required submission, declared-scope containment, service downtime, restoration acceptance, time to review and corrective-action verification. Show incomplete/unknown timestamps as unknown. Keep service-specific intervals distinct. Do not imply that a small sample average proves response quality. No cross-organization benchmarking from live data by default.

---

# 14. Communications, reporting and suite handoffs

## 14.1 Communication record and templates

Fields: audience, purpose, sensitivity/TLP, owner, factual content, uncertainties, approval, internal target, external obligation link, channel, draft version, sent time, sender, recipient reference and delivery/receipt status. Do not send messages automatically.

Ship editable templates for team briefing, executive update, business-service advisory, supplier evidence request, privacy/legal escalation, regulator preparation worksheet, recovery update, handover and review invitation. Templates use empty markers for unknown facts, not invented confident prose.

Executive update template: current status and affected services; business/customer impact; confirmed facts versus unknowns; actions underway; decisions/resources requested; relevant reporting status; recovery confidence; next update.

## 14.2 Sharing and redaction

Support FIRST TLP 2.0 labels `TLP:RED`, `TLP:AMBER`, `TLP:AMBER+STRICT`, `TLP:GREEN`, `TLP:CLEAR`, with official definitions accessible through S27. Labels express sharing restrictions; they are not encryption, access control or a legal basis for disclosure.

Offer full, operational, executive, regulatory-preparation and redacted report profiles. Preview included fields and evidence references before export. Redact copies, retain original provenance and record the redaction event. Avoid exporting personal names, internal URLs or evidence locations unnecessarily. The product cannot enforce forwarding restrictions on a recipient's downloaded file.

## 14.3 Local reports

Baseline formats: machine-readable package, human-readable Markdown, self-contained escaped HTML with print stylesheet, CSV registers and ICS reminder export. Browser print-to-PDF is sufficient for baseline PDF output; no server renderer is required. Reports record app, methodology, schema and source-pack versions, generation time and classification.

Full incident report: summary, scope, factual timeline, severity history, decisions, actions, evidence/custody inventory, containment/treatment, recovery tests, duty assessments/submissions, residual risks, closure, lessons and corrective backlog. Include limitations and unknowns.

Report generation does not imply legal review, approval, transmission or acknowledgment. Exporting a local ICS reminder cannot ensure an external calendar received it or will alert.

## 14.4 Tools4U integration contracts

Preserve suite responsibilities: ThreatPulse threat context; CyberPulse readiness; QuickRisk quantified context; EU Cyber Incident detailed regulatory workflow; BRIG executive communication; BoardSim executive exercises.

No link to these tools is required to complete a CIRN incident. Use versioned JSON handoff packages with explicit user-selected fields. Never put incident contents, tokens or PII into URL query parameters. Optional future browser handoffs require origin allowlists, explicit recipient selection, validated messages and no wildcard `postMessage` target origins.

A regulatory handoff contains case pseudonymous ID, timestamps with awareness semantics, entity context, affected services/data/people/geography, impact estimates, assessment versions and unresolved questions. Imported conclusions are attributed external assessments; they do not overwrite local history silently.

---

# 15. Screens and interaction contracts

Splash page links to `/app/#/start`; only app shell is registered for offline use. First visit shows install/download progress, then an explicit offline-ready result after all required assets and methodology files are cached and validated. Start screen offers unlock local vault, create vault, memory-only emergency case, import case, preparation and training (when enabled). No authentication redirect for local work.

Incident dashboard shows mode, online/local status, last successful encrypted export, case title/severity, primary focus and active phases, seven prioritized actions, deadlines with uncertainty, pending decisions, evidence-at-risk, service tracks and next briefing. Primary action card has rationale, owner, scope, risk and completion proof. Secondary views: phase board, facts/assessments, decisions, service recovery, evidence/custody/holds, reporting clocks, communications, corrective work, timeline, exports and settings/source register.

Keyboard navigation and screen reader labels are required. Color never conveys status alone; confirm destructive local operations. Use plain English and UTC offset in visible timestamps. An offline banner states what still works and that a standalone browser cannot notify others or guarantee reminders after closing. Do not place sensitive incident content in browser page title, URL, notifications or telemetry.

# 16. Client architecture and offline boot

Use static build output under an HTTPS origin; service worker scope must cover app assets and navigation. Never cache authenticated API responses, imported incident packages or decrypted records through the service worker. Precache build-hashed JS/CSS, HTML shell, icons, required methodology packs, schemas and offline help in a versioned cache. Dynamic regulatory/source links may be inaccessible offline; show embedded summary and last verified date.

First successful online load: verify app manifest and pack hashes; install worker; precache all mandatory assets; await activation/control; perform a synthetic offline shell/pack lookup and local storage capability check; only then show `OFFLINE_READY`. A first visit that loses connectivity before this gate displays incomplete download and retry. Subsequent startup falls back to last complete compatible cache; update in a staging cache, validate it, then switch on explicit user choice or safe restart. Keep previous complete release until new release is validated. Do not activate an incompatible schema migration mid-incident.

Storage uses IndexedDB transactions with explicit schema migrations and typed repositories. Request durable storage where supported, but warn if denied; browsers may evict data, private browsing may erase it, and clearing site data destroys local records. Show storage/quota status and offer encrypted export after creation and material changes. Memory-only mode is visibly ephemeral and still permits immediate export. Never describe offline browser storage as a guaranteed backup.

Backend health checks must time out quickly and cannot block local UI. Use a bounded retry policy with manual retry. Offline capability checks should test local functions, not merely `navigator.onLine`. Optional backend becomes available without reloading or forcing migration. Shared-case mode has additional access and sync semantics; no silent promotion of local cases.

# 17. Local security and encrypted storage

A live vault uses a high-entropy randomly generated vault key and per-record AES-GCM encryption via Web Crypto. Wrap the vault key with a key derived from a user passphrase using a reviewed, versioned KDF with explicit parameters and random salt; define a browser-compatible baseline such as PBKDF2-HMAC-SHA-256 with calibrated iteration policy, and allow migration to a reviewed stronger KDF when packaged and tested. Use random 96-bit unique AES-GCM nonces per key; include record ID, schema version and vault ID as authenticated associated data. Protect all case data, including indexes that reveal sensitive titles, by minimizing cleartext metadata. Rewrap on passphrase change without reencrypting every record.

No recovery of forgotten local passphrases is promised. Unlock in memory only; auto-lock on inactivity and explicit lock, clear decrypted views and clipboard where reasonably possible. Browser/device compromise, extension access, malicious same-origin script and shoulder surfing remain limitations; encryption at rest is not protection against an unlocked compromised browser. Set strict CSP, no inline scripts, Trusted Types where available, escaped rendering, restrictive permissions policy and no third-party runtime resources. Avoid user-authored HTML execution.

Production live use requires an organizationally approved device, browser policy, backup process and sensitivity assessment. A public demonstration defaults to synthetic data. Do not claim local vault gives enterprise multiuser authorization or tamper-proof audit.

# 18. Data contracts and schemas

All objects use UUIDv7 or random UUIDs, `schemaVersion`, `createdAt`, `updatedAt`, actor attribution, local immutable event ID and explicit `caseMode`. Primary tables in IndexedDB: `vaults`, `organizations`, `cases`, `serviceTracks`, `facts`, `assessments`, `actionInstances`, `decisions`, `evidence`, `custodyEvents`, `holds`, `communications`, `obligations`, `clockRevisions`, `reports`, `correctiveActions`, `timelineEvents`, `eventJournal`, `methodologyPacks`, `syncOutbox`.

Example action definition (complete keys for the rule contract; exact text filled from section 9):

```json
{
  "id":"C07", "version":"2.0.0", "title":"Validate containment effectiveness",
  "phase":"CONTAINMENT", "scenarios":["GENERAL"],
  "ownerRole":"ANALYST", "urgency":"HIGH",
  "recommendationStrength":"STRONGLY_RECOMMENDED",
  "obligationBasis":["CIRN_DESIGN"],
  "legalApplicability":"UNASSESSED", "workflowGate":"NONE",
  "executionRisk":"LOW", "predicate":{"eq":["facts.containmentPerformed",true]},
  "unknownBehavior":"ASK", "dependencies":["C03"],
  "questions":["What signs indicate that spread stopped?"],
  "steps":["Review scoped monitoring and access paths", "Record remaining paths and recheck time"],
  "completionChecks":["Result and coverage recorded", "Residual risk and recheck owner recorded"],
  "evidenceKinds":["OBSERVATION_REFERENCE"],
  "sourceMappings":[{"sourceId":"S01","mappingLevel":"TOPIC_ALIGNMENT","topic":"Respond"}],
  "supersedes":[]
}
```

For every object, write JSON Schema 2020-12 and runtime parser validation. Specify required/nullable fields, maximum string lengths, unit-safe numbers, enumeration and timestamps. Reject unknown executable keys in methodology packs. Sanitize imported Markdown and never render untrusted HTML. Rule IDs and action IDs are stable across minor text edits; breaking semantic changes require new IDs and migration policy.

Journal events append with sequence, previous hash, canonical serialized event hash and references to prior versions. Maintain snapshots for performance but rebuild from journal and verify hashes on import. Store the pack digest and app version with every decision. A local self-contained journal is tamper-evident only under the limitations in section 12.

# 19. Portable incident packages and imports

Provide encrypted `.cirn` container with manifest (`formatVersion`, schema, mode, case/organization IDs, pack IDs and SHA-256 digests, timestamps, redaction profile), ciphertext records, encryption metadata and package integrity check. No plaintext incident package for live cases by default. Export uses a separate passphrase or a randomly generated high-entropy key shown once; never reuse the vault passphrase implicitly. Validate unpacked size and entry count before processing, reject path traversal/zip bombs, unsupported algorithms, malformed JSON and unknown future schema versions. Run import into a staging transaction, preview case IDs and conflicts, then commit atomically.

Do not silently merge incidents from two laptops: support `IMPORT_AS_NEW_COPY`, `MERGE_BY_EVENT_IDS_WITH_REVIEW`, and `CANCEL`. Preserve provenance of imported records and conflicting timestamps/decisions. For merges involving clocks or legal assessments, require explicit review. A printed/exported report is not a restore-capable incident backup. Add an export reminder and a restore-test tool that validates a package without changing the live vault.

# 20. Optional PHP/MySQL collaboration service

Deliver as an independent module after local acceptance. PHP 8.x and supported MySQL/MariaDB versions are pinned at implementation, not guessed here. Backend may offer authenticated shared cases, organization roles, audit anchors, encrypted backup, revision sync and approved template updates. Server unavailability never disables local core. No implicit server upload of live incidents.

API contract uses versioned `/api/v1/` endpoints: `GET /health` (no case data), `GET /capabilities`, `POST /cases` (explicit promote), `GET /cases/{id}/changes` with an opaque cursor, `POST /cases/{id}/events` (idempotency key, expected revision), `POST /cases/{id}/anchors`, `GET /methodology/manifest`. Authenticate and authorize every request server-side. Use parameterized SQL, per-organization and per-case authorization, TLS, CSRF protection for cookie sessions, secure cookies, rate limiting, safe errors, backups and migration rollback. Never trust the client role or case ID alone.

Sync uses outbox events with IDs, version vectors/revisions and bounded retries. Detect conflicting edits and require user resolution on the client; do not let last-write-wins change awareness times, legal outcomes, evidence custody, approvals or submitted report statuses. The server cannot honestly attest to a locally created event's historical time before it was received. Label local recorded time and server received time separately. If end-to-end encryption is selected later, state clearly which server-side search/validation features become unavailable.

# 21. Methodology governance and updates

Keep app binaries, operational content, legal packs and organization policy independently versioned. Packs have manifest, semver, schema version, content hash, effective date, applicable jurisdictions/entities, sources, last verified date, signer/update publisher and fixture list. Bundle baseline packs with app for offline use. Sign update manifests using a pinned public key and verify signature and digest before activation; HTTPS alone does not protect against an untrusted pack publisher. If signing infrastructure is unavailable, distribute packs only via a fully reviewed app release and mark external pack updates disabled.

Old cases retain original pack version. Permit human-reviewed opt-in upgrade with a diff of changed recommendations, legal clocks and source mappings. Store both old/new results and the approval event. A superseded legal profile shows a warning, not a silent retroactive deadline rewrite. Organization overrides cannot edit original source text or falsely turn CIRN policy into law.

# 22. Training mode

Secondary feature with unmistakable `TRAINING — SYNTHETIC DATA` banner and separate vault namespace. Synthetic scenario injects and a controllable exercise clock; pause and speed affect only training. Training reports are watermarked. No training record can be merged into a live case or treated as an actual regulator submission. Training works offline and requires no server. Include ransomware and supplier-outage exercise fixtures after the live workflow passes acceptance.

# 23. Security and privacy assurance

Threat model: lost/shared device, compromised browser, site XSS, malicious incident text, poisoned methodology pack, hostile import, local data eviction, stolen export, optional server cross-tenant access, account takeover, sync conflict and incorrect clock. Record adversary, entry point, asset, mitigation, residual risk and verification test. Follow relevant OWASP ASVS 5.0 controls as a checklist after selecting a justified assurance level; no unverified “ASVS compliant” badge.

No analytics by default. No incident data or hashed personal identifiers in server access logs. Data minimization and purpose limitation apply to case fields and exported files. Respect retention, access and deletion/hold decisions. Limit file inputs to packages and explicitly safe structured formats. Require strict CSP, security headers, dependency lockfiles and scans, review of imported data handling, accessible errors without secret values, cross-origin restrictions, server audit and tested restores. Publish a privacy notice and organizational deployment guide before real deployment.

# 24. Test fixtures and acceptance criteria

## 24.1 Required fixtures

- New local live case with zero backend; create, classify, complete task, add evidence reference, print report, encrypt export, close browser, return offline, unlock and restore all records.
- Incomplete first download; offline-ready gate stays false. Later full download succeeds. Failed updated cache retains previous working build.
- API fails mid-edit; saved local record remains available and later sync only occurs after opt-in.
- IndexedDB quota rejection and private browsing; actionable warning, memory-only fallback and export still work.
- Two concurrent tabs edit same case; stale revision detected and no lost decision.
- Ransomware plus data exposure plus compromised backup admin; urgent evidence/identity/privacy tasks all surface.
- Phishing with no click; do not assume compromise. Compromised token despite password reset remains unresolved.
- Recovery of one service while a second is compromised; no global recovered flag.
- Unknown awareness produces provisional clock; revised earlier awareness recalculates and retains old clock history.
- NIS2 24/72 from significance awareness, actual notification plus one-calendar-month final; ongoing incident/progress case.
- DORA classification just before/after 24h awareness; four-hour and 24-hour caps; final month anchored to latest updated intermediate, entity-specific weekend exceptions.
- GDPR controller no-risk conclusion with documented basis; processor-to-controller route; high-risk subjects; availability breach.
- CRA manufacturer vulnerability track versus severe product incident track; correct final anchors; ordinary product user has no manufacturer clock.
- DST switch, leap-year month-end, disputed date range, device clock moved backward and missed deadline while browser closed.
- Evidence custody update and active legal hold; no automatic disposal; export hash mismatch import rejected.
- Methodology update leaves old case explanation unchanged until reviewed upgrade.
- Shared server receives duplicate event ID and conflicting legal-time edits; idempotent response and explicit conflict.

## 24.2 Test levels

Unit: three-valued predicates, stable sorting, severity, eligibility, clocks and calendar arithmetic. Schema/property tests: no rule executes code or dereferences unauthorized paths; imports bounded. Component tests: accessible keyboard incident creation and urgent action. End-to-end: production static build under service-worker-enabled HTTPS localhost, controlled offline after complete download, storage persistence, export/import and update rollback. Security: malicious case text, XSS, import paths/size, backend access control/CSRF/injection, tenant separation and sync conflict. Review official legal fixtures against source versions and retain reviewer sign-off.

## 24.3 Release gates

1. Every action in section 9 and each scenario task in section 10 has a stable data definition, completion output and a valid provenance label.
2. Nine phase views, continuous evidence and legal workstreams, service-scoped recovery and operational closure operate locally.
3. Real-case local vault encrypts data, locks, exports and restores; storage failure is visible and recoverable by export.
4. App shell and required packs are usable offline after a verified complete first load; absent server does not break navigation, reports or clocks.
5. Each legal pack has documented applicability, verified articles, tests for boundary cases and a clear incomplete/unknown path; no fabricated legal conclusion.
6. Every external report status requires actual recorded submission or receipt; drafts cannot satisfy it.
7. User-controlled completion and emergency deviation preserve original facts, journal and rationale.
8. Security and accessibility review passes; known high-severity defects block release.
9. Documentation explains browser storage limitations, organizational deployment, updates, backups and legal assessment ownership.

# 25. Build sequence, repository layout and completion contract

Implement in order:

1. Source register, legal applicability matrix and fixture review; record verified versus pending clauses.
2. Domain model, JSON Schemas, sample case snapshots and invariants.
3. Pure three-valued engine, action catalogue, phase logic and severity policy with unit fixtures.
4. Clock engine and versioned legal profile worksheets; legal reviewer gate before definitive labels.
5. Local encrypted vault, journal, imports/exports and storage failure recovery.
6. Static shell, service worker, offline-ready gate and upgrade rollback.
7. Incident screens, eight scenario playbooks, evidence/custody/retention, service recovery, reports and accessibility.
8. Full offline/security/end-to-end release gates.
9. Optional PHP/MySQL shared service and sync only after all local gates pass.
10. Training mode and future suite adapters.

Suggested repository layout:

```text
/docs/spec/                         this specification, decision log
/docs/sources/                      verified source register, legal review records
/docs/threat-model/                 application security model
/src/domain/                        types, invariants, state transitions
/src/rules/                         pure predicates, recommendations, severity
/src/clocks/                        legal-time and policy-time calculators
/src/packs/                         bundled actions, scenarios, source mappings
/src/storage/                       vault, journal, migrations and export/import
/src/offline/                       service worker and verified manifest
/src/ui/                            screens and components
/src/reports/                       local renderers and redaction
/server-optional/                   PHP API, SQL migrations and server tests
/tests/fixtures/                    legal boundaries and scenario snapshots
/tests/e2e/                         offline, recovery and accessibility journeys
```

Before UI implementation, provide `SOURCE_REGISTER.md`, `APPLICABILITY_MATRIX.md`, machine-readable action/rule packs, `RULE_DECISIONS.md`, `SCHEMA.md` and `THREAT_MODEL.md`. An XLSX traceability matrix is optional; a version-controlled CSV/Markdown matrix is required. Submit each milestone with working code, meaningful tests and unresolved source mappings. If authoritative source text conflicts with this specification, document the conflict and resolve with a reviewer before encoding the affected legal rule; continue unrelated work.

# 26. Traceability, assumptions and remaining deployment decisions

| Requirement | Implementation | Evidence of completion |
|---|---|---|
| Client-first | Service worker, pure domain engine, IndexedDB | Offline e2e fixture after first full download |
| Server optional | API independent, manual promotion | Block API and complete live local case |
| Nine phases | Phase board and continuous tracks | Phase transitions, reopened phase test |
| State-aware next action | Rule AST and explanations | Deterministic snapshot tests |
| Real incidents | Vault and case records | Encrypted export and restore test |
| EU/Greece all sectors | General pack and conditional profiles | Applicability and scope fixtures |
| Regulatory integrity | Versioned pack and clock revisions | Reviewed legal boundary tests |
| Evidence retention | Metadata, custody, holds, review/disposal tasks | Hold and chain test |
| Trusted recovery | Service gate and owner acceptance | Mixed-service recovery test |
| Learning | Review, corrective owner and effectiveness status | Failed effectiveness reopens task |
| Human authority | Decisions and approval attribution | No automatic technical action test |

**Organization choices to configure before live deployment:** authoritative legal entity/sector assessments; applicable regulator and validated reporting channel; organization severity policy; executive authority limits; evidence repository and retention schedules; official contact directory; endpoint/browser management; export backup location and restore owner; holiday calendar and legal period interpretation; whether optional shared mode is approved. None of these gaps prevents building and reviewing the application with synthetic cases. An unconfigured organization sees explicit “assessment required” labels rather than a fabricated green compliance state.

**Research limitations:** Public ISO catalogue abstracts were available, but licensed full clauses were not; legal source views included official indexed extracts where direct EUR-Lex pages blocked access. Full current consolidated legal texts, national sector rules, authority forms and legal-time conventions require article-level verification before production legal claims. The general operational workflow can be built and tested independently.

**Final coding-agent instruction:** Implement this document as the acceptance contract. If a step cannot be implemented safely, report the exact requirement ID or section, the reason, and a proposed tested replacement. Do not silently ship a visually complete app with missing offline behavior, unreviewed legal thresholds, fake evidence assurance or placeholder playbooks.
