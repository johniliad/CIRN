# CIRN threat model

Assurance posture: client-first guided incident-response software using session-only browser case storage. CIRN is not a long-term incident records system. Live case data entered in the browser is plaintext in the current tab's session state, is not encrypted at rest, survives a reload only within that same tab session, and is discarded when the browser tab session ends. Operators must use encrypted export or an approved external records system before ending the session if retention is required.

Scope: browser application shell, session case state, methodology and legal packs, service-worker cache, encrypted `.cirn` export packages, static hosting/CDN layer, external evidence repositories and authority portals.

Assets: incident facts, decisions, deadlines, evidence metadata, custody references, export passphrases, methodology integrity, responder trust and service availability.

## T01 browser-session disclosure

Attacker: local device user, malware, malicious extension or person accessing the unlocked browser.
Asset: live incident records and metadata.
Boundary: browser rendering and `sessionStorage`/equivalent tab session state.
Abuse path: attacker reads rendered data or browser session state while the tab session exists.
Control: no persistent case database, no cross-tab case availability, explicit session-only warnings and user-controlled erasure.
Residual risk: plaintext session state is not protected from endpoint compromise, screenshots, memory inspection, extensions or a person controlling the browser. Browser crash/session-restore features may extend session lifetime outside application control.
Verification: session storage boundary tests, no IndexedDB/Dexie dependency and session-warning UI review.

## T02 accidental retention beyond the session

Attacker: operator or future implementation mistake.
Asset: confidentiality and data-minimization expectations.
Boundary: browser storage APIs and export files.
Abuse path: implementation silently writes case data to persistent local storage or a remote service.
Control: session-scoped case repository, no server-synchronization implementation, explicit encrypted export as a separate user-managed artifact and e2e blocking of `/api/` traffic during local operation.
Residual risk: exported files inherently retain data after the session and must be governed separately.
Verification: offline e2e test, source inspection and release static checks.

## T03 malicious script or dependency execution

Attacker: compromised dependency, injected content or malicious pack data.
Asset: browser execution integrity and incident confidentiality.
Boundary: application bundle, generated HTML, methodology data and hosting/CDN layer.
Abuse path: executable content enters packs or a third-party script gains access to session data.
Control: data-defined packs, schema validation, executable-key scanning, no analytics/runtime third-party origin in generated entrypoint, strict CSP deployment guidance and digest-verified bundled packs.
Residual risk: supply-chain compromise before build, browser zero-days and hosting-layer script injection cannot be ruled out.
Verification: pack verifier, generated static scan, production dependency audit and CSP deployment review.

## T04 offline cache or hosting-layer modification

Attacker: network intermediary, misconfigured CDN or hostile hosting layer.
Asset: application integrity and availability.
Boundary: HTTPS response transformation, service-worker installation and cache population.
Abuse path: injected HTML/scripts or changed assets alter offline behavior or prevent offline readiness.
Control: TLS, digest verification for controlled offline assets, service-worker install semantics and failure/incomplete states rather than false readiness claims. The HTML entrypoint is handled by the service worker because hosting platforms such as Cloudflare may inject HTML content; it is not represented as a byte-verified custom offline asset.
Residual risk: hostile HTML transformation can still alter what is executed before or during service-worker installation. Disable HTML optimization/injection for the CIRN origin where possible.
Verification: offline e2e incomplete-cache recovery and generated offline-manifest digest verification.

## T05 evidence or report misrepresentation

Attacker: responder relying on metadata beyond its meaning.
Asset: investigation decisions and legal/evidential claims.
Boundary: metadata-only references, reports and exported packages.
Abuse path: user treats a reference as preservation, a hash as proof of lawful collection or a draft report as a regulator-ready submission.
Control: explicit preservation states, chain-of-custody references, uncertainty fields, report provenance and warnings that legal mappings are assessment inputs.
Residual risk: product cannot guarantee admissibility, repository retention or external artifact integrity.
Verification: domain tests, custody invariants and UI copy review.

