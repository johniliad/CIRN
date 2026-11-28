# CIRN deployment guide

This guide is the deployment-control baseline for reviewing CIRN before operational use.
It is not a claim that the current milestone is production-ready.
Organization-specific legal, evidence, retention, contact, browser and backup choices remain mandatory deployment decisions.

## HTTPS origin and hosting

- Serve CIRN from a dedicated HTTPS origin controlled by the deploying organization or trusted suite operator.
- Use a subpath only through an explicit `CIRN_BASE_PATH` build setting; hash routing avoids mandatory rewrite rules.
- Do not host live incident use on a shared demonstration origin without a sensitivity and device-policy review.
- Set a strict Content Security Policy with no inline scripts, no third-party runtime origins and restrictive object/base/frame directives.
- Use restrictive Permissions-Policy, frame protection, content-type and referrer controls appropriate to the hosting platform.
- Do not place incident titles, sensitive identifiers, tokens or case content in URLs, page titles, access logs or analytics.
- Disable analytics and external fonts, charts, geolocation, license checks and remote rule fetches in the critical path.

## Browser support and device policy

- Use a current browser with Web Crypto, IndexedDB, service workers, secure random UUIDs and modern JavaScript support.
- The organization must approve device patching, browser extensions, screen locking, backup handling and incident-response access.
- Private browsing, kiosk deletion policies or aggressive cleanup tools may erase local records and must be identified before use.
- Encryption at rest does not protect data while the vault is unlocked in a compromised browser.
- Browser sync, screenshots, clipboard content and operating-system backups are outside CIRN control and require policy decisions.
- A public demonstration must default to synthetic data and must not reuse live incident passphrases or exports.

## First offline download

- First use requires connectivity long enough to download and validate the application shell and bundled methodology packs.
- The offline-ready state appears only after manifest validation, service-worker activation/control, synthetic offline lookup and storage capability checks.
- A first visit interrupted before that gate remains incomplete and must retry; it must not display an offline-ready claim.
- Subsequent startup uses the last complete compatible cache while updates are downloaded into a separate staging cache.
- A user-visible update preview or safe restart activates a validated update; incompatible schema migration is not activated mid-incident.
- The previous complete release remains available until the new release has passed validation.

## Lost passphrase and access expectations

- CIRN does not promise recovery of a forgotten local vault passphrase.
- The passphrase unlocks a local vault; it is not an authenticated corporate identity or multiuser authorization model.
- Organizations must plan custodianship, responder continuity and export restore ownership before relying on local-only operation.
- Memory-only emergency workspaces are volatile and must be visibly labeled until an encrypted export is created.
- Autolock reduces casual access but does not stop a determined attacker controlling the unlocked browser.

## Exports, backups and restore rehearsal

- Live incident exports are encrypted by default using a separate package passphrase or one-time high-entropy key.
- An exported human-readable report is not a restore-capable incident backup.
- The organization chooses storage location, access control, retention and restore-test cadence for `.cirn` packages.
- Restore testing must validate package structure and decryption in a staging path without overwriting the live vault.
- Material incident changes should trigger an encrypted checkpoint export according to the organization procedure.
- Redacted exports preserve provenance and must be previewed before distribution.

## Browser storage eviction and quota

- CIRN requests durable storage where supported but displays denial or unsupported status honestly.
- Browser quota pressure, site-data deletion, device cleanup and private browsing can destroy local records.
- Storage status must be visible in settings with a clear warning that local browser storage is not a guaranteed backup.
- Evidence originals belong in approved repositories; CIRN metadata references are not preservation by themselves.
- Evidence repository permissions, retention, legal holds and backup controls remain outside the baseline application.

## Source and methodology updates

- Application binaries, operational content, legal packs and organization policy are independently versioned.
- If signing infrastructure is unavailable, external pack updates are disabled and packs ship only through reviewed application releases.
- Pack activation requires schema validation, digest/signature verification where enabled, source mapping validation and human review.
- Existing cases retain their original methodology version until a reviewed upgrade shows changed recommendations and clock effects.
- Superseded legal profiles produce warnings; they never silently rewrite prior deadlines or decisions.

## Optional server opt-in

