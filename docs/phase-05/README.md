# Whisper Room: Build Documentation

*Phase 5: Build · 13 December 2026*

How the code is built, one folder per package or app under [`app/`](../../app). Design decisions are in the [technical design](../phase-04/technical-design.md); these docs describe the code as it is.

## Structure

```
docs/phase-05/
  README.md                this index
  build-plan.md            build order from B10 onward, as walking skeleton slices
  packages/
    protocol/              Signal Protocol: crypto, keys, X3DH, Double Ratchet, envelope
  apps/
    server/                Express + Socket.IO relay (not built yet)
    web/                   Vite + React client (not built yet)
```

Each package or app folder has a `README.md` (what it is, layout, quick start) and one page per module.

## Status

Setup and the protocol were built layer by layer. Everything after that is built in vertical slices; see the [build plan](build-plan.md).

| Slice | You can… | Status | Docs |
| :--- | :--- | :--- | :--- |
| 0 | Setup and protocol (B1 to B9) | Done | [protocol](packages/protocol/README.md) |
| 1 to 4 | Create, join, chat back and forth, lifetime and expiry | Done | Added when built |
| 5 | Persistent chats on two pages | Done | Added when built |
| 6 | Offline, return, End chat | Done | Added when built |
| 7 | Names, verification, sharing | Done | Added when built |
| 8 | Errors and hardening | Done | Added when built |
| 9 | Design | Done | Added when built |
| Redesign | App shell, sidebar, landing, light and dark | Done | Added when built |
| 10 | Ship | Next | Added when built |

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
