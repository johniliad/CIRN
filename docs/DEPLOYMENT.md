# CIRN deployment guide

This guide is the deployment-control baseline for reviewing CIRN before operational use. It is not legal advice and not a claim that every release gate is closed.

## Current data-retention model

CIRN now uses a **session-only** live-case store:

- Case data is plaintext browser-session state, not an encrypted local vault.
- Data is not stored in IndexedDB or sent to the optional server by the client.
- Data normally survives a page reload in the same browser tab.
- Closing the tab/browser ends access to the data; browser session-restore behavior is outside CIRN control.
- New tabs cannot open an existing session incident because browser session state is tab-scoped.
- Operators must create an encrypted `.cirn` export or copy records to an approved system before ending the session if retention is required.
- The optional PHP/MySQL service inherently retains data beyond a browser session. Do not enable or use it where the session-only requirement is strict; treat it as a separate controlled integration requiring its own approval.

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

The preferred solution is a real cPanel/Apache virtual host or subdomain whose document root is `/home/iliadis/public_html/cirn.iliadis.net`. If that is unavailable but Cloudflare/WAF forwards requests to the origin while preserving `Host: cirn.iliadis.net`, a parent `.htaccess` workaround can map that host into the CIRN directory.

Because the request initially arrives as `/index.html` or `/`, a `.htaccess` inside `/cirn.iliadis.net/` cannot perform this first mapping. Put the following near the top of `/home/iliadis/public_html/.htaccess`, before any generic non-`www` canonical redirect:

```apache
RewriteEngine On

# Map the CIRN hostname into its application directory.
RewriteCond %{HTTP_HOST} ^cirn\.iliadis\.net$ [NC]
RewriteCond %{REQUEST_URI} !^/cirn\.iliadis\.net(?:/|$)
RewriteRule ^(.*)$ cirn.iliadis.net/$1 [L]

# Do not apply generic non-www canonical redirects to the CIRN hostname after mapping.
RewriteCond %{HTTP_HOST} ^cirn\.iliadis\.net$ [NC]
RewriteRule ^cirn\.iliadis\.net(?:/|$) - [L]
```

In `/home/iliadis/public_html/cirn.iliadis.net/.htaccess`, keep the static client as the directory index before any optional PHP file:

```apache
DirectoryIndex index.html index.php
```

If the blanket `X-Origin-Secret` gate is also present in the CIRN directory, it still applies after this internal rewrite. Cloudflare/WAF must therefore send the correct header on every CIRN request. Direct requests to `www.iliadis.net/cirn.iliadis.net/` remain blocked by that gate, as intended.

This is a compatibility workaround, not a substitute for a correctly configured virtual host. If a 301 response still points to `www.iliadis.net` after adding it, inspect whether the redirect is generated earlier by Cloudflare/WAF itself or by another rule placed before these lines.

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

For a stronger verification pass:

```bash
npm run release:check
```

## Static hosting layout

The web root should contain at least:

```text
index.html
splash.html
assets/
icons/
manifest.webmanifest
offline-manifest.json
registerSW.js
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
- Where possible, disable CDN HTML rewriting/optimization for the CIRN origin to reduce integrity and availability risk.
- Verify offline operation after deployment by reloading in browser offline mode.
- If an obsolete interface remains after a corrected deployment, unregister the old CIRN service worker or clear site data for the CIRN origin once, then reload. The new session-only model means this does not delete an encrypted vault, but any active session case must first be exported if it needs retention.

## Exports and retention

- `.cirn` exports are encrypted packages protected by an operator-selected export passphrase.
- An exported report is not a restore-capable incident backup.
- The organization chooses storage location, access control, retention and restore-test cadence for `.cirn` packages.
- Exported files persist beyond the browser session and are outside CIRN's session-only storage boundary.
- Redacted exports preserve provenance and must be previewed before distribution.

## Optional PHP/MySQL API and Cloudflare origin gate

The static client does not require the optional API. If the API is deployed, it must be treated as a separate persistent-data system.

Install the optional server files in the **CIRN document root**, not in the parent `public_html` directory unless you intend to protect the entire main website. In the current hosting layout that is:

```text
server-optional/public/index.php  -> /home/iliadis/public_html/cirn.iliadis.net/index.php
server-optional/public/.htaccess  -> /home/iliadis/public_html/cirn.iliadis.net/.htaccess
server-optional/src/              -> /home/iliadis/public_html/cirn.iliadis.net/src/
```
The same document root can later be exposed either as the proper `cirn.iliadis.net` virtual host or as the `/cirn.iliadis.net/` directory on the main site.

If only the static client is needed, do not deploy `index.php` or `src/`; `.htaccess` may still be used solely as a Cloudflare origin gate.

Do not enable the blanket origin gate before the Cloudflare/WAF hostname is correctly configured. After it is enabled, direct-origin access such as `https://www.iliadis.net/cirn.iliadis.net/` is expected to return 403 because that path bypasses Cloudflare; only the correctly routed Cloudflare/WAF hostname should remain usable.

Before enabling it:

1. Replace the `XXXXX` origin-secret placeholder in `.htaccess` with a long random secret after upload; do not commit real secrets. Use an alphanumeric secret or correctly escape regex metacharacters.
2. Configure Cloudflare to **overwrite/set** `X-Origin-Secret` on every CIRN request to the origin, including HTML, JavaScript, CSS, icons, manifests, service-worker requests and `/api/` requests. A rule that only applies to HTML or `/api/` will break offline installation or leave static assets unprotected.
3. Ensure Cloudflare overwrites any client-supplied `X-Origin-Secret` value rather than merely adding one when absent.
4. Configure `CIRN_MYSQL_DSN`, `CIRN_MYSQL_USER` and `CIRN_MYSQL_PASSWORD` as real environment values where hosting supports them. Do not paste passwords into PHP source.
5. Import `server-optional/migrations/001_initial.sql` into MySQL.
6. Confirm a direct request without the secret returns 403 for static files as well as API paths.
7. Confirm health with the secret:

```bash
curl -H "X-Origin-Secret: YOUR_LONG_RANDOM_SECRET" https://HOST/api/v1/health
```

The origin secret is an origin gate, not per-user authentication. Production use still requires a correctly configured authenticated TLS reverse proxy or identity-aware gateway, rate limiting, backups, audit review and MySQL runtime verification.

## Required pre-release checks

- Run the complete release gate and inspect `docs/RELEASE_GATES.md`.
- Perform manual keyboard and screen-reader validation.
- Rehearse session loss, reload, export and offline operation.
- Verify browser session-restore/private-window behavior against organizational expectations.
- Review legal packs and reporting workflows with qualified legal counsel.
- Decide explicitly whether the optional persistent API is prohibited, disabled, or separately approved.
