# Whisper Room: Build Documentation

*Phase 5: Build · 13 December 2026*

How the code is built, one folder per package or app under [`app/`](../../app). Design decisions are in the [technical design](../phase-04/technical-design.md); these docs describe the code as it is.

## Structure

```
docs/phase-05/
  README.md                this index
  packages/
    protocol/              Signal Protocol: crypto, keys, X3DH, Double Ratchet, envelope
  apps/
    server/                Express + WebSocket relay (not built yet)
    web/                   Vite + React client (not built yet)
```

Each package or app folder has a `README.md` (what it is, layout, quick start) and one page per module.

## Status

| Package or app | Backlog | Status | Docs |
| :--- | :--- | :--- | :--- |
| `packages/protocol` | B2 to B9 | Done | [protocol](packages/protocol/README.md) |
| `apps/server` | B10 to B17, B37, B38 | Not started | Added when built |
| `apps/web` | B18 to B36 | Not started | Added when built |

## Working in the monorepo

All commands run from `app/`.

| Command | What it does |
| :--- | :--- |
| `pnpm dev` | Runs the server (port 8080) and the web app (Vite) together |
| `pnpm test` | Vitest in every package |
| `pnpm typecheck` | `tsc` in every package |
| `pnpm build` | Builds `apps/web` and `apps/server` |
| `pnpm format` / `pnpm format:check` | Prettier, 100 character lines |

## Conventions

* **Test first:** each task starts with failing tests.
* **Classes:** one class per file; static classes for stateless helpers.
* **Readable lines:** values go into named variables before a call; comments are one line.
* **Commits:** `<type>(<scope>): <description>`, checked by the `commit-msg` hook.
