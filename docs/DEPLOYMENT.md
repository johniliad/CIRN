# CIRN deployment guide

This guide is the deployment-control baseline for reviewing CIRN before operational use. It is not legal advice and not a claim that every release gate is closed.

## Current data-retention model

CIRN now uses a **session-only** live-case store:

- Case data is plaintext browser-session state, not an encrypted local vault.
- Data is not stored in IndexedDB, and the client contains no server-synchronization implementation.
- CIRN provides no built-in export, import, backup, synchronization, restore or suite-handoff mechanism for incident case data.
- Data normally survives a page reload in the same browser tab.
- Closing the tab/browser ends access to the data; browser session-restore behavior is outside CIRN control.
- New tabs cannot open an existing session incident because browser session state is tab-scoped.
- Once the tab session ends, CIRN cannot recover the case. Any external retention must be a separate, manual organizational process outside the application.
- No PHP/MySQL collaboration service or client synchronization implementation is included in this product configuration.

## HTTPS origin and hosting

- Serve CIRN from a dedicated HTTPS origin controlled by the deploying organization or trusted suite operator.
- The default build uses relative asset URLs so the same static output can be served from a domain root or a subdirectory. Set `CIRN_BASE_PATH` only when a fixed absolute base path is required.
- Before troubleshooting the browser cache, verify that the intended host serves the application directly: `curl -I https://HOST/index.html` must return `200`, not a redirect to another host. A redirect prevents the old service worker and application assets from updating correctly.
- Hash routing avoids mandatory rewrite rules.
- Set a strict Content Security Policy with no inline scripts, no third-party runtime origins and restrictive object/base/frame directives.
- Use restrictive Permissions-Policy, frame protection, content-type and referrer controls appropriate to the hosting platform.
- Do not place incident titles, sensitive identifiers, tokens or case content in URLs, page titles, access logs or analytics.
- Disable analytics, external fonts, HTML optimization/injection and third-party runtime resources for the CIRN origin. Cloudflare-style HTML rewriting can alter the entrypoint before service-worker installation.

## Host-based subdomain mapping on shared Apache hosting

First determine whether a real cPanel subdomain/virtual host already exists. On the observed `cirn.iliadis.net` deployment, the origin certificate and Apache behavior indicate that one does exist. In that case do **not** use a parent-directory host-to-directory mapping workaround. Instead remove the redirect that is currently sending the CIRN hostnames to `www.iliadis.net`:

1. In cPanel, open **Domains → Redirects** and delete any redirect whose source is `cirn.iliadis.net` or `www.cirn.iliadis.net` and whose target is `www.iliadis.net`.
2. Inspect `/home/iliadis/public_html/cirn.iliadis.net/.htaccess`. Remove any block that matches `%{HTTP_HOST}` against `cirn.iliadis.net` or `www.cirn.iliadis.net` and has a `RewriteRule` target beginning with `https://www.iliadis.net`. cPanel-created redirects are commonly appended to `.htaccess`.
3. Inspect `/home/iliadis/public_html/.htaccess`. If it contains a generic rule redirecting every non-`www` host to `https://www.iliadis.net/`, place this exception **before** that rule:

```apache
# CIRN is an independent hostname, not a non-www variant of iliadis.net.
RewriteCond %{HTTP_HOST} ^(?:www\.)?cirn\.iliadis\.net$ [NC]
RewriteRule ^ - [L]
```

This exception only prevents later parent-directory rewrite rules from redirecting CIRN. It does not remove a cPanel redirect stored in the CIRN directory itself; that redirect must still be deleted as described above.

The CIRN directory `.htaccess` should initially contain only:

```apache
DirectoryIndex index.html
```

After the hostname serves the static client correctly, replace or combine that file with `deployment/cloudflare-origin-gate.htaccess` if origin-secret protection is desired.

If no real cPanel subdomain/virtual host exists, the fallback is to create one in cPanel with document root `/home/iliadis/public_html/cirn.iliadis.net`. A parent `.htaccess` host-to-directory rewrite is a last-resort compatibility workaround only, because it is fragile when combined with existing canonical redirect rules and cPanel-generated configuration.

A correct Apache result can be tested while bypassing Cloudflare/WAF:

```bash
curl -k -I --resolve cirn.iliadis.net:443:142.132.252.40 https://cirn.iliadis.net/index.html
```

Before the origin-secret gate is enabled, this should return `200 OK` and must not contain `Location: https://www.iliadis.net/...`. After the origin-secret gate is enabled, the same direct request should instead return `403 Forbidden`; browser access must then be tested through the Cloudflare/WAF hostname.

## Browser support and device policy

- Use a current browser with Web Crypto, `sessionStorage`, service workers, Cache Storage, secure random UUIDs and modern JavaScript support.
- The organization must approve device patching, browser extensions, screen locking, screenshots, clipboard use, backup handling and incident-response access.
- Private browsing, kiosk deletion policies, browser crash behavior or aggressive cleanup tools may erase session records and must be identified before use.
- Plaintext session state is not protected against a compromised browser or device.
- A public demonstration must use synthetic/training data only.

