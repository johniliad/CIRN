# CIRN agent notes

## Environment

- The workspace is exposed as UNC path `\192.168.6.30\jiliad\Work\LLM Apps\CIRN`, but Windows `cmd.exe` and several Node tools cannot run correctly from that path.
- Use the existing mapped drive workspace `Z:\Work\LLM Apps\CIRN` for npm, build, test and lint commands.
- The project runtime is Node 22 LTS (`>=22 <23` in `package.json`); the host default may be Node 24. Use `npx -y node@22 ...` when exact Node 22 verification is needed.
- Do not approve or bypass npm install-script security prompts without explicit user approval. The current esbuild postinstall warning is non-blocking because the platform binary package is used.

## Verification

- Full gate: `npm run check`
- Regenerate JSON Schema contracts after changing domain schemas: `npm run generate:schemas`; freshness gate: `npm run verify:schemas`
- Exact Node 22 spot gate used in checkpoint 1:
  `npx -y node@22 node_modules/typescript/bin/tsc --noEmit && npx -y node@22 node_modules/eslint/bin/eslint.js . && npx -y node@22 node_modules/vitest/vitest.mjs run && npx -y node@22 node_modules/vite-node/vite-node.mjs scripts/verify-packs.mts && npx -y node@22 node_modules/vite-node/vite-node.mjs scripts/generate-json-schemas.ts --check && npx -y node@22 node_modules/vite/bin/vite.js build`
- `npm run dev` may fail on the network filesystem because of file watching; use `npx vite preview --host 127.0.0.1 --port 4173` after a build for visual review.

## Git

- Git may report the network repository as dubious ownership. Do not edit global git config; pass the option as one quoted argument per git command, for example `git -c "safe.directory=%(prefix)///192.168.6.30/jiliad/Work/LLM Apps/CIRN" status`.

## Approval workflow

Implement the ten checkpoints in `docs/IMPLEMENTATION_CHECKLIST.md` one at a time and normally stop after each for approval. In the current session the user explicitly approved continuous execution of checkpoints 3 through 8 without intermediate approval; still commit and verify each checkpoint separately.
