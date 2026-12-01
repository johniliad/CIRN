# Cyber Incident Response Navigator (CIRN)

CIRN is a local-first, session-only cyber incident response navigator. It helps a responder determine what to do next, record uncertainty and decisions explicitly, coordinate parallel response work, and preserve an operational record for the duration of the incident browser session.

The product is deliberately **not** a SIEM, SOAR, forensic platform, authoritative incident-records system, legal-advice engine or multi-user collaboration service. It is deterministic decision support for humans who remain responsible for judgment, authorization, execution and external records.

## Why CIRN exists

During real incidents, responders rarely fail because they lack a long checklist. They fail because stress, uncertainty and parallel work obscure what matters now:

- important questions are never explicitly asked;
- unknown facts are silently treated as negative answers;
- volatile evidence and reporting clocks are discovered too late;
- containment, recovery, communication and evidence work compete without a coherent operational picture;
- decisions are made but their authority, rationale, alternatives and uncertainty are lost;
- handover and post-incident review reconstruct events from memory rather than a traceable record.

CIRN addresses those problems by combining a deterministic action catalogue, three-valued fact semantics, explicit decision records, iterative response navigation and session-rendered operational reporting.

## Core capabilities

- **Stress-first Navigator:** one current operational action is emphasized while response-area progress, blockers, parallel work and upcoming tasks remain visible.
- **Seven response areas:** Detect, Verify & Triage, Scope, Contain, Eradicate, Recover and Debrief, informed by the SANS Dynamic Approach to Incident Response (DAIR). Scope, Contain, Eradicate and Recover form an iterative loop rather than a rigid waterfall.
- **Embedded critical questions:** questions directly relevant to the current task appear inside that task; other high-consequence unknowns remain visible as plan-affecting unknowns.
- **Unknown is not no:** facts can be unknown, asserted/suspected, confirmed, disputed, refuted or superseded. Completion under explicit uncertainty is permitted and carried into the record.
- **Guided action execution:** actions explain why they matter, what to do, what “done” means, cautions, expected completion proof and evidence requirements.
- **Action lifecycle:** work can be started, progressed, completed, blocked, deferred, waived, cancelled or marked not applicable with appropriate rationale.
- **Parallel-work awareness:** evidence preservation, stakeholder communication, service recovery, regulatory assessment, supplier coordination, responder wellbeing and handover remain visible alongside the current task.
- **Regulatory assessment support:** worksheets and clocks support GDPR, NIS2, Greek national reporting, DORA, CRA and custom obligations as assessment inputs, not automated legal conclusions.
- **Incident timeline and report:** the session record reconstructs actions, decisions, uncertainty, deadlines, evidence references and corrections for copy/print before session end.
- **Offline-capable static client:** the application shell and methodology content can be precached for offline use. Controlled offline assets are staged, digest-verified and protected by a last-known-good rollback cache during updates; incident case data remains local to the browser tab session.
- **Isolated training mode:** synthetic scenarios, exercise time control and facilitator-released injects are separated from live incident data and watermarked as training material.

## Critical data boundary

> **Live incident data is plaintext browser-session state. It is not encrypted at rest, not synchronized, not backed up and cannot be recovered by CIRN after the tab session ends.**

CIRN intentionally provides no incident-case export, import, backup, restore, server synchronization or suite-handoff mechanism. Reloading normally preserves case state within the same tab session; closing the tab/browser, clearing site data or browser/device failure can destroy the only copy.

If retention is required, generate the operational report and copy or print it through a separately approved organizational records procedure before ending the session. External copies are outside CIRN’s control.

## Methodological foundations

CIRN is informed by, and topic-aligned to, sources including:

- NIST Cybersecurity Framework 2.0;
- NIST SP 800-61 Revision 3;
- the SANS Dynamic Approach to Incident Response (DAIR);
- ISO/IEC 27035 incident-management series at abstract/topic level;
- NIST SP 800-184 recovery guidance;
- NIST SP 800-150 information-sharing guidance;
- FIRST Traffic Light Protocol 2.0;
- NIST SP 800-88 Revision 2 media-sanitization guidance;
- CISA ransomware and incident-response playbook material;
- GDPR, NIS2, DORA, CRA, Greek cybersecurity-law and related guidance as regulatory assessment inputs.

These references do **not** mean certification, endorsement, verbatim reproduction or organizational compliance. See [docs/METHODOLOGY.md](docs/METHODOLOGY.md), [docs/SOURCE_REGISTER.md](docs/SOURCE_REGISTER.md), [docs/APPLICABILITY_MATRIX.md](docs/APPLICABILITY_MATRIX.md) and the in-app Methodology page for boundaries and verification depth.

## How the deterministic engine works

1. The responder records observations, facts, decisions, evidence references, communications, service tracks and action outcomes.
2. Facts carry status, confidence, provenance, revision and uncertainty; corrections are append-only.
3. Versioned action definitions and baseline rules are evaluated through a closed predicate language. Predicates are data, not executable code.
4. Safety, evidence loss, control-plane trust, business disruption, legal/evidence urgency, dependencies, gates and recommendation strength remain independent dimensions.
5. CIRN selects and explains operationally important work, while preserving visibility of parallel work and unresolved unknowns.
6. Fact corrections, newly confirmed scope, recovery validation failure or changed applicability can unlock, reprioritize or invalidate work.
7. The timeline and report reconstruct the operational record for the active session.

CIRN does not use hidden generative-model inference to decide the response plan. Deterministic output can still be wrong if inputs, methodology assumptions or source mappings are wrong; human review remains mandatory.

