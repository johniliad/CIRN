# Cyber Incident Response Navigator — NIST SP 800-61 Revision 3 Alignment & CISSP-Informed Design

## 1. Purpose and scope

The Cyber Incident Response Navigator (CIRN) is a deterministic incident-response navigation and decision-support tool. It helps responders understand where they are, record what has happened, identify outstanding work, recognize blockers, and select a defensible next action during a cybersecurity incident.

CIRN is designed to support incident-response practices aligned with concepts in **NIST SP 800-61 Revision 3, Incident Response Recommendations and Considerations for Cybersecurity Risk Management**. SP 800-61r3 frames incident response as part of cybersecurity risk management using the six NIST Cybersecurity Framework (CSF) 2.0 Functions: Govern, Identify, Protect, Detect, Respond, and Recover.

CIRN is not a monitoring platform, forensic platform, authoritative incident-records system, or replacement for an organization's incident-response plan. It supports a responder during a session; it does not perform the organization's incident-response program on its behalf.

## 2. Alignment is not organizational compliance

There is no basis for describing CIRN as “NIST compliant,” “NIST certified,” or “NIST endorsed.” NIST SP 800-61r3 is guidance for organizational cybersecurity risk management, not a software-certification standard. Compliance or conformance depends on the organization's governance, authority, staffing, suppliers, telemetry, evidence handling, records retention, training, legal processes, and operational decisions.

CIRN can support activities that are consistent with SP 800-61r3 concepts, but the organization remains responsible for determining whether its overall incident-response capability is adequate and compliant with its obligations. The product's Navigator stages use activity language informed by the SANS Dynamic Approach to Incident Response (DAIR): Detect, Verify & Triage, Scope, Contain, Eradicate, Recover, and Debrief. Preparation is represented as continuous organizational readiness outside the active incident journey. Scope, Contain, Eradicate, and Recover form an iterative response-actions loop rather than a fixed linear sequence. These are stress-oriented navigation labels. They are not represented as the NIST lifecycle, as a replacement for the CSF Functions, or as a SANS-endorsed implementation.

## 3. Summary alignment mapping

| CSF 2.0 / SP 800-61r3 area | How CIRN supports the activity | Important boundary |
|---|---|---|
| **Govern (GV)** | Records accountable decisions, rationale, decision-makers, severity, status, constraints, and corrective ownership. | CIRN does not establish organizational authority, policy, roles, risk tolerance, supplier arrangements, or governance. |
| **Identify (ID)** | Captures incident context, affected scope, unknowns, lessons learned, corrective actions, and improvement follow-up. | CIRN does not maintain an authoritative asset inventory or enterprise risk register. |
| **Protect (PR)** | Provides preparation-oriented scenario guidance and response checklists that may support training and readiness. | CIRN does not implement or validate protective controls, awareness programs, resilience controls, or infrastructure protections. |
| **Detect — Adverse Event Analysis (DE.AE)** | Supports declaration, triage, prioritization, scope and magnitude recording, escalation, and separation of facts from assumptions. | CIRN depends on human-entered signals and does not continuously monitor telemetry or detect events by itself. |
| **Respond — Incident Management (RS.MA)** | Prioritizes a next best action, tracks parallel work, records execution state, blockers, deferrals, review needs, decisions, and completion evidence. | CIRN does not execute response actions or guarantee that a selected action is correct for the environment. |
| **Respond — Incident Analysis (RS.AN)** | Prompts preservation of volatile observations, evidence references, attack-vector investigation, impact assessment, timeline reconstruction, and fact confidence. | CIRN is not a forensic-analysis or evidence-preservation platform. |
| **Respond — Communication (RS.CO)** | Tracks stakeholder notifications, legal and regulatory analysis, communication status, open questions, and evidence supporting notification decisions. | CIRN does not decide legal sufficiency or automatically transmit notifications or reports. |
| **Respond — Mitigation (RS.MI)** | Separates containment and eradication work and records operational state, validation evidence, and residual risk. | Human operators must choose and perform safe technical mitigations. |
| **Recover — Recovery Plan Execution (RC.RP)** | Guides restoration sequencing, clean-state validation, service validation, heightened monitoring, rollback planning, and recovery acceptance. | CIRN does not restore systems or validate technical integrity automatically. |
| **Recover — Communication (RC.CO)** | Supports recovery-status communication and closure-oriented summaries. | The organization controls recipient selection, approvals, and delivery outside CIRN. |

