# CIRN threat model

Assurance posture: client-first operational software with encrypted local records and optional collaboration.
The model distinguishes controls implemented in CIRN from organizational device, identity, evidence-repository and legal controls.
No control below is represented as proving court admissibility, immutable audit or compromise-resistant operation in an unlocked hostile browser.
Verification tests are acceptance obligations, not claims that the tests have already passed in this checkpoint.
Residual risks must be shown to deployers rather than hidden behind compliance badges.

## Scope and assets

- Assets: incident facts, decisions, deadlines, evidence metadata, custody records, passphrases/keys, methodology integrity and responder trust.
- Boundaries: browser rendering, IndexedDB, service-worker cache, portable package, optional API, server database, external evidence repository and authority portals.
- Adversaries: lost-device finder, malicious same-origin script, hostile import author, poisoned pack publisher, account thief, cross-tenant user and honest but hurried responder.
- Safety principle: stopping severe ongoing harm may take precedence over preservation, but the deviation must be recorded and reviewed.

## T01 encrypted local storage at rest

Attacker: lost or shared device user.
Asset: live incident records and local vault metadata.
Boundary: browser profile, device storage and exported backups.
Abuse path: attacker obtains device or copied browser profile and reads IndexedDB bytes.
Control: random vault key, passphrase wrapping, per-record AES-GCM, minimized cleartext indexes and autolock.
Residual risk: passphrase compromise, unlocked browser use and device forensic access beyond product control.
Verification test: wrong-passphrase test, ciphertext inspection and tamper-detection unit tests.

## T02 unlocked compromised browser

Attacker: malicious extension, injected script or local attacker.
Asset: decrypted case views, memory keys and user interactions.
Boundary: same-origin execution context and browser process boundary.
Abuse path: attacker executes script while vault is unlocked or observes rendered sensitive content.
Control: strict CSP, no third-party runtime, escaped rendering, autolock and deployment device policy.
Residual risk: browser compromise cannot be fully mitigated by a web application.
Verification test: CSP static inspection, XSS payload rendering tests and security-header deployment check.

## T03 malicious incident text and markdown

Attacker: untrusted reporter, imported case or copied operational notes.
Asset: UI integrity, responder attention and exported reports.
Boundary: text input crossing into HTML, CSV, print and portable package renderers.
Abuse path: attacker embeds markup, links, formula cells or deceptive text to execute or mislead.
Control: plain-text rendering, sanitized Markdown, escaped HTML, CSV formula escaping and no user-authored script execution.
Residual risk: content can still be socially misleading even when technically safe.
Verification test: unit fixtures for script-like input, CSV formulas and rendered HTML escaping.

## T04 poisoned methodology pack

Attacker: untrusted update publisher or compromised distribution channel.
Asset: recommendation integrity, legal clock content and source mappings.
Boundary: pack supply chain before local validation and activation.
Abuse path: attacker adds executable keys, invented law, malicious links or semantically false rules.
Control: schema validation, forbidden executable keys, source IDs, digest/signature policy and human-reviewed activation.
Residual risk: if signing infrastructure is unavailable, external pack updates remain disabled.
Verification test: pack verification tests reject executable keys, missing sources, invalid dates and unsupported schema.

## T05 hostile import package

Attacker: attacker who convinces a responder to import a crafted `.cirn` file.
Asset: parser memory, vault integrity, provenance and incident history.
Boundary: file input, decompression/parsing and staging transaction boundary.
Abuse path: zip bomb, path traversal, oversized entries, malformed JSON, unknown future schema or provenance spoofing.
Control: byte/entry limits before parsing, staging validation, encrypted container checks, atomic commit and merge review.
Residual risk: user may still choose to import misleading content after warnings.
Verification test: import bounds, malformed JSON, unsupported schema, tamper and merge-review tests.

## T06 browser storage eviction or private-mode loss

Attacker: browser storage manager, user action or device policy.
Asset: local encrypted incident availability.
Boundary: IndexedDB persistence and operating-system storage pressure.
Abuse path: records are evicted, site data is cleared or private browsing discards state despite user expectation.
Control: durable-storage request, quota display, explicit warnings and encrypted export reminders after material changes.
Residual risk: browser storage is never represented as guaranteed backup.
Verification test: storage capability test, eviction warning copy review and restore rehearsal journey.

## T07 stolen export package

