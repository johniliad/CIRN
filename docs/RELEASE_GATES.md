# CIRN checkpoint 9 release-gate report

Date: 2026-11-28
Scope: local operational/client baseline, optional collaboration service source, and isolated training mode. This report is a verification record, not legal advice and not a production legal review.

## Gate results

| Gate | Result | Evidence |
| --- | --- | --- |
| GATE-01 ordered local gate | PASS | `npm ci` exited 0; `npm run check` exited 0 with typecheck, lint, 133/133 unit tests in 25 files, pack verification, schema freshness and production build. |
| Node 22 runtime repetition | PASS | The typecheck/lint/test/pack/schema/build/offline-manifest/release-inspection sequence was repeated through `npx -y node@22 ...` and exited 0. The host default Node 24 produces an `EBADENGINE` warning during `npm ci`, so Node 22 remains the required runtime. |
| GATE-02 HTTPS offline e2e | PASS | `npm run test:e2e` exited 0 against `https://localhost:4173`: 2/2 Chromium tests. Coverage includes initial incomplete offline download not becoming ready, recovery to ready, case creation/edit/report/export, reload while offline, blocked `/api/`, overlapping phases, unknown facts, deterministic recommendations, closure gate, keyboard focus, evidence/legal/review pages and export controls. The test certificate is self-signed and the browser is explicitly configured to accept the local test certificate; production still requires a properly trusted HTTPS origin. |
| GATE-03 generated static inspection | PASS | `npx vite-node scripts/verify-release.ts` exited 0: 10 static files inspected, offline-manifest digests verified, service worker and hashed application asset present, no external runtime URL in `index.html`, no analytics marker and no plaintext incident-fixture marker. |
| GATE-04 source/matrix coverage | PASS for machine-verifiable coverage | `npm run verify:packs` exited 0: 157 actions, 18 baseline rules, 8 scenario playbooks, 6 legal packs and manifest digest verified. The verifier requires source mappings and completion outputs for every action, expected baseline/scenario IDs, acyclic dependencies, duplicate-ID absence and explicit unresolved legal mappings. `ASSESSMENT_REQUIRED`/provisional handling is used where article-level verification is incomplete; unresolved mappings are not presented as binding law. |
| Dependency vulnerability scan | PARTIAL / DOCUMENTED | `npm audit --omit=dev` reports zero production dependency vulnerabilities. Full audit reports 7 development-chain advisories (5 moderate, 2 critical) through Vitest 3 and vite-plugin-pwa/workbox-build. See the dependency section below. |
| GATE-05 accessibility | PARTIAL | Automated semantic/keyboard checks pass in Playwright on start, incident dashboard/action area, export controls, evidence, legal and review routes. A manual screen-reader pass was not performed because this CLI environment has no screen-reader user session. |
| GATE-06 unresolved requirements documented | PASS | Material residuals are documented below with file, signature/test and reason. No placeholder TODO is counted as implemented. |
| GATE-07 release decision | NOT PRODUCTION-RELEASE-CLEARED | Automated local gates pass, but the manual screen-reader check, PHP/MySQL runtime verification and several operational workflow depth items remain unresolved. The optional server must remain separately gated and must not be exposed to users until its residuals are closed. |

## Dependency scan disposition

Production dependency audit result: zero vulnerabilities.

Development-chain residual advisories affect `@vitest/mocker`, `tinypool`, `vitest`, `glob`, `minimatch`, `vite-plugin-pwa` and `workbox-build`. npm's proposed Vitest remediation is a major upgrade to `vitest@5.1.2`; at the time of this gate that release was less than seven days old, which conflicts with the repository dependency-age rule. npm's proposed `vite-plugin-pwa` remediation reports version `1.1.0`, which is a downgrade-like resolution and was not applied blindly. These packages are development/test/build-chain code rather than shipped runtime dependencies, and the production dependency tree is clean. Residual risk is therefore accepted only for local development tooling until a vetted, age-compliant compatible upgrade is available. Re-run the scan before any release decision.

## Material unresolved or partially resolved requirements

1. **Manual screen-reader validation**
   - Files/routes: `src/ui/pages/StartPage.tsx`, `src/ui/pages/IncidentPage.tsx`, `src/ui/pages/EvidencePage.tsx`, `src/ui/pages/LegalPage.tsx`, `src/ui/components/ExportDialog.tsx`.
   - Test: `tests/e2e/incident.spec.ts` verifies roles, labels and keyboard focus, but cannot substitute for a real screen reader.
   - Exact reason: no interactive screen-reader environment is available to this CLI agent.

2. **Optional PHP/MySQL service is not runtime-verified**
   - Files/signatures: `server-optional/public/index.php` routes; `SyncController::createCase`, `::getChanges`, `::appendEvents`, `::recordAnchor`; `CaseEventRepository::append` and `::changes`; `CaseAuthorizer::assertCanRead` and `::assertCanAppend`.
   - Tests: `tests/sync/conflict.test.ts` verifies client-side conflict/idempotency semantics; PHP files pass `php -l` syntax checks. There is no executing Slim/MySQL integration test.
   - Exact reason: Composer and a MySQL 8 service are unavailable in the local environment. The server source is present but is not release-cleared.