The global in-app Methodology page explains the product-level method, rule catalogue, standards boundaries and regulatory assessment model. The incident-specific Reference view includes an action-level topic-alignment table and machine-readable JSON. That traceability identifies the CSF Functions, categories, and SP 800-61r3 relationships used as design context for CIRN actions. It is **topic alignment**, not a claim of validated element-by-element conformance or certification.


## 4. DAIR-informed activity structure

CIRN's active-incident workflow is informed by Joshua Wright's *Dynamic Incident Response: A Framework for Security Teams* (SANS, First Edition 2026), licensed CC BY 4.0. The principal adaptations are:

- **Detect** captures the event of interest and immediate harm context; CIRN does not itself perform continuous monitoring.
- **Verify & Triage** is concurrent: verify whether the event warrants response, enrich indicators, assess initial risk, choose continue/stop/defer, and coordinate priority/resources with decision-makers.
- **Scope** owns the canonical indicator inventory, progressive enterprise hunting, attack timeline, and visibility-gap record.
- **Contain, Eradicate, and Recover** are iterative response-loop activities, not one-way gates. New IOCs, incomplete eradication, expanded forensic findings, or changing business/regulatory needs trigger reassessment.
- **Debrief** consolidates documentation and metrics, manages temporary assets, conducts after-action review, and drives improvement back into preparation and detection.

This is topic-level alignment and adaptation only. It is not a verbatim reproduction, certification, endorsement, or claim that use of CIRN makes an organization compliant with SANS guidance.

## 5. CISSP-informed design

The workflow was also informed by user-supplied CISSP-oriented incident-response guidance. Concepts reflected in the design include early detection and triage, disciplined documentation, coordinated communication, distinct containment and eradication decisions, controlled service restoration, remediation of root causes, and facilitated lessons learned.

CISSP is a professional certification body of knowledge rather than a software-compliance standard. In addition, the supplied extract has incomplete publication provenance. CIRN therefore claims only that its operational workflow is **informed by user-supplied CISSP-oriented incident-response guidance**. It is not CISSP certified and is not endorsed by ISC2.

## 6. Session-only data limitation

CIRN intentionally stores live incident data only in the current browser tab session. It does not maintain a persistent local vault, synchronize incident data, create export files, or act as the authoritative incident-records repository. Data is normally lost when the tab or browser session ends.

SP 800-61r3 emphasizes the preservation, provenance, confidentiality, and retention of incident information. Organizations using CIRN must therefore transfer approved records to their authorized incident-records system before ending the session, normally by copying or printing the generated status report and manually recording required operational details. Failure to do so may result in loss of the incident record.

## 7. Continuous-monitoring limitation

CIRN does not collect telemetry, continuously monitor networks or systems, correlate alerts, or detect incidents autonomously. Initial signals and subsequent observations must be supplied by people or by processes outside CIRN. Continuous monitoring, detection engineering, and alert validation remain organizational and technical responsibilities outside the product.

## 8. Human judgment and decision support

CIRN's recommendations are deterministic outputs from documented actions, rules, scenario playbooks, incident facts, and recorded execution state. They are intended to reduce cognitive burden and improve consistency under stress. They are not commands, automated response actions, legal advice, or substitutes for qualified human judgment. Respondents remain responsible for validating applicability, authority, safety, business impact, legal obligations, and technical correctness.

## 9. Certification and endorsement statement

CIRN is not NIST-certified, NIST-endorsed, CSF-certified, SANS-endorsed, CISSP-certified, ISC2-certified, or ISC2-endorsed. Use of NIST or CISSP terminology describes design alignment and source-informed practice only. The authoritative statement of traceability is the Methodology view's action-level topic-alignment matrix, together with the documented source register and pack provenance.
