# CIRN product guide

This guide explains how the Cyber Incident Response Navigator (CIRN) is intended to be used operationally. It is a product guide, not legal advice and not a substitute for the organization’s incident-response plan.

## 1. Mental model

CIRN is best understood as a **session-only operational navigator**, not as an incident database.

It helps answer four questions during a live response:

1. **Where are we operationally?** Which response area is active, what is in progress, what is blocked and what needs review?
2. **What matters now?** Which single action is currently most consequential, and why?
3. **What is uncertain?** Which answers are unknown, suspected, disputed or explicit uncertainties rather than confirmed negatives?
4. **What must be preserved before the session ends?** Which actions, decisions, timestamps, deadlines, evidence references and corrections belong in the operational record?

CIRN deliberately separates:

- the **active response area** from the formal incident activation state;
- the **current emphasized action** from parallel continuous work;
- **facts** from assumptions and decisions;
- **unknown** from ruled out;
- **operational guidance** from legal conclusions;
- the **session working record** from authoritative organizational records.

## 2. Product boundaries every user must understand

- Live case data is plaintext browser-session state in the current tab.
- CIRN has no server synchronization, durable database, export, import, backup, restore or suite-handoff feature for incident case data.
- Reloading normally preserves session state in the same tab; closing the tab/browser, clearing site data or browser/device failure can destroy the only copy.
- Copying or printing the generated report is the sanctioned retention path. The organization must govern where that copy goes.
- CIRN does not monitor systems, execute response actions, collect forensic evidence, send notifications or decide legal applicability.
- CIRN is deterministic decision support. Human authority and professional judgment remain required.

## 3. Main application areas

### 3.1 Start

Use **Start** to create a live incident workspace. Record:

- incident title;
- what was observed;
- optional initial severity;
- plausible incident types.

Use language close to the original observation. Do not over-interpret at creation time. CIRN preserves the initial signal and then allows later facts, corrections and decisions to refine the picture.

The Start page also shows whether any incident already exists in the current browser tab session and provides an explicit erase action.

### 3.2 Navigator

**Navigator** is the primary live-response workspace.

It contains:

- incident activation state and severity context;
- the seven-area response journey;
- the current response area;
- the current prioritized action;
- embedded questions needed for that action;
- other high-consequence unknowns;
- parallel workstreams;
- blockers, completed work, upcoming work and review needs.

The response areas are:

1. Detect
2. Verify & Triage
3. Scope
4. Contain
5. Eradicate
6. Recover
7. Debrief

These are DAIR-informed responder navigation labels, not a claim that every incident must progress linearly. Scope, Contain, Eradicate and Recover may iterate repeatedly as new information appears.

### 3.3 Current action card

The current action card is intended to support a simple sequence:

1. understand why the action matters;
2. answer embedded assessment questions where shown;
3. do the work;
4. optionally save a progress/result note while work continues;
5. complete it, record a blocker, or choose another outcome with rationale.

The presented task is implicitly active: there is no separate **Start working** step. The note and completion controls are available immediately so the responder can finish the task with the fewest possible interactions. **Save note** preserves work-in-progress context without falsely marking the task complete.

If the task was already performed before CIRN was opened, complete it directly and use the optional time/performer fields, or use **Record** when the work was outside the recommended sequence.

### 3.4 Embedded questions and plan consequences

Some facts directly determine how the current task should be performed. CIRN embeds those questions in the action card under **Assess this first** rather than forcing the responder to hunt for them in a separate panel.

Other important unknowns remain in the side panel because they affect severity, evidence urgency, legal review, containment, recovery or closure even though they are not part of the current task.

After an answer, CIRN reports whether the plan changed. Possible consequences include:

- no immediate plan change;
- severity affected;
- new work unlocked;
- existing work reprioritized;
- legal/regulatory review indicated.

This feedback is important: answering a question should change operational understanding, not merely fill a form.

### 3.5 Record

Use **Record** for work that has already happened, correction of earlier entries, rapid recording or bulk recording.

Typical uses include:

- recording actions performed before CIRN was started;
- recording work performed by another team while the Navigator was not open;
- correcting an outcome or timestamp;
- preserving several completed actions after a handover;
- recording follow-up required after an otherwise completed task.

Recording work immediately recalculates position and recommendations. Incorrectly marking work complete can therefore mislead the Navigator; correct mistakes as soon as they are discovered.

### 3.6 Timeline

**Timeline** reconstructs the operational chronology from the session journal. Use it for handover, orientation and review.

