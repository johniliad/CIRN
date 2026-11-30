# CIRN methodology

This document describes the methodology behind the Cyber Incident Response Navigator (CIRN): the standards and professional frameworks that informed it, the way the deterministic engine works, the regulatory assessment model, and the boundaries that prevent those materials from being overstated.

It is a design and governance document. It is not legal advice, organizational compliance certification, professional incident-response advice for a specific incident, or a reproduction of licensed standards.

## 1. Methodological purpose

CIRN exists to improve orientation during incident response. Its method is not “generate a plan and follow it blindly.” It is:

1. preserve the initiating signal;
2. separate facts, uncertainty, assumptions and decisions;
3. evaluate versioned deterministic rules;
4. expose the most consequential operational action;
5. keep parallel work and expiring constraints visible;
6. record execution, completion evidence, uncertainty and corrections;
7. reconstruct a traceable operational record for handoff, review and session-end copy/print retention.

The method is intended for conditions where information is incomplete, time is limited and several response workstreams are active concurrently.

## 2. Design axioms

### 2.1 Unknown is not no

A missing answer is not evidence that a condition is absent. Unknown, disputed, asserted, confirmed, refuted and superseded states have different meanings and must remain visible.

### 2.2 Operational before administrative

During an incident, documentation must serve action rather than compete with it. CIRN embeds documentation into start/progress/completion states and uses the operational record to produce timeline and report views.

### 2.3 One current action, many parallel workstreams

The responder benefits from one strongly emphasized current action, but real incidents are not linear. Evidence, communication, legal assessment, service recovery, supplier coordination, wellbeing and handover are continuous workstreams.

### 2.4 Explicit uncertainty is safer than false certainty

Completion under explicit uncertainty can be legitimate. Concealing uncertainty inside free text or pretending it does not exist is not acceptable.

### 2.5 Deterministic traceability before opaque automation

Recommendations must be explainable through action definitions, rule identifiers, predicates, dependencies, priorities, source mappings and pack versions. CIRN does not use hidden generative-model inference to select the plan.

### 2.6 Corrections are part of the record

Incident knowledge changes. Corrections are append-oriented revisions with provenance and rationale. A changed plan must remain reconstructable.

### 2.7 Alignment is not compliance

Topic alignment with NIST, ISO, DAIR, CISA or other material does not certify the software or make an organization compliant. Organizational context, authority, implementation, staffing, suppliers, controls, records and legal review determine compliance.

## 3. Problems the methodology addresses

| Operational problem | Methodological response |
|---|---|
| Responders lose orientation under stress | One prioritized action, visible response area, blockers and parallel work |
| Missing facts are silently treated as negatives | Three-valued/explicit fact states and embedded critical questions |
| Volatile evidence expires | Evidence-loss priority, volatile-data indicators, preservation expectations |
| Reporting clocks start before applicability is clear | Separate applicability, trigger, anchor, provisional clock, submission and acknowledgment states |
| Containment and recovery damage evidence or operations | Decision authority, execution risk, completion proof, validation and rollback awareness |
| Parallel work is hidden behind a task queue | Parallel-work panel and continuous workstream model |
| Handovers rely on memory | Timeline, explicit uncertainty, decisions, completion results and session report |
| First entries are later wrong | Append-oriented corrections, supersession and revalidation |
| Framework references are overstated | Topic-level mappings, verification depth and explicit non-certification language |

## 4. Standards and framework influences

### 4.1 NIST Cybersecurity Framework 2.0

The NIST CSF 2.0 Functions — Govern, Identify, Protect, Detect, Respond and Recover — provide a risk-management taxonomy for topic-level action traceability.

CIRN uses CSF relationships to explain why actions matter. For example:

- declaration, prioritization and execution-state tracking relate to incident management;
- indicator, impact and attack-vector analysis relate to incident analysis;
- communication and legal assessment relate to response communication;
- containment and eradication relate to mitigation;
- restoration and service acceptance relate to recovery execution;
- debrief and corrective transfer relate to improvement.

CIRN does not implement the CSF for an organization and does not measure organizational CSF maturity.

### 4.2 NIST SP 800-61 Revision 3

NIST SP 800-61r3 frames incident response within cybersecurity risk management. CIRN draws on its concepts for:

- integrated response and analysis;
- evidence and documentation;
- communication and coordination;
- mitigation and recovery;
- continuous improvement;
- separating organizational governance from operational execution.

The action-level mapping is topic alignment. There is no basis for calling CIRN NIST-certified, NIST-compliant or NIST-endorsed.

### 4.3 SANS Dynamic Approach to Incident Response (DAIR)

CIRN’s active response navigation uses DAIR-informed activity language:

1. Detect
2. Verify & Triage
3. Scope
4. Contain
5. Eradicate
6. Recover
7. Debrief

Important adaptations:

- preparation is continuous organizational readiness outside the active incident journey;
- verify and triage are concurrent rather than strictly sequential;
- Scope, Contain, Eradicate and Recover form an iterative response-actions loop;
- evidence, communication, legal assessment and other continuous work can run in parallel;
- CIRN uses these as stress-oriented navigation labels, not as a claim that NIST defines the same lifecycle or that SANS endorses CIRN.

Attribution: *Dynamic Incident Response: A Framework for Security Teams* by Joshua Wright, © 2026 The Escal Institute of Advanced Technologies, Inc. d/b/a SANS Institute, licensed CC BY 4.0. CIRN adapts concepts at topic level and does not reproduce the work.

### 4.4 ISO/IEC 27035 series

The ISO/IEC 27035 series informs CIRN at abstract/topic level:

- ISO/IEC 27035-1: incident-management principles and process;
- ISO/IEC 27035-2: preparation, planning and learning;
- ISO/IEC 27035-3: ICT incident-response operations;
- ISO/IEC 27035-4: coordination among organizations.

Because full ISO text is licensed, CIRN uses catalogue-level or abstract-level alignment only. It does not reproduce clauses or claim conformity.

### 4.5 Recovery, sharing and sanitization guidance

- **NIST SP 800-184** informs recovery planning, restoration validation, rollback awareness, service acceptance and post-restoration improvement.
- **NIST SP 800-150** informs information-sharing relationships, sensitivity and coordination.
- **FIRST TLP 2.0** informs sharing labels such as TLP:RED, TLP:AMBER, TLP:GREEN and TLP:CLEAR. A label is not proof of recipient compliance or a legal classification.
- **NIST SP 800-88r2** informs sanitization and disposition caution, particularly where legal holds or uncertain evidence status exist.

### 4.6 Operational public guidance

CISA ransomware guidance and incident/vulnerability response playbooks inform scenario-level operational topics. United States federal duties are not universal duties and are not represented as EU or private-sector legal obligations.

MITRE ATT&CK may provide optional adversary-behavior context. CIS Controls may support improvement mapping. OWASP ASVS may support application-security verification thinking. None is treated as the incident lifecycle.

### 4.7 CISSP-informed professional practice

CISSP-oriented professional practice informs emphasis on governance, accountability, evidence, business continuity, communication, recovery, ethics and lessons learned. This is design influence only. CIRN is not endorsed or certified by ISC2 and use of the product does not confer professional judgment or certification.

## 5. Navigation taxonomy versus internal workstreams

The seven response areas are the user-facing operational navigation model. They are not identical to the internal action-catalogue phase taxonomy.

The internal catalogue uses nine workstream tags:

- preparation;
- detection;
- containment;
- eradication;
- recovery;
- remediation;
- closure;
- post-incident review;
- evidence retention.

These tags exist so actions can be versioned, validated and traced. CIRN maps them into the seven DAIR-oriented response areas or into continuous parallel work. They are not a nine-step waterfall.

Example distinctions:

- evidence retention is continuous and can occur in every response area;
- preparation is organizational readiness rather than active incident navigation;
- remediation, closure and post-incident review often contribute to Debrief but may begin earlier;
- recovery validation can return work to Scope, Contain or Eradicate.

## 6. Fact and evidence epistemology

### 6.1 Fact states

| State | Meaning | Evaluation consequence |
|---|---|---|
| `UNKNOWN` | Not established | Must not be treated as a confirmed negative |
| `ASSERTED` | Reported or claimed, not independently confirmed | May justify cautious action but remains visibly unconfirmed |
| `CONFIRMED` | Established to the recorded confidence/provenance standard | Can satisfy logic according to value, confidence and scope |
| `DISPUTED` | Conflicting information exists | Treated cautiously; conflict must be resolved or explicitly accepted |
| `REFUTED` | Ruled out while preserving the refuted value | Negative determination with provenance, not silent deletion |
| `SUPERSEDED` | Replaced by a corrected fact | Current logic uses the successor; history remains reconstructable |

### 6.2 Confidence and provenance

Facts carry confidence, actor, attribution, source system, methodology version, observation text and revision. A confirmed fact entered by an untrusted or mistaken source is not inherently objective truth; provenance remains part of interpretation.

### 6.3 Timestamp facts

Operationally important times are facts, not bare strings. Timestamp facts preserve:

- original input;
- original zone or offset;
- normalized UTC instant where known;
- precision;
- confidence;
- uncertainty range;
- actor and rationale.