3. **Optional server authentication is proxy-dependent**
   - File: `server-optional/public/index.php` middleware reads `x-cirn-authenticated-user` and optionally accepts a development identity.
   - Exact reason: no organization identity provider or authenticated reverse proxy is available here. Deployment documentation requires TLS, authentication, tenant/case authorization, secure token/cookie controls and rate limiting, but those infrastructure controls are not executable or verified in this repository gate.

4. **Offline update staging is simplified**
   - Files/signatures: `src/offline/update.ts` exports `stageUpdate`, `activateStagedUpdate` and `rollbackIncompleteUpdate`.
   - Exact reason: staging validates manifest shape/digests and requires user acknowledgement, but it does not implement a separate last-complete cache namespace with full asset payload rehearsal and atomic rollback. Initial incomplete installation is covered by e2e; update rollback is not.

5. **Legal workflow UI is thinner than the domain engine**
   - File: `src/ui/pages/LegalPage.tsx`.
   - Exact reason: the page displays assessment warnings and calculated clocks, but it does not yet provide complete operator forms for applicability worksheet answers, deadline-anchor correction/versioning, sent/receipt versions, disputed-anchor handling or submission-record correction. Those capabilities exist only partially in lower-level legal modules and tests.

6. **Decision, communications and corrective-action workflows are not complete in the UI**
   - Files: `src/ui/components/DecisionForm.tsx`, `src/ui/pages/IncidentPage.tsx`, `src/ui/pages/ReviewPage.tsx`.
   - Exact reason: `DecisionForm` exists but is not wired as a validated case-journal workflow; communications and corrective owner/effectiveness records are domain types but have no complete operational UI.

7. **Service recovery acceptance workflow is partial**
   - File: `src/ui/pages/IncidentPage.tsx`.
   - Exact reason: operators can add service tracks and see closure blockers, but there is no complete state transition workflow for technical acceptance, business acceptance, rollback verification and residual-risk approval.

8. **Import is verified but not persisted through merge review**
   - Files/signatures: `src/export/container.ts` exports `inspectImport` and `importCase`; `src/ui/pages/StartPage.tsx` verifies a selected package.
   - Exact reason: import decrypts and validates a snapshot, but the UI intentionally stops before persistence because merge-review persistence and journal reconstruction are not complete. This is safer than silently storing an unreviewed package, but it is not the complete specified workflow.

9. **Methodology-pack publisher signatures are absent**
   - Files: `src/packs/manifest.json`, `scripts/verify-packs.mts`.
   - Exact reason: SHA-256 digest verification and executable-key scanning are implemented, but no trusted publisher signing key or signature distribution process exists. External pack updates must therefore remain disabled or be treated as untrusted until a signing process is defined.

10. **Exercise injects are visible but not automatically applied**
    - Files: `src/training/exercise.ts`, `src/ui/pages/TrainingPage.tsx`.
    - Exact reason: ransomware and supplier-outage fixtures, isolated training namespace, banner, watermarked reports and controllable exercise clock exist; timed injects are displayed for the facilitator but are not automatically inserted into the case journal.

11. **Operational line-budget conformance is not independently proven for every file**
    - Files: multiple UI and service files.
    - Exact reason: implementation files were kept compact and oversized files were split, but no automated nonblank-line budget checker was added. This is a verification-tooling gap rather than a license to add filler.

## Positive security/release observations

- Production dependency audit is clean.
- Exported `.cirn` packages are encrypted and bounded; tests cover wrong passphrase, tampering, entry-count/uncompressed-size/path traversal abuse and export/restore behavior.
- Vault keys use PBKDF2-SHA-256 at 260,000 iterations and AES-GCM records with authenticated associated data.
- IndexedDB indexes do not expose plaintext case names.
- Training records use a separate database namespace field, explicit synthetic banner and watermarked reports.
- The generated application has no analytics and no external runtime URL in the inspected HTML entrypoint.
- `/api/` traffic was blocked and observed to remain unused during the offline e2e journey.

## Required actions before production release

1. Perform a real keyboard plus screen-reader pass with the organization's supported assistive technology and record browser/reader versions.
2. Install Composer dependencies and run the optional server against PHP 8.3/MySQL 8 in a throwaway environment with migration, tenant isolation, idempotency, conflict and authorization tests.
3. Put the optional server behind a correctly configured authenticated TLS reverse proxy; add and verify rate limiting and deployment-specific secret management.
4. Re-run dependency audit when a vetted Vitest/vite-plugin-pwa remediation is old enough under the dependency-age policy.
5. Complete or consciously de-scope the workflow-depth items listed above; do not describe partial forms as complete operational capability.
6. Obtain qualified legal review of the source register, applicability matrix, legal packs, reporting routes and disclaimer text for the intended jurisdictions and entity types.