Attacker: person who obtains an exported incident package.
Asset: confidentiality of the portable case copy.
Boundary: export file after it leaves browser storage.
Abuse path: attacker attempts offline passphrase guessing or uses a weak/shared passphrase.
Control: separate export passphrase or high-entropy one-time key, versioned KDF parameters and encrypted package.
Residual risk: endpoint malware or passphrase disclosure can defeat package encryption.
Verification test: wrong-passphrase failure, KDF parameter test and no vault-passphrase reuse assertion.
## T08 optional server cross-tenant access

Attacker: authenticated user or compromised tenant account in shared mode.
Asset: shared case confidentiality, integrity and authorization.
Boundary: server API, database tenant boundary and object permissions.
Abuse path: user manipulates case ID, tenant context or sync cursor to read or append outside scope.
Control: server-side authentication, per-tenant/case authorization, parameterized SQL and audit logging.
Residual risk: server administrators and database backups require organizational controls outside the browser app.
Verification test: authorization denial, prepared-query and cross-tenant integration tests.

## T09 optional account takeover

Attacker: credential thief or session hijacker in shared mode.
Asset: shared workspace actions and case metadata.
Boundary: authentication/session boundary and server account recovery.
Abuse path: attacker uses stolen credentials or cookies to append events or inspect accessible cases.
Control: secure cookies/TLS, rate limiting, server-side permissions, audit events and organizational MFA policy.
Residual risk: CIRN baseline does not implement local accounts; shared identity strength is deployment-specific.
Verification test: session configuration review, rate-limit tests and unauthorized-append fixtures.

## T10 sync conflict and rollback

Attacker: offline users, malicious client or failing network.
Asset: revision integrity, awareness times, legal outcomes and custody history.
Boundary: client outbox, server revision boundary and merge review workflow.
Abuse path: last-write-wins overwrites awareness, legal, custody or approval facts; duplicate retry creates false events.
Control: event IDs, expected revisions, idempotency keys, conflict detection and explicit client resolution.
Residual risk: server cannot attest to pre-receipt local event time; local and received times remain separate.
Verification test: duplicate idempotency, simultaneous edit, offline retry and legal-time conflict tests.

## T11 incorrect device or imported clock

Attacker: misconfigured device, attacker or honest user entering wrong time.
Asset: legal deadlines, incident chronology and evidence timing.
Boundary: wall clock, timezone parsing, import provenance and calculation engine.
Abuse path: wrong zone, reversed chronology, DST/month arithmetic error or backward clock changes deadlines.
Control: UTC instant storage, original input/zone retention, revisioned anchors, drift warning and conservative uncertainty display.
Residual risk: offline time is not independently certified and legal calendars require review.
Verification test: DST, month-end, leap-year, reversed timestamp, ranged awareness and drift fixtures.

## T12 destructive local operation confusion

Attacker: hurried responder or unauthorized local user.
Asset: availability and integrity of local incident records.
Boundary: browser UI for deletion, archive, export overwrite or vault reset.
Abuse path: user mistakes archive/delete/export actions or misunderstands memory-only volatility.
Control: explicit mode labels, destructive confirmation, archive-not-delete semantics and recovery/export prompts.
Residual risk: a person controlling the browser can still deliberately destroy local data.
Verification test: keyboard-accessible confirmation tests and copy review for irreversible actions.

## T13 misleading evidence assurance

Attacker: responder relying on metadata or hash fields beyond their meaning.
Asset: investigation decisions and legal/evidential claims.
Boundary: metadata-only reference boundary and local hash-chain interpretation.
Abuse path: user treats a URL as preservation, a hash as truth/lawful collection or a local chain as immutable proof.
Control: explicit preservation states, integrity limitation text, custody provenance and external verification fields.
Residual risk: product cannot guarantee admissibility, repository retention or external artifact integrity.
Verification test: UI copy test, NOT_COMPUTED digest invariant and custody register fixture.

## T14 accidental sensitive exposure in shell or telemetry

Attacker: implementer, browser feature or future integration.
Asset: incident confidentiality and privacy.
Boundary: page title, URL, notifications, analytics, logs and suite handoffs.
Abuse path: sensitive incident title/content leaks into navigation metadata, query strings or telemetry endpoints.
Control: no analytics, generic page title, hash routing without incident content, minimized logs and explicit handoff fields.
Residual risk: user-controlled screenshots, clipboard and browser sync remain outside application control.
Verification test: generated-file scan, route/title inspection and no-external-runtime-URL gate.