This is essential for legal clocks and chronology. Awareness, detection, declaration, submission and closure are different semantic times and must not be merged merely because they appear related.

### 6.4 Evidence references versus preservation

An evidence object in CIRN is a structured reference and custody/retention context. It does not mean the underlying evidence has been acquired, preserved, verified, lawfully collected or rendered admissible. Preservation must happen in the organization’s approved evidence environment.

## 7. Deterministic recommendation method

### 7.1 Data-defined methodology

Actions are data-defined objects with stable identifiers, versions, owner roles, urgency, recommendation strength, obligation basis, workflow gate, execution risk, predicates, dependencies, questions, steps, completion checks, evidence kinds and source mappings.

The current bundled catalogue contains 157 actions across baseline and scenario material. The precise current count is machine-verified by `npm run verify:packs` and may evolve with methodology versions.

### 7.2 Closed predicate language

Predicates form a closed data contract rather than executable scripts. Supported operations include Boolean composition, comparison, membership, existence, known-state, elapsed-time, action-state, phase-state and profile-enabled tests.

This design reduces the risk that methodology content becomes arbitrary code. Unknown operators, unexpected keys, invalid values, unsafe recursion and non-finite numbers are rejected.

### 7.3 Baseline rules

The baseline rules elevate cross-cutting operational concerns independent of ordinary action order, including:

- immediate safety and harm;
- volatile evidence and log expiry;
- leadership assignment;
- regulatory assessment;
- containment authority and coordination;
- identity/control-plane compromise;
- critical-service impact;
- scope validation;
- privacy impact;
- recovery validation and post-restoration compromise;
- closure gates;
- post-incident review;
- legal/evidence holds;
- session-loss risk;
- missing or disputed clock anchors;
- methodology update risk.

The authoritative detailed matrix is [RULE_DECISIONS.md](RULE_DECISIONS.md).

### 7.4 Independent priority dimensions

CIRN does not compress all concerns into one unexplained score. It preserves distinctions among:

- execution risk;
- urgency;
- recommendation strength;
- obligation basis;
- workflow gate;
- dependency state;
- evidence loss;
- safety;
- control-plane trust;
- business disruption;
- legal or evidence urgency.

This separation matters because an action can be low technical risk but legally urgent, or technically urgent but unsafe without authorization.

### 7.5 Dependencies and terminal states

A dependency may be satisfied by completion or by another explicitly declared terminal state. Cancellation, waiver or not-applicable must not silently satisfy a dependency. This prevents administrative closure from masquerading as operational completion.

### 7.6 Revalidation

When material facts, scope, service state or recovery assumptions change, previously completed work can become stale. CIRN exposes revalidation rather than treating the original completion as permanently valid.

### 7.7 Explainability

Where available, the action detail view exposes:

- rule identifier;
- methodology pack identifier/version;
- preconditions;
- completion proof;
- evidence expectations;
- source mappings;
- methodology provenance.

This supports review and challenge. It does not prove the recommendation is correct for the specific environment.

## 8. Legal and regulatory methodology

### 8.1 Assessment objects, not automated conclusions

Legal profiles are assessment objects. CIRN separates:

1. organization applicability;
2. incident-trigger applicability;
3. source/article verification status;
4. awareness or anchor timestamp;
5. clock calculation;
6. reporting-route verification;
7. draft creation;
8. submission;
9. acknowledgment;
10. follow-up obligations.

A profile without sufficient article-level verification must remain an assessment input, not authoritative legal output.

### 8.2 GDPR

GDPR support focuses on controller/processor role, personal-data breach assessment, organizational awareness, risk context, documentation and notification planning. EDPB guidance informs interpretation and examples.

CIRN does not decide whether notification is required, which supervisory authority is competent, whether an exception applies or whether content is sufficient.

### 8.3 NIS2 and digital-provider rules

NIS2 support includes entity/service applicability, essential/important status context, significance inputs, incident reporting milestones and digital-provider category-specific considerations under implementing material and ENISA guidance.

National transposition, sector exceptions, significance, authority selection and reporting route require human/legal assessment.

### 8.4 Greek national framework

The Greek profile references the national cybersecurity framework and the National Cybersecurity Authority reporting route as a maintained directory input. CIRN does not embed an unversioned form as though it were authoritative or automatically applicable.

### 8.5 DORA

DORA support covers financial-entity applicability, major-incident classification inputs, awareness/report timestamps, adjusted-clock concepts and distinct report versions. CIRN does not infer applicability or major status from generic severity or the words “financial services.” The pack carries a maintained 2025/302 forms/procedures directory entry, but field-level official mapping remains subject to qualified legal review.

### 8.6 Cyber Resilience Act

