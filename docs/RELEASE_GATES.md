# CIRN release-gate report

Date: 2026-12-01
Scope: strictly session-only guided incident-response static client and isolated training mode. This report is a verification record, not legal advice and not a production legal review.

## Current product-storage decision

The original encrypted persistent-vault design has been deliberately superseded. Live case data is plaintext browser-session state in the current tab. It is not encrypted at rest, is not stored in IndexedDB and is not synchronized. It normally survives a reload in the same tab and is discarded when the browser tab session ends.

CIRN includes **no** PHP/MySQL API, server database, client synchronization implementation, encrypted `.cirn` package export/import, backup, restore or suite-handoff implementation for incident case data. The markdown report is rendered only in the browser session. Once the tab session ends, CIRN cannot recover the incident. Manual copying or external records systems are outside the application boundary and must be governed organizationally.

## Deprecated original requirements

The following original or future-requirement candidates are deprecated for the approved product scope and must not be treated as unfinished implementation phases:

- persistent vault/IndexedDB case storage;
- encrypted incident export/import or restore-capable application backups;
- PHP/MySQL collaboration, client synchronization and shared audit anchors;
- suite handoff;
- multi-user approval workflows;
- communication-sending integration;
- rich legal-anchor correction comparison;
- atomic multi-event write batches;
- rollback-specific decision linkage;
- multi-facilitator exercise channels;
- persistent exercise records;
- internationalization/string-externalization preparation;
- independent screen-reader speech-output validation.

Existing keyboard, semantic, focus-management and accessibility-tree regression coverage remains implemented. The speech-output validation requirement is closed by explicit product-scope decision; this report does **not** claim that such validation occurred.

## Gate results

| Gate | Result | Evidence |
| --- | --- | --- |
| Ordered local gate | PASS | `npm run typecheck` and `npm run lint` pass; `npm test` passes 146/146 unit tests in 26 files; pack verification passes 157 actions, 22 baseline rules, 8 scenario playbooks and 6 legal packs; production build succeeds. |
| HTTPS offline e2e | PASS | `npm run test:e2e` passes 25/25 Chromium tests against the locally built HTTPS service. Coverage includes offline-ready installation, incomplete-cache detection and recovery, stress-first orientation, persistent journey/orientation summary, activation-state/response-area separation with direct declaration, embedded adaptive assessment questions with plan-impact feedback, one prioritized current/next action, implicit current-task activation without a start action, direct completion and progress-note recording, rapid and bulk prior-work recording, blocker visibility, operational panels, service acceptance gates, report preview/edit behavior, complete legal workflow forms, catch-all route recovery, About/product-attribution metadata and navigation, global Methodology page content/navigation including the baseline rule catalogue, enriched product disclaimer, narrow-mobile workflow usability, methodology traceability, service-worker update prompt/defer/reload behavior, controlled offline-update staging/offline-activation/rejection/rollback behavior, offline reload/report behavior, desktop and mobile production-build smoke paths, isolated synthetic training with timed injects, absence of export controls and blocked `/api/` traffic. |
| Generated static inspection | PASS | `npx vite-node scripts/verify-release.ts` passes: 35 static files inspected, 29 controlled offline-manifest digests verified, service worker and hashed application asset present, no external runtime URL in `index.html`, no analytics marker, no plaintext incident-fixture marker and no removed export/handoff implementation markers. |
| Schema verification | PASS | `npm run verify:schemas` verifies 19 generated JSON Schema 2020-12 documents. The removed import-manifest schema is no longer generated or present. |
| Source/matrix coverage | PASS for machine-verifiable coverage | `npm run verify:packs` passes with digest verification, Ed25519 publisher-signature verification, trusted-key metadata validation, source mappings, completion outputs, expected baseline/scenario coverage and acyclic dependencies. Unverified legal mappings remain assessment inputs rather than binding conclusions. |
| Dependency vulnerability scan | PASS | `npm audit` reports zero vulnerabilities after upgrading Vitest/vite-node and constraining the vulnerable transitive `glob` version used through `vite-plugin-pwa`/`workbox-build`. Production dependencies remain free of known vulnerabilities; re-run audit immediately before release because dependency advisories change. |
| Accessibility scope | COMPLETE FOR APPROVED SCOPE | Playwright verifies semantic headings, labels, answer-group naming/state, current-view state, skip control and route-focus management. A Narrator-active keyboard/accessibility-tree pass was performed using Windows Narrator file version 10.0.26100.8972. Independent speech-output validation is deprecated as a release requirement by explicit product decision and is not claimed. |
| Production deployment verification | REQUIRED BEFORE PUBLICATION | `npm run verify:deployment` implements canonical-host verification, byte-for-byte static-file comparison, service-worker freshness, cached-negative-response detection, stale-CDN diagnosis, cache-policy validation, upload-order/dependency validation and Cloudflare 429 detection. It must pass against the production hostname immediately before publication. |
| Release decision | NOT PRODUCTION-RELEASE-CLEARED | Automated local gates pass, but organizational browser/session policy review, qualified legal review and passing production deployment verification remain unresolved. |

## Offline-setup defect diagnosis and correction

The deployed `Offline setup failed` state was consistent with byte-level verification of `index.html` failing after Cloudflare/hosting-layer HTML modification. Cloudflare injected an additional script reference into the HTML response, so the bytes no longer matched the locally generated SHA-256 manifest entry.

