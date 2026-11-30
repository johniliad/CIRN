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
- Perform manual keyboard and screen-reader validation.
- Rehearse session loss, reload, session-end data handling and offline operation.
- Verify browser session-restore/private-window behavior against organizational expectations.
- Review legal packs and reporting workflows with qualified legal counsel.
- Confirm that no server synchronization implementation is deployed or referenced by the static client.