## Build

Use Node 22 and npm 10+:

```bash
npm ci
npm run build
```

The static output is written to `dist/`. Upload the **contents** of `dist/`, not the `dist` directory itself.

### Methodology-pack signing key

Bundled methodology packs are verified with a SHA-256 manifest digest and an Ed25519 publisher signature. The trusted public keys are committed in `src/packs/trusted-publishers.json`; the private signing key must remain outside the repository and must never be committed.

When methodology content changes:

1. regenerate or reconcile the pack manifest digest;
2. sign it with `npm run sign:packs -- --key-file /secure/path/outside/repo/private.pem`;
3. run `npm run verify:packs` before building.

To rotate a publisher key, generate the new key outside the repository with `npm run generate:pack-signing-key -- --output-dir /secure/path/outside/repo --key-id cirn-pack-ed25519-YYYY-MM`, add the new public key to the trust store as active, mark the prior key retired with an appropriate `validUntil`, sign with the new key and verify. External pack-update distribution is outside the approved product scope; methodology updates ship only inside reviewed application releases.

For a stronger verification pass:

```bash
npm run release:check
```

## Deployment order, CDN cache control and verification

The observed Cloudflare deployment incident established these operational rules:

- Changing a Cloudflare cache rule does **not** remove objects already stored in the edge cache.
- A stale cached `sw.js` prevents an existing browser from discovering that a new service worker exists.
- Cloudflare can cache temporary `404` responses produced while files are being uploaded one by one. Such negative caches must be purged explicitly.
- A cache-bypassing query probe can prove that the origin is correct while the normal public URL remains stale. That is a CDN/cache problem, not a browser defect.
- First offline installation can generate a burst of static-file requests. Cloudflare rate limiting that returns `429` for these requests can prevent offline readiness.
- HTML rewriting or injection can alter the entrypoint before service-worker control and must remain disabled for CIRN.

### Required cache policy

These deployment-control files must not be served from a shared edge cache and must be revalidated every time:

```text
/index.html
/sw.js
/offline-manifest.json
/manifest.webmanifest
/splash.html
```

They should carry:

```text
Cache-Control: no-cache, no-store, must-revalidate
```

Fingerprinted `/assets/*` files and the fingerprinted `workbox-*.js` runtime may use long-lived immutable caching because their filenames change when their content changes. Unversioned images/icons should remain revalidatable unless their filenames are fingerprinted.

Use `deployment/cache-control.htaccess` as the Apache cache-control template. If the origin gate is also used, merge it with `deployment/cloudflare-origin-gate.htaccess` rather than blindly overwriting one with the other.

Cloudflare must additionally bypass edge cache for the deployment-control files. A broad temporary rule such as “hostname equals `cirn.iliadis.net` → bypass cache” is acceptable while deployment behavior is being stabilized. A narrower long-term rule must at least match the control files above. Purge existing objects after changing the rule; the rule alone does not purge them.

### Upload order

Generate the current ordered upload plan and Cloudflare purge checklist after building:

```bash
npm run prepare:deployment
```

This writes:

```text
deployment/upload-plan.txt
deployment/cloudflare-purge-checklist.txt
```

These files are generated deployment artifacts and are intentionally ignored by git because their hashes change with each build.

Upload the contents of `dist/` in the order in `deployment/upload-plan.txt`:

1. fingerprinted `/assets/*` files;
2. icons/images and other static assets;
3. `workbox-*.js`;
4. `offline-manifest.json`;
5. `sw.js`;
6. `index.html` last.

Never upload `index.html` first. If a CDN or browser observes the new entrypoint before its hashed dependencies exist, temporary `404` responses may be cached.

### Automated deployment verification

After upload and CDN purge, run:

```bash
npm run verify:deployment
```

For a non-default host:

```bash
npm run verify:deployment -- --base-url https://example-host.example/
```

The verifier compares the remote deployment byte-for-byte with the local verified `dist/` output and checks:

- canonical host and canonical/`og:url` metadata;
- service-worker freshness;
- exact deployed content hashes;
- cached negative `404`/`410` responses;
- stale CDN objects by comparing normal and cache-bypassed probes;
- content types;
- required no-cache/no-store policy for deployment-control files;
- local upload ordering and the index/service-worker dependency graph;
- Cloudflare `429` rate-limiting behavior during static-file probes.

A failed verifier result means the deployment is not yet a faithful copy of the verified build. Complete the upload first, then purge; purging cannot fix files missing at the origin.

### Cloudflare purge automation

Preferred manual remediation after a deployment problem is **Purge Everything** for the CIRN hostname/zone.

The repository also includes an optional API helper. It requires `CLOUDFLARE_ZONE_ID` and `CLOUDFLARE_API_TOKEN` in the environment and refuses to run without `--yes`:

```bash
npm run purge:cloudflare -- --purge-everything --yes
```

Or selectively purge the generated checklist:

