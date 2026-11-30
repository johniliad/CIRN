# CIRN requirement-to-implementation checklist

This checklist was originally derived from `requirements/CIRN_Coding_Agent_Spec_v1.0.md` and `requirements/CIRN Development Plan v1.0.md`. Those original requirement files are deprecated historical inputs, not active acceptance requirements.
Each checkpoint requires user approval before the next checkpoint starts.
A checked item means implemented and verified in this repository; it does not mean production legal review has occurred.

Current product decision: the encrypted persistent-vault requirement from the original checkpoint 6 and the optional PHP/MySQL collaboration requirement from checkpoint 8 have been superseded by the user-approved strictly session-only storage model. Case data is plaintext browser-session state and is not retained by CIRN beyond the tab session. CIRN includes no server synchronization implementation and no built-in export, import, backup, restore or suite-handoff mechanism for incident case data.

Deprecated original requirements that must not be reintroduced without a new explicit product decision include persistent vault/IndexedDB case storage, encrypted incident export/import, restore-capable application backups, PHP/MySQL collaboration, client synchronization, suite handoff, multi-user approval workflows, communication-sending integration, rich legal-anchor correction comparison, atomic multi-event write batches, rollback-specific decision linkage, multi-facilitator exercise channels, persistent exercise records and internationalization/string-externalization preparation. Independent screen-reader speech-output validation is also outside the approved release scope; existing semantic, keyboard and accessibility-tree regression coverage remains in place.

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

- [x] Predicate AST, safe evaluator and three-valued combinators.
- [x] Recommendation lifecycle, ordering, dependencies and explanations.
- [x] Severity policy engine and override preservation.
- [x] Baseline rules R-SAFE-01 through R-UPDATE-01.
- [x] Deterministic unit and snapshot fixtures.

## Checkpoint 4 — source, action and playbook packs

- [x] Machine-readable pack manifest, digests, loader and Ed25519 publisher-signature verification with trusted-key rotation metadata. External pack distribution is deprecated; bundled packs are distributed only through reviewed application releases.
- [x] Full baseline action catalogue P01-P12, D01-D15, C01-C10, E01-E07, V01-V10, M01-M06, L01-L07, J01-J06, H01-H06 and X01-X08.
- [x] Eight scenario playbook families plus unknown/safety-critical handling.
- [x] Source mappings with verification depth and fixture references.
- [x] Pack validation failure tests.

## Checkpoint 5 — regulatory calculations and legal content

- [x] Applicability worksheet and legal profile state machine.
- [x] NIS2, Greece, digital-provider, DORA, GDPR, CRA and custom obligation records.
- [x] Elapsed-time and calendar-period clock engine with corrections.
- [x] Provisional, disputed, unadjusted and adjusted deadline displays in the engine/component, plus complete assessor-owned applicability, deadline-anchor, reporting-route/form-verification and submission/receipt workflow forms for the approved session-only scope.
- [x] Boundary fixtures and explicit `ASSESSMENT_REQUIRED` behavior.

## Checkpoint 6 — session storage, journal and evidence

- [x] Session-scoped browser case storage with reload-in-same-tab behavior, user-visible plaintext-session warning and explicit erase control.
- [x] Persistent vault/IndexedDB storage and encrypted export/import package implementation removed; incident case data cannot be restored after the tab session ends.
- [x] Hash-chained event journal and snapshot rebuild verification.
- [x] Evidence metadata, custody, retention and legal hold logic.
- [x] Session-rendered markdown incident report; no durable report file, package export or restore-capable backup is created.

## Checkpoint 7 — offline boot, services and operational UI

- [x] Verified offline manifest, first-download gate, update staging and controlled-bundle rollback.
- [x] Case service and nonblocking local mode without a backend dependency.
- [x] Hash-routed operational screens for start, preparation, guided incident workflow, detailed legal worksheet and settings.
- [x] Accessible recommendation, phase, deadline, decision and session-report components.
- [x] ILIADIS visual system, responsive layout and offline/security end-to-end journeys.

## Checkpoint 8 — persistent collaboration service removed

- [x] Original optional PHP/MySQL service requirement superseded by the session-only product decision.
- [x] PHP API, SQL migrations, server authorization and sync controller removed.
- [x] Client synchronization implementation and sync conflict tests removed.
- [x] Static Cloudflare origin-gate template retained as deployment protection; it does not store incident data.

## Checkpoint 9 — final ordered verification

- [x] `npm ci`, typecheck, lint, unit tests, pack verification and production build.
- [x] Dependency vulnerability scan reviewed; exploitable production issues remediated and dev-only residual risk explicitly justified in `docs/RELEASE_GATES.md`.
- [x] HTTPS-local offline end-to-end verification including reload and blocked backend.
- [x] Generated-file inspection for external runtime URLs and plaintext incident fixtures.
- [x] Source mapping coverage across actions, playbooks and legal clocks.
- [x] Keyboard accessibility check, semantic regression coverage and Narrator-active accessibility-tree review completed for the approved scope; independent speech-output validation is deprecated as a release requirement by explicit product decision.

## Checkpoint 10 — training isolation and future adapters

- [x] Separate synthetic training namespace, banner, exercise clock and watermarked reports.
- [x] Ransomware and supplier-outage exercise fixtures.
- [x] Original future suite-handoff adapter requirement superseded and implementation removed because it would transfer incident data outside the session.
- [x] No training/live merge path and no implicit suite dependency.