Correction implemented:

- `index.html` is no longer included in the custom byte-verified offline asset manifest.
- The HTML entrypoint is handled by the service worker's normal precache/navigation behavior.
- Controlled JavaScript, CSS, icon, web-manifest, registration and service-worker assets remain digest-verified in `offline-manifest.json`.
- Deployment guidance now instructs operators to disable CDN HTML rewriting/optimization where possible because hostile or unexpected HTML transformation can still affect execution before service-worker control.

## Material implementation states

1. **Offline update staging and rollback are implemented with a defined boundary**
   - Controlled offline assets are staged separately, SHA-256-verified and never overwritten in place during update download.
   - Activation is user-initiated through the service-worker update prompt; regression coverage includes fully offline activation from a verified staged bundle and digest-corrupted update rejection.
   - Before activation, the previous complete controlled bundle is copied into a last-known-good backup cache. Interrupted or failed activation is automatically rolled back where a verified backup exists.
   - Settings exposes current, staged and backup controlled-cache states and a controlled-bundle backup restoration control.
   - Boundary: this rollback protects CIRN's controlled offline asset bundle. Browser service-worker installation is already atomic for the application shell: a failed install does not take control. CIRN does not claim automatic rollback of a successfully activated but logically defective application version.

2. **Methodology-pack publisher signatures are implemented for bundled release governance**
   - SHA-256 digest verification and executable-key scanning exist.
   - The bundled methodology manifest is Ed25519-signed by a trusted publisher key.
   - Trusted public-key metadata supports active, retired and revoked keys with validity windows for rotation.
   - `npm run verify:packs` fails if pack content, digest, signature metadata, key trust or the cryptographic signature is invalid.
   - The private signing key must remain outside the repository. External methodology-pack update distribution is deprecated; packs are distributed only as part of reviewed application releases.

3. **Legal workflow forms are implemented for the approved scope**
   - The applicability worksheet now captures entity, establishment/service countries, sectors, services, regulated roles, size, exemptions, supervisory relationships, contracts, uncertainty notes and review time.
   - Deadline anchors preserve original input, explicit zone/offset, precision, confidence, optional uncertainty range, semantic and rationale.
   - Submission metadata captures obligation, version, channel, sender, recipient reference, sent/receipt instants, acknowledgement meaning, follow-up state and notes.
   - Greek, DORA and CRA legal packs now expose maintained reporting-route/form-verification directory entries with route type, official terminology, form-version status, last-checked date, verification state and cautionary notes.
   - These forms and directory entries remain assessment inputs. They do not make the underlying legal mappings, authority routes or official form versions legally correct without qualified review.

4. **Operational workflow sophistication beyond the approved single-user scope is deprecated**
   - The guided workflow covers detection, analysis, coordination, containment, eradication, recovery and learning/closure.
   - Multi-user approval, communication-sending integration, rich legal-anchor correction comparison, atomic multi-event write batches and rollback-specific decision linkage are deprecated rather than pending implementation.

5. **Exercise facilitation remains local and manual within the approved scope**
   - Synthetic fixtures, isolated training mode, banner, watermarked reports, exercise-clock controls, timed inject release and orientation measurement exist.
   - Injects are deliberately facilitator-released. Multi-facilitator control channels and persistent exercise records are deprecated.

6. **Session loss is an accepted product risk, not a solved requirement**
   - CIRN intentionally has no export, backup, import, synchronization, restore or suite-handoff implementation for incident case data.
   - Browser failure, tab closure, device power loss or browser cleanup can destroy the only session copy.
   - Organizations must decide whether this data-minimization/availability tradeoff is acceptable and how any manual external records procedure is governed.

## Positive security/release observations

- No Dexie, IndexedDB or `fake-indexeddb` dependency remains, and runtime source contains no `localStorage` use.
- No `fflate`, export container, package key wrapping, export dialog, import manifest, suite-handoff adapter or PHP/MySQL implementation remains.
- Live case records are not written to persistent browser storage, durable export files, suite handoffs or `/api/`.
- Session-only/plaintext/no-recovery limitations are visible in the splash page, start page, case workspace, settings, threat model and deployment guide.
- The generated application has no analytics and no external runtime URL in the inspected HTML entrypoint.
- `/api/` traffic was blocked and observed to remain unused during the offline e2e journey.
- `tests/storage/sessionOnly.test.ts` is a regression boundary check that fails if the server implementation, client sync module, persistent-vault dependencies, export/import implementation, suite handoffs, `localStorage` use, backend configuration, file import controls or object-URL download implementation are reintroduced.

## Required actions before production release

1. Confirm organizational acceptance of plaintext browser-session state, tab lifetime, crash/session-restore behavior, endpoint-compromise residual risk and intentional unrecoverable session loss.
2. Define and approve any manual external records procedure outside CIRN; do not implement it as hidden application persistence.
3. Re-run dependency audit and static release verification immediately before publication.
4. Obtain qualified legal review of source content, applicability logic, reporting routes and disclaimer text for intended jurisdictions and entity types.
5. Deploy in the documented upload order, purge stale CDN/negative-cache objects, run `npm run verify:deployment` successfully against the production hostname, then run `npm run test:e2e:live` with synthetic data.
