# CIRN agent notes

## Environment

- The workspace is exposed as UNC path `\192.168.6.30\jiliad\Work\LLM Apps\CIRN`, but Windows `cmd.exe` and several Node tools cannot run correctly from that path.
- Use the existing mapped drive workspace `Z:\Work\LLM Apps\CIRN` for npm, build, test and lint commands.
- The project runtime is Node 22 LTS (`>=22 <23` in `package.json`); the host default may be Node 24. Use `npx -y node@22 ...` when exact Node 22 verification is needed.
- Do not approve or bypass npm install-script security prompts without explicit user approval. The current esbuild postinstall warning is non-blocking because the platform binary package is used.

## Current product constraint

- CIRN is strictly session-only. Do not reintroduce IndexedDB/Dexie vault persistence, a PHP/MySQL server implementation, client synchronization, export/import packages, suite handoffs, backups, restore functionality or automatic/manual in-application remote retention for incident case data.
- The original requirement files are deprecated historical inputs and are not active acceptance requirements. Follow `docs/IMPLEMENTATION_CHECKLIST.md`, `docs/DEPLOYMENT.md` and `docs/THREAT_MODEL.md` for the current decision.

## Verification

- Full gate: `npm run check`
- Regenerate JSON Schema contracts after changing domain schemas: `npm run generate:schemas`; freshness gate: `npm run verify:schemas`
- Exact Node 22 spot gate used in checkpoint 1:
  `npx -y node@22 node_modules/typescript/bin/tsc --noEmit && npx -y node@22 node_modules/eslint/bin/eslint.js . && npx -y node@22 node_modules/vitest/vitest.mjs run && npx -y node@22 node_modules/vite-node/dist/cli.mjs scripts/verify-packs.mts && npx -y node@22 node_modules/vite-node/dist/cli.mjs scripts/generate-json-schemas.ts --check && npx -y node@22 node_modules/vite/bin/vite.js build`
- `npm run dev` may fail on the network filesystem because of file watching; use `npx vite preview --host 127.0.0.1 --port 4173` after a build for visual review.
- Deployment preparation/verification: `npm run prepare:deployment`, then `npm run verify:deployment` after upload/CDN purge; production-host browser smoke: `npm run test:e2e:live`.
- Methodology-pack signatures: keep private keys outside the repository; sign changed packs with `npm run sign:packs -- --key-file /secure/path/outside/repo/private.pem` and verify with `npm run verify:packs`.

## Git

- Git may report the network repository as dubious ownership. Do not edit global git config; pass the option as one quoted argument per git command, for example `git -c "safe.directory=%(prefix)///192.168.6.30/jiliad/Work/LLM Apps/CIRN" status`.

## Approval workflow

Use `docs/IMPLEMENTATION_CHECKLIST.md` as milestone traceability, but treat superseded requirements according to the current product constraint above. Commit and verify material changes separately unless the user instructs otherwise.