- The PHP/MySQL collaboration service is independent and is enabled only after all local release gates pass.
- Local creation, triage, recommendations, evidence metadata, clocks, reports and export must continue when the server is unavailable.
- A local case is promoted to shared mode only by explicit user action; no silent upload occurs.
- Server deployment requires TLS, an origin-secret gate, tenant/case authorization, secure cookies or token controls where user identity is added, rate limiting, backups and audit review.
- `server-optional/public/.htaccess` denies API and PHP front-controller requests unless `X-Origin-Secret` matches the configured secret. Static client files remain publicly loadable when both are deployed in the same document root. Replace the `XXXXX` placeholder with a long random value and send that value only from the trusted reverse proxy or client gateway. The origin secret is not per-user authentication.
- The current PHP service authorizes operations through the configured `CIRN_SERVICE_USER_ID` service identity. Do not expose the service as a multiuser product until real per-user authentication is added and verified.
- Server access logs must not contain incident data or hashed personal identifiers treated as pseudonymous-safe by default.
- The server cannot honestly attest to local event times before receipt; local and received times remain separate.

## Optional server shared-hosting layout

The optional API front controller is zero-dependency PHP and does not require Composer, Slim or a `vendor/` directory. For simple Apache/PHP shared hosting, copy these into the site document root:

- `server-optional/public/index.php`
- `server-optional/public/.htaccess`
- the complete `server-optional/src/` directory

The resulting document root should contain `index.php`, `.htaccess` and `src/` alongside the static client files copied from `dist/` (`index.html`, `assets/`, `sw.js` and related files). `index.html` and `index.php` can coexist; Apache normally serves `index.html` for `/`, while `/api/` requests are rewritten to `index.php`. Alternatively, keep `src/` outside the web root and set `CIRN_SERVER_ROOT` to the parent server-optional directory. Configure `CIRN_MYSQL_DSN`, `CIRN_MYSQL_USER`, `CIRN_MYSQL_PASSWORD`, optionally `CIRN_SERVICE_USER_ID`, and replace the `.htaccess` `XXXXX` origin-secret placeholder before use. Verify `/api/v1/health` before enabling sync.

## Production legal and organizational configuration

- Validate entity/sector applicability, competent authorities, reporting channels and current forms before real use.
- Configure severity policy, authority limits, evidence repositories, retention schedules, holiday calendars and official contacts.
- Review licensed standards mappings before enabling any clause-level ISO claim.
- Incomplete legal mappings remain visible as assessment worksheets rather than definitive compliance results.
- Document unresolved requirements by exact specification section before any operational release.

## Deployment verification checklist

- Confirm the exact release digest, dependency lockfile and methodology pack digests before publication.
- Inspect generated static files for external runtime URLs and embedded plaintext incident fixtures.
- Verify HTTPS, CSP, permissions policy, frame controls, content-type protection and referrer behavior using deployment tests.
- Complete a first-download offline rehearsal, close network access, reload, create synthetic records and export them.
- Verify that blocked `/api/` traffic does not prevent local case work after the offline-ready gate.
- Test browser storage denial and quota-warning paths using supported browser tooling.
- Test forgotten-passphrase behavior and confirm that no recovery backdoor is implied.
- Run an import restore test in a staging vault and record the reviewer, date and result.
- Exercise keyboard-only and screen-reader journeys for start, dashboard, actions, legal, evidence and export.
- Record all exceptions, affected users and rollback instructions in the release approval.

## Operational continuity expectations

- Maintain an offline printable contact sheet with minimum necessary personal data.
- Keep trusted out-of-band coordination routes independent of potentially compromised email or chat.
- Define who can authorize emergency deviations, evidence tradeoffs, service reconnection and closure exceptions.
- Preserve original awareness and submission evidence even when later assessments correct earlier assumptions.
- Treat browser reminders as local conveniences, not guaranteed closed-browser notifications.
- Rehearse handover, export restore, offline startup and evidence-repository access before dependence during a crisis.

## Release-control statement

A deployment may proceed only when the accountable reviewer accepts the residual risks in `THREAT_MODEL.md`, validates the organization choices in this guide and confirms that unverified legal content remains labeled `ASSESSMENT_REQUIRED`.