The timeline is only as reliable as what was entered. It is not automatic telemetry and does not prove that an external action occurred merely because someone recorded it.

### 3.7 Status Report

**Status Report** generates a session-rendered operational report from recorded information.

Available actions include:

- generate or regenerate the report;
- preview it;
- copy Markdown;
- copy plain text;
- print;
- edit wording when necessary.

A report can become stale when later work is recorded. Regenerate it before using it for handoff.

The report is an operational draft. It is not automatically submitted, authoritative, regulator-ready, evidentiary or preserved by CIRN. Copying it to the clipboard does not transmit it anywhere; the user controls where it is pasted or printed.

### 3.8 Reference

**Reference** exposes methodology provenance and framework-alignment information for the active incident. Use it when asking:

- why an action exists;
- which rule recommended it;
- which methodology pack version was active;
- how the action topic relates to NIST/CSF areas;
- what evidence or completion proof is expected.

This is traceability support, not certification or proof of organizational compliance.

### 3.9 Legal worksheet

The detailed legal worksheet supports regulatory applicability and deadline assessment. It separates:

- organization applicability, including entity, establishment/service countries, sectors, services, regulated roles, size, exemptions, supervisory relationships, contracts and uncertainty notes;
- incident-trigger applicability and review time;
- awareness or anchor timestamps with original input, explicit zone/offset, precision, confidence, optional uncertainty range and rationale;
- deadline calculation;
- reporting-route verification;
- externally sent version, channel, sender, recipient reference, receipt, acknowledgement meaning, follow-up state and submission notes;
- unresolved questions and assessor review.

A clock can be provisional, running, due soon, overdue, superseded or otherwise non-authoritative. Never treat a green-looking clock or a generated draft as proof of compliance.

### 3.10 Prepare

**Prepare** contains readiness actions P01–P12 and organizational readiness themes. Preparation is continuous work outside the active incident journey.

Use it before an incident to rehearse:

- authority and people;
- service, supplier and continuity mapping;
- evidence and legal readiness;
- offline startup and session-end handoff procedures.

CIRN does not retain authoritative contact trees, evidence repositories or legal matrices after the session. Keep those in approved organizational systems.

### 3.11 Training

**Training** uses synthetic data only. It provides an isolated namespace, banner, exercise clock, facilitator-controlled injects and watermarked reports.

Do not enter real incident data in training mode. Do not treat training records as live response records. There is no live/training merge path.

### 3.12 Settings

**Settings** explains session-only storage, offline readiness and the loaded methodology-pack identity/version/digest.

Offline-ready means the application shell and controlled assets have been cached and verified for offline use. It does **not** mean incident case data is durable.

Controlled offline updates are downloaded into isolated staging storage and hash-verified before activation. When a new CIRN version is applied, the previous complete controlled bundle is retained as a rollback backup; failed or interrupted activation attempts automatically restore that backup where possible. Settings shows the current, staged and backup controlled-cache states. This rollback protects controlled offline assets; it does not make incident case data recoverable.

## 4. Recommended live-response workflow

### Step 1 — Establish orientation quickly

Create the incident with the minimum accurate information available. Do not wait for perfect scope before starting. Record the original observation and plausible incident types; uncertainty is expected.

### Step 2 — Answer the embedded assessment questions

Answer the questions inside the current action using the best current evidence:

- yes / confirmed;
- no / ruled out;
- suspected but unconfirmed;
- unknown — needs investigation.

Do not guess “no” merely to make the interface quiet. Unknown is operationally meaningful.

### Step 3 — Work the presented current action

The Navigator presents only one primary current task and treats it as active. There is no separate start button or task-workspace mode.

### Step 4 — Preserve progress when interrupted

Use **Save note** to record:

- what has been done;
- what remains uncertain;
- what the next person must know;
- external evidence or ticket references where appropriate.

This is especially important during handover, interruption or parallel execution.

### Step 5 — Complete with explicit uncertainty where necessary

When finishing, use **Complete and move on** only if the completion expectation is genuinely satisfied. If work was completed while a material fact remained unknown, record that uncertainty explicitly. CIRN carries it into the completion result, timeline and report.

Do not use completion as a way to clear the screen. Use blocked, deferred, waived, not applicable or follow-up-required outcomes when they better describe reality.

### Step 6 — Watch what changed

After each answer or action outcome, review:

- whether severity changed;
- whether legal/regulatory review is indicated;
- whether new work was unlocked;
- whether an existing action was reprioritized;
- whether completed work now needs review;
- whether parallel workstreams need attention.

