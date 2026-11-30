# CIRN rule decision matrix

This matrix documents the **current bundled baseline rules** in `src/packs/index.ts`. It is implementation documentation, not a legal matrix and not a claim that a rule executes anything. Rules propose or reprioritize work; people perform endpoint, cloud, network, account, submission, evidence and deletion actions outside CIRN.

The machine-verifiable rule count is checked by `npm run verify:packs`. If the implementation and this document diverge, the implementation must either be corrected deliberately or this document updated in the same change.

## Interpretation notes

- Predicates below are concise semantic summaries, not literal typed AST reproductions.
- “Not finished” means the action is not in `COMPLETED`, `WAIVED`, `NOT_APPLICABLE` or `CANCELLED`. Cancellation is not completion.
- `ASSUME_FALSE` at rule level means an unknown fact predicate does not by itself activate that rule. It does **not** mean the product treats unknown information as a confirmed negative in the user interface or operational record.
- Several foundational assessment actions are intentionally baseline responsibilities rather than conditional facts. For example, leadership, verification outcome, evidence preservation, privacy/legal relevance, business impact and access-hypothesis assessment are part of baseline orientation.
- Fact-specific unknowns are surfaced through prioritized/embedded assessment questions and explicit uncertainty handling. They must not be silently converted into convenient negative answers.
- Dependencies and satisfying terminal states are defined on the action definitions. A rule proposal does not waive a dependency.

## Current baseline rules

| Rule | Priority class | Current trigger summary | Action/output intent |
|---|---|---|---|
| `R-SAFE-01` | `SAFETY` | D02 is not finished. | Require immediate harm, safety and urgency assessment through **D02 — Assess immediate harm, safety and urgency**. |
| `R-EVID-01` | `LEGAL_OR_EVIDENCE_URGENT` | D09 is not finished. | Require short-lived observation/evidence preservation through **D09**. |
| `R-LEAD-01` | `CRITICAL_QUESTION` | D03 is not finished. | Require provisional leadership and decision coordination through **D03**. |
| `R-REG-01` | `CRITICAL_QUESTION` | D08 is not finished. | Require the verification outcome — continue, stop or defer — through **D08** rather than leaving incident status implicit. |
| `R-CONT-01` | `CONTROL_TRUST` | A potentially significant incident is true, containment has already been recorded, or D08 is completed. | Require containment urgency/strategy assessment through **C01**. |
| `R-CONT-02` | `CONTROL_TRUST` | C01 is completed and C02 is not finished. | Require coordinated containment authorization through **C02**. |
| `R-CONT-03` | `CONTROL_TRUST` | C01 is completed and C03 is not finished. | Require coordinated network, host, identity and cloud containment through **C03**. |
| `R-CONT-04` | `CONTROL_TRUST` | `controlPlaneCompromised` is true. | Require compromised identity/session response through **C04**. |
| `R-BC-01` | `CRITICAL_QUESTION` | D12 is not finished. | Require business impact, priorities and continuity-route assessment through **D12**. |
| `R-SCOPE-01` | `CRITICAL_QUESTION` | D06 is not finished. | Require progressive scoping from indicators and dependencies through **D06**. |
| `R-PRIV-01` | `NORMAL` | D10 is not finished. | Require personal-data and legal-relevance assessment through **D10**. This is an assessment trigger, not a breach conclusion. |
| `R-ID-01` | `NORMAL` | D15 is not finished. | Require attacker-access and persistence hypotheses through **D15**. |
| `R-EVID-02` | `LEGAL_OR_EVIDENCE_URGENT` | `relevantLogsNearExpiry` is true. | Reprioritize short-lived observation/evidence preservation through **D09**. |
| `R-REC-01` | `NORMAL` | `recoveryRequested` is true. | Start service-recovery prioritization through **V01**; missing safety/trust evidence must remain visible. |
| `R-REC-02` | `CONTROL_TRUST` | `postRestoreCompromiseFound` is true. | Require incomplete-eradication/related-compromise hunting through **E06** and reconsider the affected response loop. |
| `R-CLOSE-01` | `NORMAL` | `closureRequested` is true. | Require review of loop exit, scope and recovery acceptance through **L01** rather than automatic closure approval. |
| `R-PIR-01` | `NORMAL` | `operationalClosureRecorded` is true. | Require debrief/after-action review through **J01** and corrective-action transfer. |
| `R-HOLD-01` | `LEGAL_OR_EVIDENCE_URGENT` | `activeHoldIntersectsEvidenceScope` is true. | Require authorized review of proposed disposal through **H05**; do not dispose merely because disposal is technically possible. |
| `R-OFF-01` | `NORMAL` | `sessionLossRisk` is true. | Require the session-end records checkpoint through **X07**. CIRN does not solve this through export, backup, server write or suite handoff. |
| `R-CLOCK-01` | `LEGAL_OR_EVIDENCE_URGENT` | `deadlineAnchorMissingOrDisputed` is true. | Require authority/report submission and clock-anchor assessment through **X03**; do not silently invent an anchor. |
| `R-LOOP-01` | `CRITICAL_QUESTION` | `confirmedNewAffectedService` is true or `postRestoreCompromiseFound` is true. | Require response-loop trigger review and reassessment through **X05**. |
| `R-UPDATE-01` | `NORMAL` | `newMethodologyAvailable` is true. | Require methodology-update review through **X05**; no silent mid-incident migration. |

## Cross-rule requirements

- Priority, obligation basis, workflow gate, execution risk, urgency and recommendation strength remain independent fields.
- A CIRN policy requirement must never be styled as a legal mandate.
- Rules expose matched fact versions, rule ID, methodology version and source mappings where available.
- Reopened or superseded facts preserve prior recommendation reasoning history.
- Dependencies define which terminal states satisfy them; cancellation is not completion.
- Legal clock rules do not override human applicability assessment or invent verified law.
- Rules do not execute containment, eradication, recovery, evidence deletion, notification or reporting actions.
- A rule proposal is not proof that the proposed action is safe or appropriate in the specific environment; authorization and professional judgment remain necessary.

## Unknown-handling design boundary

The product principle remains **unknown is not no**. In the current implementation, baseline unknown handling is expressed through a combination of:

1. explicit fact status and confidence;
2. embedded current-action questions;
3. prioritized plan-affecting unknowns;
4. explicit uncertainty at completion;
5. legal/clock assessment states such as `ASSESSMENT_REQUIRED` or provisional/indeterminate clocks;
6. rule-level `ASK`, `BLOCK`, `ASSUME_UNKNOWN` or `ASSUME_FALSE` semantics where used.

The current bundled baseline rules listed above use `ASSUME_FALSE` at rule level. This means unknown fact values do not activate those fact-conditional rules by themselves. It is essential that the interface continue to expose important unknowns through the assessment workflow rather than implying that absence of a rule proposal means absence of risk.

## Verification expectations

Rule or trigger changes must be accompanied by:

- updated deterministic fixtures;
- pack verification;
- documentation update in this file;
- review of embedded assessment mappings where relevant;
- browser regression coverage when user-visible prioritization or wording changes;
- legal/professional review where the change affects regulatory or evidential meaning.