```bash
npm run purge:cloudflare -- --files deployment/cloudflare-purge-checklist.txt --yes
```

The token must never be committed or pasted into documentation. The helper is not run by the release gate because cache purging is an explicit production operation.

### Production-host browser smoke test

After `npm run verify:deployment` passes, run the browser smoke test against the real hostname:

```bash
npm run test:e2e:live
```

This uses `https://cirn.iliadis.net` by default. To target another host in PowerShell:

```powershell
$env:CIRN_LIVE_BASE_URL='https://example-host.example'
npm run test:e2e:live
```

The live smoke test uses synthetic incident data, verifies the critical guided-response path, same-tab reload behavior, offline reload behavior, mobile overflow behavior and absence of `/api/` traffic. It is a production smoke test, not a substitute for organizational or legal acceptance.

## Static hosting layout

The web root should contain at least:

```text
index.html
splash.html
assets/
icons/
manifest.webmanifest
offline-manifest.json
sw.js
workbox-*.js
```

The application entry route is:

```text
/index.html#/start
```

`#/start` is a client-side hash route, not a physical server directory.

## Offline behavior

- First use requires connectivity long enough to install the service worker and download controlled offline assets.
- The offline-ready state appears only after manifest validation and cache verification.
- Controlled asset digests are verified. The HTML entrypoint is intentionally handled by the service worker rather than the custom byte-verified asset list because hosting/CDN platforms may inject content into HTML responses.
- A first visit interrupted before completion must not display an offline-ready claim.
- Updated controlled assets are downloaded into separate staging storage and hash-verified before activation. The prior complete controlled bundle is retained as a rollback backup; failed or interrupted activation attempts restore it where possible.
- Controlled update downloads use an integrity-specific query component so the old service-worker precache cannot satisfy them with stale unversioned assets. Static hosting must continue to ignore query strings for ordinary static-file responses, as normal web servers do.
- Where possible, disable CDN HTML rewriting/optimization for the CIRN origin to reduce integrity and availability risk.
- Verify offline operation after deployment by reloading in browser offline mode.
- If an obsolete interface remains after a corrected deployment, unregister the old CIRN service worker or clear site data for the CIRN origin once, then reload. Clearing site data also ends access to active session-only incident data; CIRN cannot restore it.

## Retention boundary

- CIRN does not create `.cirn` packages or any other case-data backup/export.
- The markdown report is rendered only in the current session; CIRN does not write it to durable storage.
- If the organization requires retention, responders must follow a separate approved manual records procedure. CIRN cannot control or restore those external copies.
- Browser screenshots, clipboard contents, operating-system backups and manually copied text are outside the application boundary and must be addressed by device and organizational policy.

## Cloudflare origin gate for static hosting

CIRN is now distributed only as a static, session-only client. There is no PHP/MySQL API or client synchronization implementation to deploy.

If direct access to the origin web server must be restricted so that only Cloudflare/WAF traffic can reach the static files, use the template:

```text
deployment/cloudflare-origin-gate.htaccess
```

Copy it to the CIRN document root as `.htaccess`, for example:

```text
/home/iliadis/public_html/cirn.iliadis.net/.htaccess
```

Do not install it in the parent `public_html` directory unless you intend to protect the entire main website.

Before enabling it:

1. Replace the `XXXXX` origin-secret placeholder with a long random secret after upload; do not commit real secrets. Use an alphanumeric secret or correctly escape regex metacharacters.
2. Configure Cloudflare to **overwrite/set** `X-Origin-Secret` on every CIRN request to the origin, including HTML, JavaScript, CSS, icons, manifests and service-worker requests. A rule that only applies to HTML will break offline installation or leave static assets unprotected.
3. Ensure Cloudflare overwrites any client-supplied `X-Origin-Secret` value rather than merely adding one when absent.
4. Do not enable the blanket origin gate before the Cloudflare/WAF hostname is correctly configured. After it is enabled, direct-origin access such as `https://www.iliadis.net/cirn.iliadis.net/` is expected to return 403 because that path bypasses Cloudflare; only the correctly routed Cloudflare/WAF hostname should remain usable.
5. Confirm a direct request without the secret returns 403.
6. Confirm a direct request with the correct header reaches the static files, then confirm normal browser access through the Cloudflare/WAF hostname.

The origin secret is an origin gate, not per-user authentication. Anyone allowed through the Cloudflare/WAF route can still use the public static application unless separate access control such as Cloudflare Zero Trust Access is added.

## Required pre-release checks

- Run the complete release gate and inspect `docs/RELEASE_GATES.md`.
- Rehearse session loss, reload, session-end data handling and offline operation.
- Verify browser session-restore/private-window behavior against organizational expectations.
- Review legal packs and reporting workflows with qualified legal counsel.
- Confirm that no server synchronization implementation is deployed or referenced by the static client.
- Complete the ordered upload, purge stale CDN/negative-cache objects and obtain a passing `npm run verify:deployment` result.
- Run `npm run test:e2e:live` against the production hostname with synthetic data.
