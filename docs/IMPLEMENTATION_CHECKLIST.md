# CIRN requirement-to-implementation checklist

This checklist is the milestone contract derived from `requirements/CIRN_Coding_Agent_Spec_v1.0.md` and `requirements/CIRN Development Plan v1.0.md`.
Each checkpoint requires user approval before the next checkpoint starts.
A checked item means implemented and verified in this repository; it does not mean production legal review has occurred.

## Checkpoint 1 — repository, quality and content contracts

- [x] Package manifest, exact dependency pins, lockfile generation and ordered `check` script.
- [x] Strict TypeScript configuration with `@/*` imports and exact optional property semantics.
- [x] Vite React/PWA foundation using local assets only, configurable base path and no `/api/` cache.
- [x] Static splash page linking to the application start route.
- [x] Application configuration, constants, safe errors and unpredictable identifiers.
- [x] Source register, applicability matrix, rule decision matrix, threat model and deployment guide baselines.
- [x] Initial unit tests and pack-validation command.

## Checkpoint 2 — exact shared types, schemas, time, logic and case evolution

- [x] Domain enumerations and exact object types.
- [x] Zod runtime schemas and JSON Schema contracts.
- [x] Clock abstraction, timestamp facts and uncertainty handling.
- [x] Three-valued logic primitives and case journal reducers.
- [x] Sample snapshots, invariants and domain tests.
- [x] `docs/SCHEMA.md` and versioned schema traceability.

## Checkpoint 3 — deterministic recommendation core

- [ ] Predicate AST, safe evaluator and three-valued combinators.
- [ ] Recommendation lifecycle, ordering, dependencies and explanations.
- [ ] Severity policy engine and override preservation.
- [ ] Baseline rules R-SAFE-01 through R-UPDATE-01.
- [ ] Deterministic unit and snapshot fixtures.

## Checkpoint 4 — source, action and playbook packs

- [ ] Machine-readable pack manifest, signatures/digests and loader.
- [ ] Full baseline action catalogue P01-P12, D01-D15, C01-C10, E01-E07, V01-V10, M01-M06, L01-L07, J01-J06, H01-H06 and X01-X08.
- [ ] Eight scenario playbook families plus unknown/safety-critical handling.
- [ ] Source mappings with verification depth and fixture references.
- [ ] Pack validation failure tests.

## Checkpoint 5 — regulatory calculations and legal content

- [ ] Applicability worksheet and legal profile state machine.
- [ ] NIS2, Greece, digital-provider, DORA, GDPR, CRA and custom obligation records.
- [ ] Elapsed-time and calendar-period clock engine with corrections.
- [ ] Provisional, disputed, unadjusted and adjusted deadline displays.
- [ ] Boundary fixtures and explicit `ASSESSMENT_REQUIRED` behavior.

## Checkpoint 6 — encrypted vault, journal, evidence and exports

- [ ] Web Crypto vault key wrapping, per-record AES-GCM and passphrase change.
- [ ] IndexedDB schema, encrypted repositories, memory-only store and revision checks.
- [ ] Hash-chained event journal and snapshot rebuild verification.
- [ ] Evidence metadata, custody, retention and legal hold logic.
- [ ] Encrypted `.cirn` export/import, redaction and local reports.

## Checkpoint 7 — offline boot, services and operational UI

- [ ] Verified offline manifest, first-download gate, update staging and rollback.
- [ ] Case service, backend health probe and nonblocking local mode.
- [ ] Hash-routed operational screens for start, preparation, incident, phases, evidence, legal, review and settings.
- [ ] Accessible recommendation, phase, deadline, decision and export components.
- [ ] ILIADIS visual system, responsive layout and offline/security end-to-end journeys.

## Checkpoint 8 — optional PHP/MySQL shared service

- [ ] Independent PHP 8.3/MySQL module after local gates pass.
- [ ] Versioned API, authentication, tenant/case authorization and audit anchors.
- [ ] Idempotent event sync, conflict detection and explicit case promotion.
- [ ] Migration, server-side tests and no silent legal-time overwrite.

## Checkpoint 9 — final ordered verification

- [ ] `npm ci`, typecheck, lint, unit tests, pack verification and production build.
- [ ] Dependency vulnerability scan reviewed; exploitable issues remediated and any dev-only residual risk explicitly justified.
- [ ] HTTPS-local offline end-to-end verification including reload and blocked backend.
- [ ] Generated-file inspection for external runtime URLs and plaintext incident fixtures.
- [ ] Source mapping coverage across actions, playbooks and legal clocks.
- [ ] Keyboard/screen-reader accessibility check and documented unresolved requirements.

## Checkpoint 10 — training isolation and future adapters

- [ ] Separate synthetic training namespace, banner, exercise clock and watermarked reports.
- [ ] Ransomware and supplier-outage exercise fixtures.
- [ ] Versioned Tools4U handoff contracts with explicit field selection.
- [ ] No training/live merge path and no implicit suite dependency.
