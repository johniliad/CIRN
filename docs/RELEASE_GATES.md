# CIRN release-gate report

Date: 2026-11-28
Scope: session-only guided incident-response client, optional collaboration service source and isolated training mode. This report is a verification record, not legal advice and not a production legal review.

## Current product-storage decision

The original encrypted persistent-vault design has been deliberately superseded. Live case data is plaintext browser-session state in the current tab. It is not encrypted at rest, is not stored in IndexedDB and is not silently synchronized. It normally survives a reload in the same tab and is discarded when the browser tab session ends. Encrypted `.cirn` exports remain available as explicit user-managed files. The optional PHP/MySQL API is a separate persistent-data system and must not be used where strict session-only retention is required.

## Gate results

| Gate | Result | Evidence |
| --- | --- | --- |
| Ordered local gate | PASS | `npm run typecheck` and `npm run lint` pass; `npm test` passes 131/131 unit tests in 24 files; pack verification passes 157 actions, 18 baseline rules, 8 scenario playbooks and 6 legal packs; production build succeeds. |
| HTTPS offline e2e | PASS | `npm run test:e2e` passes 3/3 Chromium tests against the locally built HTTPS service. Coverage includes offline-ready installation, incomplete-cache detection and recovery, guided case creation, fact/decision/evidence/communication/containment/recovery/improvement recording, report rendering, encrypted export, reload persistence in the same tab, reload while offline and blocked `/api/` traffic. |
| Generated static inspection | PASS | `npx vite-node scripts/verify-release.ts` passes: 10 static files inspected, controlled offline-manifest digests verified, service worker and hashed application asset present, no external runtime URL in `index.html`, no analytics marker and no plaintext incident-fixture marker. |
| Source/matrix coverage | PASS for machine-verifiable coverage | `npm run verify:packs` passes with digest verification, source mappings, completion outputs, expected baseline/scenario coverage and acyclic dependencies. Unverified legal mappings remain assessment inputs rather than binding conclusions. |
| Dependency vulnerability scan | PARTIAL / DOCUMENTED | Production dependencies were reduced during vault removal and `npm audit --omit=dev` currently reports zero vulnerabilities. Full development-chain advisories through Vitest/vite-plugin-pwa transitive dependencies remain subject to the dependency-age policy. Re-run audit before release. |
| Accessibility | PARTIAL | Playwright verifies semantic headings, labels, step navigation and keyboard focus. A real screen-reader pass has not been performed. |
| Release decision | NOT PRODUCTION-RELEASE-CLEARED | Automated local gates pass, but manual assistive-technology validation, optional-server MySQL runtime verification, organizational browser/session policy review and qualified legal review remain unresolved. |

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

2. **Optional PHP/MySQL service is not runtime-verified**
   - PHP syntax checks pass and zero-dependency health/capability behavior was smoke-tested earlier.
   - MySQL migration, tenant isolation, idempotency, authorization and conflict behavior still require a real PHP/MySQL deployment test.

3. **Optional server uses an origin gate plus service identity, not per-user authentication**
   - `X-Origin-Secret` is only an origin gate. Production use requires an authenticated TLS reverse proxy/identity-aware gateway, rate limiting, secret management, backups and audit review.

4. **Offline update staging remains simplified**
   - Initial offline installation and incomplete-cache recovery are tested.
   - A separate last-known-good cache with atomic update rollback is not implemented.

5. **Operational workflow depth remains single-user and local**
   - The guided workflow now covers detection, analysis, coordination, containment, eradication, recovery and learning/closure.
   - Multi-user approval, communication sending integration, rich legal anchor correction comparison, evidence-picker integration and rollback-specific decision linkage remain future work.

6. **Import is verified but not persisted through merge review**
   - `.cirn` packages can be inspected/decrypted/validated.
   - Importing into a new session or merge-review persistence is intentionally not represented as complete.

7. **Methodology-pack publisher signatures are absent**
   - SHA-256 digest verification and executable-key scanning exist.
   - Trusted publisher signing, key rotation and controlled external pack update distribution do not.

8. **Exercise injects are visible but not automatically inserted**
   - Synthetic fixtures, isolated training mode, banner, watermarked reports and exercise clock controls exist.
   - Timed injects are facilitator-visible but not automatically appended to the case journal.

## Positive security/release observations

- No Dexie, IndexedDB or `fake-indexeddb` runtime/test dependency remains.
- Live case records are not silently written to persistent browser storage or `/api/`.
- Session-only/plaintext limitations are visible in the start page, case workspace, settings, threat model and deployment guide.
- Exported `.cirn` packages are encrypted and bounded; tests cover wrong passphrase, tampering, entry-count/uncompressed-size/path traversal abuse and export/restore behavior.
- The generated application has no analytics and no external runtime URL in the inspected HTML entrypoint.
- `/api/` traffic was blocked and observed to remain unused during the offline e2e journey.

## Required actions before production release

1. Perform a real keyboard plus screen-reader pass with supported assistive technology and record browser/reader versions.
2. Confirm organizational acceptance of plaintext browser-session state, tab lifetime, crash/session-restore behavior and endpoint-compromise residual risk.
3. Decide whether the optional persistent PHP/MySQL API is prohibited, disabled or separately approved; if approved, run full PHP 8.3/MySQL 8 migration, tenant isolation, idempotency, conflict and authorization tests.
4. Put any optional server behind a correctly configured authenticated TLS reverse proxy; add and verify rate limiting and deployment-specific secret management.
5. Re-run dependency audit and static release verification immediately before publication.
6. Obtain qualified legal review of source content, applicability logic, reporting routes and disclaimer text for intended jurisdictions and entity types.
