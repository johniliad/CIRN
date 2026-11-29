# CIRN rule decision matrix

This matrix is the authoritative implementation seed for the deterministic baseline rules.
Predicate text here is explanatory until the typed allowlist and AST schema are implemented in checkpoint 3.
Every rule returns proposals and explanations; no rule executes endpoint, cloud, network, account, submission or deletion actions.
Unknown behavior is explicit because missing, null, false and unknown are not interchangeable.

## R-SAFE-01

Predicate: `known(facts.credibleImmediateSafetyConsequence) == true`.
Action IDs / outputs: D02 plus continuity/executive escalation decision record.
Unknown behavior: UNKNOWN: ask safety/continuity assessment; never treat unknown as safe.
Sources and verification depth: S01 topic, CIRN_DESIGN. Fixture ID: `FX-R-SAFE-01`.

## R-LEAD-01

Predicate: `missing or unknown case.provisionalLead`.
Action IDs / outputs: D03 assign provisional commander and scribe.
Unknown behavior: UNKNOWN: ask for provisional lead without blocking incident creation.
Sources and verification depth: CIRN_DESIGN. Fixture ID: `FX-R-LEAD-01`.

## R-EVID-01

Predicate: `any relevant evidence scope identified`.
Action IDs / outputs: D09 and H01 preservation/volatility assessment.
Unknown behavior: UNKNOWN: ask whether relevant material exists and who owns it.
Sources and verification depth: S01 topic, CIRN_DESIGN. Fixture ID: `FX-R-EVID-01`.

## R-EVID-02

Predicate: `evidence.expectedExpiry soon or volatile risk true`.
Action IDs / outputs: urgent preservation request and external confirmation record.
Unknown behavior: UNKNOWN: ask owner/retention window; never infer extension occurred.
Sources and verification depth: CIRN_DESIGN, S12 topic. Fixture ID: `FX-R-EVID-02`.

## R-PRIV-01

Predicate: `personalDataInvolved true or unknown with credible exposure`.
Action IDs / outputs: D10 privacy/legal assessment and PDB playbook consideration.
Unknown behavior: UNKNOWN: create assessment question; not a confirmed breach conclusion.
Sources and verification depth: S18/S20/S21 partial. Fixture ID: `FX-R-PRIV-01`.

## R-REG-01

Predicate: `profileEnabled and possible significance trigger`.
Action IDs / outputs: legal applicability worksheet plus explicit awareness capture.
Unknown behavior: UNKNOWN: ASSESSMENT_REQUIRED and provisional planning only.
Sources and verification depth: S10-S19 as applicable. Fixture ID: `FX-R-REG-01`.

## R-BC-01

Predicate: `critical service affected true`.
Action IDs / outputs: D12 continuity assessment and business owner engagement.
Unknown behavior: UNKNOWN: assess criticality/dependencies before downgrading severity.
Sources and verification depth: S03 topic, CIRN_DESIGN. Fixture ID: `FX-R-BC-01`.

## R-ID-01

Predicate: `identity/control-plane compromise suspected true`.
Action IDs / outputs: C04 identity workstream and trusted coordination-device prompt.
Unknown behavior: UNKNOWN: ask targeted identity questions; no universal password reset.
Sources and verification depth: CIRN_DESIGN, S05 topic. Fixture ID: `FX-R-ID-01`.

## R-SCOPE-01

Predicate: `new confirmed affected service exists`.
Action IDs / outputs: create/update ServiceResponseTrack and scoped tasks.
Unknown behavior: UNKNOWN: keep hypothesis visible without falsely confirming scope.
Sources and verification depth: CIRN_DESIGN. Fixture ID: `FX-R-SCOPE-01`.

## R-CONT-01

Predicate: `containment action recorded true`.
Action IDs / outputs: C07 effectiveness validation and revisit time.
Unknown behavior: UNKNOWN: request measurement indicators and coverage limits.
Sources and verification depth: CIRN_DESIGN, S08 topic. Fixture ID: `FX-R-CONT-01`.

## R-REC-01

Predicate: `recovery requested for service scope`.
Action IDs / outputs: evaluate V01-V10 service recovery gate and missing outputs.
Unknown behavior: UNKNOWN: list missing safety/trust evidence; do not approve by default.
Sources and verification depth: S01/S03 topic, CIRN_DESIGN. Fixture ID: `FX-R-REC-01`.

## R-REC-02

Predicate: `post-restore compromise found true`.
Action IDs / outputs: reopen affected service tracks and reconsider containment/eradication.
Unknown behavior: UNKNOWN: treat as validation question until fact status is resolved.
Sources and verification depth: CIRN_DESIGN. Fixture ID: `FX-R-REC-02`.

## R-CLOSE-01

Predicate: `closure requested true`.
Action IDs / outputs: evaluate closure gate L01-L07 and outstanding duties.
Unknown behavior: UNKNOWN: blocker list rather than automatic approval.
Sources and verification depth: CIRN_DESIGN. Fixture ID: `FX-R-CLOSE-01`.

## R-PIR-01

Predicate: `case status becomes OPERATIONALLY_CLOSED`.
Action IDs / outputs: schedule post-incident review and transfer corrective actions.
Unknown behavior: UNKNOWN: internal due date requires configured calendar or manual selection.
Sources and verification depth: S07 topic, CIRN_DESIGN. Fixture ID: `FX-R-PIR-01`.

## R-HOLD-01

Predicate: `active hold intersects evidence scope`.
Action IDs / outputs: H05 disposal workflow blocked pending authorized review.
Unknown behavior: UNKNOWN: treat hold status as a question; do not dispose.
Sources and verification depth: CIRN_DESIGN, S33 topic. Fixture ID: `FX-R-HOLD-01`.

## R-OFF-01

Predicate: `session-loss risk requires an explicit session-end records checkpoint`.
Action IDs / outputs: prompt a session-end records checkpoint before ending the browser session; no export package, login redirect or automatic server write.
Unknown behavior: UNKNOWN: ask the operator whether session continuity or organizational retention responsibility is at risk rather than inferring durability from network state.
Sources and verification depth: S31/S32, CIRN_DESIGN. Fixture ID: `FX-R-OFF-01`.

## R-CLOCK-01

Predicate: `deadline anchor missing, ranged or disputed`.
Action IDs / outputs: indeterminate/provisional clock and legal assessment task.
Unknown behavior: UNKNOWN: earliest/latest candidate display; no silent anchor fill.
Sources and verification depth: S10/S15/S18/S19 as applicable. Fixture ID: `FX-R-CLOCK-01`.

## R-UPDATE-01

Predicate: `new compatible methodology pack available`.
Action IDs / outputs: preview diff and require human approval; no mid-incident silent migration.
Unknown behavior: UNKNOWN: disable activation until signature/digest/schema are verified.
Sources and verification depth: CIRN_DESIGN. Fixture ID: `FX-R-UPDATE-01`.

## Cross-rule requirements

- Priority, obligation basis, workflow gate and execution risk remain independent fields.
- A CIRN policy requirement must never be styled as a legal mandate.
- Rules expose matched fact versions, rule ID, methodology version and source mappings.
- Reopened or superseded facts preserve prior recommendation reasoning history.
- Dependencies define which terminal states satisfy them; cancellation is not completion.
- Legal clock rules do not override human applicability assessment or invent verified law.