## Repository architecture

```text
src/
  app/             application constants and configuration
  crypto/          journal hash-chain support
  domain/          exact domain types, enums, schemas and invariants
  evidence/        evidence and custody logic
  legal/           obligation packs, applicability and clock logic
  navigator/       response-area model, prioritization and guidance
  offline/         offline readiness, staged update activation and rollback
  packs/           bundled methodology, scenario, legal and source data
  reports/         session-rendered operational report generation
  rules/           deterministic predicate/recommendation engine
  services/        application services and action-update workflows
  storage/         session-only case repository
  time/            timestamp, timezone and calendar logic
  training/        isolated synthetic training support
  ui/              React pages, components and styles

docs/              methodology, schema, threat, deployment and release documentation
scripts/           pack, schema, offline-manifest and release verification
tests/             unit, storage/domain and browser end-to-end tests
```

## Requirements

- Node.js 22 LTS (`>=22 <23`)
- npm 10 or newer
- Chromium-compatible browser for normal use; Playwright browsers for browser tests

## Local setup

```sh
npm ci
npm run dev
```

For a production-like local review:

```sh
npm run build
npx vite preview --host 127.0.0.1 --port 4173
```

The application uses hash-based routes. The start page is normally available at `#/start`.

## Verification commands

| Purpose | Command |
|---|---|
| TypeScript typecheck | `npm run typecheck` |
| ESLint | `npm run lint` |
| Unit tests | `npm test` |
| Methodology/pack verification | `npm run verify:packs` |
| JSON Schema freshness | `npm run verify:schemas` |
| Production build and offline manifest | `npm run build` |
| Ordered development gate | `npm run check` |
| Browser end-to-end tests | `npm run test:e2e` |
| Static release verification | `npm run verify:release` |
| Ordered deployment artifacts | `npm run prepare:deployment` |
| Production deployment verification | `npm run verify:deployment` |
| Production-host browser smoke test | `npm run test:e2e:live` |
| Full release-oriented gate | `npm run release:check` |

Regenerate schema contracts after changing domain schemas:

```sh
npm run generate:schemas
```

Current detailed gate status and unresolved release items are maintained in [docs/RELEASE_GATES.md](docs/RELEASE_GATES.md). Passing automated tests does not mean production legal approval or assistive-technology certification.

## Documentation map

| Document | Purpose |
|---|---|
| [docs/METHODOLOGY.md](docs/METHODOLOGY.md) | Detailed methodology, standards, regulatory model, deterministic engine and boundaries |
| [docs/PRODUCT_GUIDE.md](docs/PRODUCT_GUIDE.md) | Operational user guide and mental model |
| [docs/NIST_CISSP_ALIGNMENT.md](docs/NIST_CISSP_ALIGNMENT.md) | NIST SP 800-61r3 / CSF topic-alignment discussion |
| [docs/APPLICABILITY_MATRIX.md](docs/APPLICABILITY_MATRIX.md) | Legal/regulatory applicability and reporting-route assessment model |
| [docs/SOURCE_REGISTER.md](docs/SOURCE_REGISTER.md) | Source inventory, issuer, date, verification depth and intended sections |
| [docs/RULE_DECISIONS.md](docs/RULE_DECISIONS.md) | Baseline-rule behavior, unknown handling and fixture references |
| [docs/SCHEMA.md](docs/SCHEMA.md) | Domain schema, journal, timestamp, fact and correction contracts |
| [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md) | Security/privacy threat model and residual risks |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Static deployment, offline, CSP and Cloudflare origin-gate guidance |
| [docs/RELEASE_GATES.md](docs/RELEASE_GATES.md) | Current verification record and unresolved release requirements |
| [docs/IMPLEMENTATION_CHECKLIST.md](docs/IMPLEMENTATION_CHECKLIST.md) | Requirement-to-implementation milestone traceability |

## Security and privacy posture

- No analytics implementation.
- No external runtime service dependency for normal operation.
- No server-side incident database or `/api/` synchronization implementation.
- No persistent browser database for incident case data.
- Hash-routing avoids placing incident content in URL paths or query strings.
- Bundled methodology packs are schema-validated, digest-checked, Ed25519 publisher-signed and scanned for executable keys.
- The event journal is hash-chained for local tamper evidence, but this is not proof against an attacker who controls the endpoint.

Read [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md) before relying on the product in a sensitive environment. Endpoint compromise, browser extensions, screenshots, clipboard use, operating-system retention and manual copies remain outside the application boundary.

## Production-use caution

CIRN is decision support, not a substitute for incident-command authority, qualified legal advice, forensic practice, safety escalation or organizational policy. Before production use, the organization must review:

- whether plaintext browser-session state is acceptable;
- browser session-restore/private-window behavior;
- endpoint and extension risk;
- the approved manual external-records procedure;
- legal/regulatory applicability and current reporting routes;
- current dependency, release, offline and production-deployment verification results.

## License

CIRN is licensed under the [Apache License, Version 2.0](LICENSE).

Copyright 2026 Dr. John ILIADIS.

## Attribution

Built by **Dr. John ILIADIS**. The product metadata links to the author profile at [iliadis.net](https://www.iliadis.net/#john-iliadis).

DAIR-related concepts are adapted at topic level from *Dynamic Incident Response: A Framework for Security Teams* by Joshua Wright, © 2026 The Escal Institute of Advanced Technologies, Inc. d/b/a SANS Institute, licensed under CC BY 4.0. CIRN does not reproduce the work or claim SANS endorsement.