## T06 export package compromise

Attacker: offline attacker or recipient of a copied `.cirn` package.
Asset: exported incident data.
Boundary: user-managed file storage and passphrase sharing.
Abuse path: weak passphrase, phishing, endpoint malware or uncontrolled package distribution exposes incident data.
Control: PBKDF2-SHA-256 key wrapping, AES-GCM encryption, bounded parsing, redaction profiles and wrong-passphrase/tamper tests.
Residual risk: endpoint compromise or passphrase disclosure defeats package encryption. CIRN cannot control where users store exported files.
Verification: export container tests for wrong passphrase, tampering, path traversal, size and entry-count abuse.

## T07 incorrect regulatory or methodology output

Attacker: misuse, stale pack, incorrect fact entry or overreliance on generated guidance.
Asset: response decisions and regulatory compliance.
Boundary: deterministic rules, assessor-owned applicability answers and legal pack versioning.
Abuse path: incomplete facts or unverified legal mappings are treated as binding conclusions.
Control: three-valued facts, provenance, unresolved mappings, explicit uncertainty, source mapping and human-review wording.
Residual risk: qualified legal and organizational review remains mandatory.
Verification: rules/legal engine fixtures, pack coverage verification and unresolved mapping checks.

## T08 hosting origin exposure

Attacker: unauthorized network client or scanner bypassing the Cloudflare/WAF route.
Asset: static application availability, hosting attack surface and operational secrecy.
Boundary: Apache document root, Cloudflare/WAF forwarding and origin-secret deployment control.
Abuse path: direct origin access bypasses Cloudflare controls, or a disclosed/misconfigured `X-Origin-Secret` allows unintended access.
Control: no server-side incident database or synchronization endpoint exists; optional static-site `.htaccess` origin gate, exact secret matching, Cloudflare header overwrite guidance and direct-access verification.
Residual risk: the origin secret is not per-user authentication and does not protect data already present in a user's browser. Static application files remain intentionally available to anyone permitted through the Cloudflare/WAF route unless separate access control is deployed.
Verification: direct request without the secret returns 403; request with the correct secret reaches static files; Cloudflare/WAF host does not redirect to the main website.

## T09 destructive operation or session loss confusion

Attacker: hurried responder or unauthorized local user.
Asset: availability and integrity of incident records.
Boundary: tab closure, browser cleanup, explicit erasure, export overwrite and device power loss.
Abuse path: user assumes browser-session data is durable or mistakes export/report files for automatically backed-up live records.
Control: prominent session-only notice, session erase action, export prompts and report wording.
Residual risk: browser or operating-system failure can destroy the only session copy before export.
Verification: start/case copy review and reload persistence e2e within the same tab.

## T10 incorrect device or imported time

Attacker: misconfigured device, attacker or honest user entering wrong time.
Asset: legal deadlines, incident chronology and evidence timing.
Boundary: wall clock, timezone parsing, import provenance and calculation engine.
Abuse path: wrong zone, reversed chronology, DST/month arithmetic error or backward clock changes deadlines.
Control: UTC instant storage, original input/zone retention, revisioned anchors, drift warning and conservative uncertainty display.
Residual risk: offline time is not independently certified and legal calendars require review.
Verification: DST, month-end, leap-year, reversed timestamp, ranged awareness and drift fixtures.

## T11 sensitive exposure through shell or telemetry

Attacker: implementer, browser feature or future integration.
Asset: incident confidentiality and privacy.
Boundary: page title, URL, notifications, analytics, logs and suite handoffs.
Abuse path: sensitive incident title/content leaks into navigation metadata, query strings or telemetry endpoints.
Control: no analytics, generic page title, hash routing without incident content, minimized logs and explicit handoff fields.
Residual risk: user-controlled screenshots, clipboard, operating-system backups and browser sync remain outside application control.
Verification: generated-file scan, route/title inspection and no-external-runtime-URL gate.
