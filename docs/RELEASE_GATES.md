# CIRN release-gate report

Date: 2026-11-30
Scope: strictly session-only guided incident-response static client and isolated training mode. This report is a verification record, not legal advice and not a production legal review.

## Current product-storage decision

The original encrypted persistent-vault design has been deliberately superseded. Live case data is plaintext browser-session state in the current tab. It is not encrypted at rest, is not stored in IndexedDB and is not synchronized. It normally survives a reload in the same tab and is discarded when the browser tab session ends.

CIRN includes **no** PHP/MySQL API, server database, client synchronization implementation, encrypted `.cirn` package export/import, backup, restore or suite-handoff implementation for incident case data. The markdown report is rendered only in the browser session. Once the tab session ends, CIRN cannot recover the incident. Manual copying or external records systems are outside the application boundary and must be governed organizationally.

## Gate results

| Gate | Result | Evidence |
| --- | --- | --- |
| Ordered local gate | PASS | `npm run typecheck` and `npm run lint` pass; `npm test` passes 139/139 unit tests in 24 files; pack verification passes 157 actions, 22 baseline rules, 8 scenario playbooks and 6 legal packs; production build succeeds. |
| HTTPS offline e2e | PASS | `npm run test:e2e` passes 24/24 Chromium tests against the locally built HTTPS service. Coverage includes offline-ready installation, incomplete-cache detection and recovery, stress-first orientation, persistent journey/orientation summary, activation-state/response-area separation with direct declaration, embedded adaptive assessment questions with plan-impact feedback, one prioritized current/next action, explicit start/progress/completion states, direct already-completed recording, rapid and bulk prior-work recording, blocker visibility, operational panels, service acceptance gates, report preview/edit behavior, catch-all route recovery, About/product-attribution metadata and navigation, global Methodology page content/navigation including the baseline rule catalogue, enriched product disclaimer, narrow-mobile workflow usability, methodology traceability, service-worker update prompt/defer/reload behavior, controlled offline-update staging/offline-activation/rejection/rollback behavior, offline reload/report behavior, desktop and mobile production-build smoke paths, isolated synthetic training with timed injects, absence of export controls and blocked `/api/` traffic. |
| Generated static inspection | PASS | `npx vite-node scripts/verify-release.ts` passes: 34 static files inspected, 29 controlled offline-manifest digests verified, service worker and hashed application asset present, no external runtime URL in `index.html`, no analytics marker, no plaintext incident-fixture marker and no removed export/handoff implementation markers. |
| Schema verification | PASS | `npm run verify:schemas` verifies 19 generated JSON Schema 2020-12 documents. The removed import-manifest schema is no longer generated or present. |
| Source/matrix coverage | PASS for machine-verifiable coverage | `npm run verify:packs` passes with digest verification, source mappings, completion outputs, expected baseline/scenario coverage and acyclic dependencies. Unverified legal mappings remain assessment inputs rather than binding conclusions. |
| Dependency vulnerability scan | PASS | `npm audit` reports zero vulnerabilities after upgrading Vitest/vite-node and constraining the vulnerable transitive `glob` version used through `vite-plugin-pwa`/`workbox-build`. Production dependencies remain free of known vulnerabilities; re-run audit immediately before release because dependency advisories change. |
| Accessibility | PARTIAL | Playwright verifies semantic headings, labels, answer-group naming/state, current-view state, skip control and route-focus management. A Narrator-active keyboard pass was performed against the production build using Windows Narrator file version 10.0.26100.8972; focus order, skip-to-main operation, route-focus behavior, operable controls and exposed accessibility-tree names/states were reviewed. Speech-output quality was not independently recorded, so full screen-reader validation remains limited. |
| Release decision | NOT PRODUCTION-RELEASE-CLEARED | Automated local gates pass, but manual assistive-technology validation, organizational browser/session policy review and qualified legal review remain unresolved. |

## Offline-setup defect diagnosis and correction

The deployed `Offline setup failed` state was consistent with byte-level verification of `index.html` failing after Cloudflare/hosting-layer HTML modification. Cloudflare injected an additional script reference into the HTML response, so the bytes no longer matched the locally generated SHA-256 manifest entry.

Correction implemented:

- `index.html` is no longer included in the custom byte-verified offline asset manifest.
- The HTML entrypoint is handled by the service worker's normal precache/navigation behavior.
- Controlled JavaScript, CSS, icon, web-manifest, registration and service-worker assets remain digest-verified in `offline-manifest.json`.
- Deployment guidance now instructs operators to disable CDN HTML rewriting/optimization where possible because hostile or unexpected HTML transformation can still affect execution before service-worker control.

## Material unresolved or partially resolved requirements

1. **Manual screen-reader validation**
   - Automated keyboard/semantic checks pass and a Narrator-active keyboard/accessibility-tree pass found no remaining keyboard trap or unnamed answer-group defect. Speech-output quality still requires independent review with a fully supported screen-reader/browser combination.

2. **Offline update staging and rollback are implemented with a defined boundary**
   - Controlled offline assets are staged separately, SHA-256-verified and never overwritten in place during update download.
   - Activation is user-initiated through the service-worker update prompt; regression coverage includes fully offline activation from a verified staged bundle and digest-corrupted update rejection.
   - Before activation, the previous complete controlled bundle is copied into a last-known-good backup cache. Interrupted or failed activation is automatically rolled back where a verified backup exists.
   - Settings exposes current, staged and backup controlled-cache states and a controlled-bundle backup restoration control.
   - Boundary: this rollback protects CIRN's controlled offline asset bundle. Browser service-worker installation is already atomic for the application shell: a failed install does not take control. CIRN does not claim automatic rollback of a successfully activated but logically defective application version.

3. **Operational workflow depth remains single-user and local**
   - The guided workflow now covers detection, analysis, coordination, containment, eradication, recovery and learning/closure.
   - Multi-user approval, communication sending integration, rich legal anchor correction comparison, atomic multi-event write batches and rollback-specific decision linkage remain future work. The guided workflow now includes roles/handover, communications lifecycle, evidence custody, regulatory triage, parallel workstreams, recovery acceptance and closure/learning gates.

4. **Methodology-pack publisher signatures are absent**
   - SHA-256 digest verification and executable-key scanning exist.
   - Trusted publisher signing, key rotation and controlled external pack update distribution do not.

5. **Exercise facilitation remains local and manual**
   - Synthetic fixtures, isolated training mode, banner, watermarked reports, exercise-clock controls, timed inject release and orientation measurement exist.
   - Injects are deliberately facilitator-released rather than auto-injected; there is no multi-facilitator control channel or persistent exercise record.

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

1. Complete independent screen-reader speech-output validation with supported browser/reader combinations and record those versions; the Narrator-active keyboard/accessibility-tree pass is already recorded above.
2. Confirm organizational acceptance of plaintext browser-session state, tab lifetime, crash/session-restore behavior, endpoint-compromise residual risk and intentional unrecoverable session loss.
3. Define and approve any manual external records procedure outside CIRN; do not implement it as hidden application persistence.
4. Re-run dependency audit and static release verification immediately before publication.
5. Obtain qualified legal review of source content, applicability logic, reporting routes and disclaimer text for intended jurisdictions and entity types.