CRA support separates manufacturer/product applicability, actively exploited vulnerability awareness and severe incident awareness. Ordinary enterprise malware does not create CRA duties by itself. The pack carries an explicitly unverified reporting-process directory placeholder so the missing current route is visible rather than silently invented.

### 8.7 Contractual and internal obligations

Contractual, sectoral and internal clocks are separate records. A shorter internal target never rewrites a statutory outer limit. CIRN cannot know private contracts unless the organization assesses and records them.

## 9. Source governance and verification depth

The source register records source ID, URL, issuer, date, intended sections, verification depth and last-checked date. Repository working definitions:

| Depth | Meaning |
|---|---|
| `TEXT` | Relevant source text was directly reviewed. |
| `PARTIAL` | Selected relevant sections/articles were reviewed; not the entire source or every amendment. |
| `ABSTRACT` | Catalogue/abstract-level information only; no claim of full licensed-text review. |
| `REFERENCE` | Used as a taxonomy, identifier or contextual reference rather than normative implementation text. |
| `SUPPLIED` | User-supplied or extracted material whose issuer, integrity or completeness may not be independently established. |

These depths constrain how strongly a mapping may be represented. Abstract-only or reference-only material must not be presented as detailed conformance.

## 10. Traceability and pack integrity

The bundled methodology pack is versioned and digest-verified. Actions and legal content are schema-validated. Machine verification checks include:

- expected action/scenario/legal-pack coverage;
- source mapping presence;
- completion outputs;
- dependency acyclicity;
- digest consistency;
- executable-key scanning.

The bundled methodology manifest is additionally Ed25519-signed by a trusted publisher key. `npm run verify:packs` verifies the digest, trusted-key metadata, key validity window and cryptographic signature. Key rotation is represented by active/retired/revoked key states and validity windows. The private signing key must remain outside the repository.

External methodology-pack update distribution is deprecated for the approved product scope. Methodology changes are distributed only through reviewed application releases. Trusted-key additions, retirements and validity-window changes are high-risk release-governance changes that require explicit reviewer scrutiny. Neither a digest nor a publisher signature proves truth, legal adequacy or correct interpretation; they prove integrity and publisher control of the bundled artifact.

## 11. Session-only operational-record method

CIRN intentionally separates the operational working record from durable organizational retention.

During the session, the journal and snapshot support:

- append-oriented events;
- fact correction history;
- hash-chain tamper evidence;
- timeline reconstruction;
- report generation;
- explicit uncertainty propagation.

At session end, the sanctioned retention path is manual copy/print into an approved external records procedure. CIRN does not implement export, backup, restore, synchronization or suite handoff because those would violate the current product constraint.

This is a deliberate data-minimization/availability tradeoff, not a solved durability requirement.

## 12. Validation method

Methodology correctness is constrained through multiple layers:

1. exact TypeScript domain types;
2. Zod runtime schemas;
3. generated JSON Schema contracts;
4. deterministic rule fixtures;
5. pack validation;
6. legal clock boundary fixtures;
7. storage/session-boundary tests;
8. Playwright operational workflow tests;
9. generated static release inspection;
10. human legal and organizational review.

Automated validation cannot prove that guidance is operationally correct in every environment. It proves internal consistency, contract conformance and regression behavior.

## 13. Explicit non-claims

CIRN does not claim to be:

- NIST certified, compliant or endorsed;
- SANS approved or endorsed;
- ISO/IEC 27035 conformant or certified;
- ISC2 certified or endorsed;
- a SIEM, SOAR, EDR, forensic platform or authoritative evidence system;
- a legal-advice or regulatory-notification decision engine;
- a durable incident-records system;
- a guarantee of correct prioritization, complete response or successful recovery.

## 14. Methodology maintenance rules

When updating methodology content:

1. identify the source and verification depth honestly;
2. do not invent article mappings for licensed or unreviewed text;
3. prefer topic-level alignment when full review is absent;
4. update source-register dates and intended sections;
5. add or update fixtures for rule behavior;
6. preserve stable action/rule identifiers unless semantics materially change;
7. record supersession rather than rewriting history;
8. run pack, schema, unit, browser and release verification;
9. obtain qualified legal review before representing legal mappings as authoritative;
10. update the in-app Methodology page and this document together.

## 15. Related documents

- [NIST/CISSP alignment](NIST_CISSP_ALIGNMENT.md)
- [Applicability matrix](APPLICABILITY_MATRIX.md)
- [Rule decisions](RULE_DECISIONS.md)
- [Source register](SOURCE_REGISTER.md)
- [Schema contracts](SCHEMA.md)
- [Threat model](THREAT_MODEL.md)
- [Release gates](RELEASE_GATES.md)
