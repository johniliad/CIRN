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
| HTTPS offline e2e | PASS | `npm run test:e2e` passes 14/14 Chromium tests against the locally built HTTPS service. Coverage includes offline-ready installation, incomplete-cache detection and recovery, stress-first orientation, persistent journey/orientation summary, activation-state/response-area separation with direct declaration, embedded adaptive assessment questions with plan-impact feedback, one prioritized current/next action, explicit start/progress/completion states, direct already-completed recording, rapid and bulk prior-work recording, blocker visibility, operational panels, service acceptance gates, report preview/edit behavior, catch-all route recovery, About/product-attribution metadata and navigation, narrow-mobile workflow usability, methodology traceability, offline reload/report behavior, isolated synthetic training with timed injects, absence of export controls and blocked `/api/` traffic. |
| Generated static inspection | PASS | `npx vite-node scripts/verify-release.ts` passes: 27 static files inspected, 20 controlled offline-manifest digests verified, service worker and hashed application asset present, no external runtime URL in `index.html`, no analytics marker, no plaintext incident-fixture marker and no removed export/handoff implementation markers. |
| Schema verification | PASS | `npm run verify:schemas` verifies 19 generated JSON Schema 2020-12 documents. The removed import-manifest schema is no longer generated or present. |
| Source/matrix coverage | PASS for machine-verifiable coverage | `npm run verify:packs` passes with digest verification, source mappings, completion outputs, expected baseline/scenario coverage and acyclic dependencies. Unverified legal mappings remain assessment inputs rather than binding conclusions. |
| Dependency vulnerability scan | PASS | `npm audit` reports zero vulnerabilities after upgrading Vitest/vite-node and constraining the vulnerable transitive `glob` version used through `vite-plugin-pwa`/`workbox-build`. Production dependencies remain free of known vulnerabilities; re-run audit immediately before release because dependency advisories change. |
| Accessibility | PARTIAL | Playwright verifies semantic headings, labels, step navigation and keyboard focus. A real screen-reader pass has not been performed. |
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
   - Automated keyboard/semantic checks pass, but they cannot substitute for a real screen-reader review.

2. **Offline update staging remains simplified**
   - Initial offline installation and incomplete-cache recovery are tested.
   - A separate last-known-good cache with atomic update rollback is not implemented.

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

1. Perform a real keyboard plus screen-reader pass with supported assistive technology and record browser/reader versions.
2. Confirm organizational acceptance of plaintext browser-session state, tab lifetime, crash/session-restore behavior, endpoint-compromise residual risk and intentional unrecoverable session loss.
3. Define and approve any manual external records procedure outside CIRN; do not implement it as hidden application persistence.
4. Re-run dependency audit and static release verification immediately before publication.
5. Obtain qualified legal review of source content, applicability logic, reporting routes and disclaimer text for intended jurisdictions and entity types.