### Step 7 — Record formal decisions at the right time

Operational work can begin before formal incident activation. That can be legitimate. However, if containment, eradication or recovery work is underway while the incident remains formally undeclared, CIRN warns the responder.

Use the declaration path when coordinated response is underway. Record authority, rationale and review expectations rather than treating activation as a silent status change.

### Step 8 — Maintain parallel workstreams

Do not focus exclusively on the current card. Continuously review:

- volatile evidence preservation;
- stakeholder communication;
- service recovery;
- regulatory assessment;
- supplier coordination;
- responder wellbeing and handover.

Parallel work may be more urgent than the currently emphasized action when expiry, safety, control-plane compromise or a legal clock is involved.

### Step 9 — Prepare handover before memory degrades

Use Timeline and Status Report to produce a concise handover. Emphasize:

- current response area and activation state;
- confirmed facts;
- suspected and disputed facts;
- explicit unknowns;
- active and blocked work;
- decisions and authority;
- evidence references and custody state;
- legal/regulatory clock state;
- immediate next actions.

### Step 10 — Preserve the record before session end

Before closing the tab or browser:

1. regenerate the report;
2. review it for accuracy;
3. copy or print it through the approved organizational procedure;
4. verify that the receiving record is usable;
5. only then erase or close the session if appropriate.

CIRN cannot recover the session afterwards.

## 5. Correcting information

Incident knowledge changes. Corrections are normal and desirable.

When correcting information:

- use a new or revised fact rather than silently overwriting meaning;
- explain why the correction is being made;
- preserve actor, time and confidence;
- review actions that become stale or require revalidation;
- do not delete inconvenient history merely because the plan changed.

The journal is append-oriented so the reason for a changed plan can be reconstructed. Local hash chaining is tamper-evident, not proof against endpoint compromise.

## 6. Interpreting uncertainty

| State | Operational meaning | What not to do |
|---|---|---|
| Unknown | Not established; may require investigation or cautious planning | Do not treat as “no” |
| Suspected/asserted | Plausible or reported but not independently confirmed | Do not present as confirmed fact |
| Confirmed | Established to the recorded confidence/provenance standard | Do not ignore confidence or scope |
| Refuted | Ruled out to the recorded standard | Do not erase the prior concern without context |
| Disputed | Conflicting information exists | Do not choose the convenient answer silently |
| Superseded | Replaced by a newer correction | Do not treat the old value as current |

## 7. Appropriate use

CIRN is appropriate for:

- guiding a responder through complex incident work;
- making uncertainty explicit;
- prioritizing consequential actions;
- preserving operational chronology during a session;
- structured handoff and after-action review input;
- training and exercising incident-response orientation.

CIRN is not appropriate as the sole system for:

- authoritative incident records;
- long-term evidence retention;
- forensic acquisition or analysis;
- automatic legal notification decisions;
- multi-user command-and-control;
- executing containment or recovery;
- proving compliance.

## 8. Common misuse patterns

Avoid these failure modes:

1. **Answering questions optimistically to reduce noise.** Record uncertainty honestly.
2. **Marking actions complete merely to clear the queue.** Use the correct outcome.
3. **Assuming activation state equals response area.** They are different concepts.
4. **Treating a regulatory worksheet as legal advice.** Involve qualified review.
5. **Assuming evidence reference equals preservation.** Preserve the actual evidence externally.
6. **Letting a generated report go stale.** Regenerate after material work.
7. **Closing the tab before copy/print handoff.** CIRN cannot recover the case.
8. **Using training mode for live data.** Training is synthetic and isolated.

## 9. Organizational adoption checklist

Before relying on CIRN operationally, the organization should decide and document:

- who may use it for live incidents;
- which devices and browser profiles are acceptable;
- whether browser crash/session-restore behavior is acceptable;
- how endpoint and extension risk is controlled;
- the approved manual report-retention procedure;
- who validates legal applicability and reporting routes;
- how offline readiness is tested before an incident;
- how responders are trained to use explicit uncertainty;
- how session-end erasure or closure is handled;
- whether the data-minimization/availability tradeoff is acceptable.

## 10. Further reading

- [Methodology](METHODOLOGY.md)
- [Applicability matrix](APPLICABILITY_MATRIX.md)
- [Threat model](THREAT_MODEL.md)
- [Deployment guide](DEPLOYMENT.md)
- [Release gates](RELEASE_GATES.md)
