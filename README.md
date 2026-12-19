# 🔐 Whisper Room

> Private one to one chats from a link, end to end encrypted with the Signal Protocol (X3DH + Double Ratchet), written from scratch.

[![CI](https://github.com/AryanThakur01/whisper-room/actions/workflows/ci.yml/badge.svg)](https://github.com/AryanThakur01/whisper-room/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/AryanThakur01/whisper-room)](LICENSE)

Start a chat, send the link (or let the other person scan its QR code), and talk. There are no accounts. Keys are made in the browser, messages are encrypted before they leave it, and the relay in the middle only ever holds ciphertext it can't read. Every chat ends on time, for both people.

---

## 📖 Contents

- [What it does](#what-it-does)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
- [Commands](#commands)
- [Configuration](#configuration)
- [Security](#security)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [License](#license)

---

## What it does

- **Start a chat from a link.** Pick how long it lasts (1, 6, 12 or 24 hours), share the link or its QR code, and the first person to open it joins. The chat then locks to the two of you.
- **End to end encrypted.** X3DH sets up the session; the Double Ratchet gives every message its own key, so stolen keys can't read past messages (forward secrecy) and the session recovers after a compromise (self healing).
- **Verify each other.** Both people see the same 60 digit safety code; if it matches, nobody swapped a key in between.
- **Names, encrypted.** Display names travel inside the encrypted chat; the server never sees them.
- **Kept on your device.** Chats survive a refresh: keys, ratchet state and messages are stored in IndexedDB, encrypted with a browser key that can't be exported.
- **Offline and back.** Messages wait (encrypted) until the other person returns; both see Online or Offline.
- **Ends for both.** Either person can end a chat, deleting it for both; otherwise it expires on time and everything is erased.
- **Two themes.** Claymorphism and neumorphism, each in light and dark, meeting WCAG AA contrast, usable by keyboard alone.

---

## How it works

```mermaid
flowchart LR
  A["Alice's browser<br/>keys, ratchet, messages<br/>(encrypted IndexedDB)"] <-->|"Socket.IO over WSS<br/>ciphertext only"| R["Relay<br/>Node.js + Socket.IO"]
  B["Bob's browser<br/>keys, ratchet, messages<br/>(encrypted IndexedDB)"] <-->|"Socket.IO over WSS<br/>ciphertext only"| R
  R <--> D[("Postgres<br/>chats, seats, queued ciphertext")]
```

1. **Alice starts a chat.** Her browser makes fresh keys and sends only the public half (a prekey bundle) to the relay, which answers with a chat id. The share link is `/chat/<chatId>#<fingerprint>`; browsers never send the part after `#`, so the relay never learns the fingerprint.
2. **Bob opens the link.** His browser fetches the bundle, checks it against the fingerprint (stopping if the keys were swapped), runs X3DH and sends his first message. Alice's browser derives the same secret from her private keys.
3. **They chat.** Each message is encrypted with a key from the Double Ratchet and posted to the relay, which queues it until the recipient confirms they decrypted it, then deletes it.
4. **It ends.** On End chat or at expiry the relay deletes the chat with everything in it, and both browsers wipe their copy.

| Who | Holds | Never holds |
| :--- | :--- | :--- |
| Each browser | Its private keys, ratchet state, decrypted messages, the other person's name | The other person's private keys |
| Relay and database | Chat id, public prekey bundle, hashes of the two seat tokens, expiry, queued ciphertext until delivered | Private keys, plaintext, names, link fingerprints |

The protocol is in [`app/packages/protocol`](app/packages/protocol), with a walkthrough in [docs/phase-05/packages/protocol](docs/phase-05/packages/protocol/README.md).

---

## Tech stack

| Layer | Technology |
| :--- | :--- |
| Language | TypeScript, in a pnpm and Turborepo monorepo |
| Web app | Vite, React 19, TanStack Router, Tailwind CSS v4, Radix UI |
| Crypto | libsodium (primitives); X3DH and the Double Ratchet written by hand |
| Relay | Node.js 22, Express 5, Socket.IO (WebSocket only), zod |
| Database | PostgreSQL 17 with Drizzle ORM |
| Tests | Vitest (with a real Postgres for the relay), jsdom for the web app |
| CI | GitHub Actions |

---

## Repository layout

```
whisper-room/
  app/                    the code (run every command from here)
    apps/web/             React app: pages, components, services, themes
    apps/server/          the relay: Socket.IO events, chat store, queue, expiry job
    packages/protocol/    X3DH, Double Ratchet, envelopes, safety codes
    docker-compose.yml    local Postgres for development and tests
  docs/                   product, design and build docs, phase by phase
  scripts/setup.sh        points git at the commit message hook
```

---

## Getting started

**You need:** Node.js 22 or newer, pnpm 10 or newer, and Docker (for Postgres).

```bash
# 1. Clone and set up the commit hook
git clone git@github.com:AryanThakur01/whisper-room.git
cd whisper-room
./scripts/setup.sh

# 2. Install, start Postgres and create the tables
cd app
pnpm install
pnpm db:up
pnpm db:push

# 3. Run the relay (port 8080) and the web app (port 5173) together
pnpm dev
```

Open <http://localhost:5173>, start a chat, and open its link in a **different browser or a private window**: one browser keeps its chats in one tab at a time, so a second tab of the same browser shows "open in another tab".

The test database (`whisper_room_test`) is created by Docker on first start, and the server tests set up its tables themselves.

---

## Commands

All commands run from `app/`.

| Command | What it does |
| :--- | :--- |
| `pnpm dev` | Runs the relay and the web app together, reloading on change |
| `pnpm test` | Runs every package's tests (the relay's need `pnpm db:up`) |
| `pnpm typecheck` | Type checks every package |
| `pnpm build` | Builds the web app and the relay |
| `pnpm format` / `pnpm format:check` | Formats with Prettier, or checks formatting |
| `pnpm db:up` / `pnpm db:stop` / `pnpm db:teardown` | Starts, stops, or deletes the local Postgres |
| `pnpm db:push` | Applies the schema to the development database |
| `pnpm db:migrate:dev` | Generates a migration from schema changes into `apps/server/migrations` |
| `pnpm --filter server migrate` | Applies pending migrations (after `pnpm build`); deploys run this |
| `pnpm --filter web audit:screens` | With `pnpm dev` running, screenshots every screen at phone and desktop width in every theme and mode |

Commit messages follow `type(scope): description` (for example `feat(web): add verify popup`); the hook from `setup.sh` enforces it.

---

## Configuration

Local development needs no configuration; every value has a working default.

**Relay** (`app/apps/server/.env`, see [`.env.example`](app/apps/server/.env.example)):

| Variable | Default | Meaning |
| :--- | :--- | :--- |
| `PORT` | `8080` | Port the relay listens on |
| `HOST` | every interface | Interface to listen on; production uses `127.0.0.1`, behind Caddy |
| `DATABASE_URL` | local Docker Postgres | Postgres connection string |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The web app's address; the only origin allowed to connect |
| `CHAT_LIFETIME_OPTIONS_HOURS` | `1,6,12,24` | Lifetimes the web app offers |
| `CHAT_LIFETIME_DEFAULT_HOURS` | `24` | The one chosen at first |
| `CHAT_LIFETIME_MAX_HOURS` | `24` | The longest the relay accepts |

**Web app** (`app/apps/web/.env`): `ENV` picks `development`, `staging` or `production` from [`src/configs/configs.ts`](app/apps/web/src/configs/configs.ts), which holds each environment's app and relay addresses.

---

## Security

- **Keys stay in the browser.** Private keys and plaintext never reach the relay; the share link's fingerprint never reaches it either.
- **At rest on the device:** each chat is one IndexedDB record, encrypted with AES-GCM under a non-extractable browser key.
- **Relay:** connections accepted only from `CLIENT_ORIGIN`; every event validated; per connection rate limits, with floods disconnected; 32 KB payload limit; seats checked by hashed tokens in constant time.
- **Web app:** a strict Content Security Policy, HSTS and `Referrer-Policy: no-referrer`, built by [`security-headers.ts`](app/apps/web/src/configs/security-headers.ts). In production, Caddy sends the same headers: each deploy generates its config from that file.

Details: [technical design §12](docs/phase-04/technical-design.md#12-security-controls) and the [API spec](docs/phase-04/api-spec.md).

---

## Deployment

Live at **https://whisper.aryanthakur.dev**. Every push to the `prod` branch deploys automatically.

| Piece | Where |
| :--- | :--- |
| Web app and relay | One AWS Lightsail instance in Mumbai; Caddy serves the web app and proxies the relay, with automatic HTTPS |
| Database | Supabase, Postgres 17, Mumbai |
| Infrastructure | Terraform and Ansible in [AryanThakur01/infrastructure](https://github.com/AryanThakur01/infrastructure) (`whisper-room/`) |
| Releases | [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): CI checks, build, then Ansible ships it and runs migrations |

How to ship, roll back and debug: [deployment runbook](docs/phase-07/deployment-runbook.md).

---

## Documentation

| Doc | What's in it |
| :--- | :--- |
| [docs/phases.md](docs/phases.md) | How the project runs, phase by phase |
| [docs/phase-02/prd.md](docs/phase-02/prd.md) | Product requirements |
| [docs/phase-04/technical-design.md](docs/phase-04/technical-design.md) | Architecture, protocol, client and server design |
| [docs/phase-04/api-spec.md](docs/phase-04/api-spec.md) | Every Socket.IO event, error and limit |
| [docs/phase-04/db-schema.md](docs/phase-04/db-schema.md) | Tables and how they're used |
| [docs/phase-05/README.md](docs/phase-05/README.md) | Build status and conventions |
| [docs/phase-05/build-plan.md](docs/phase-05/build-plan.md) | The slices the app was built in |
| [docs/phase-07/deployment-runbook.md](docs/phase-07/deployment-runbook.md) | How production runs, ships and rolls back |

---

## License

[MIT](LICENSE)
