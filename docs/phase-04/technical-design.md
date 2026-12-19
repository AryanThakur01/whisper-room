# Whisper Room: Technical Design (MVP)

*Phase 4: Architecture · 10 December 2026*

How the MVP is built. Requirements are in the [PRD](../phase-02/prd.md) (R numbers), tasks in the [backlog](../phase-02/feature-backlog.md) (B numbers), screens and flows in [phase 3](../phase-03/user-flows.md). The database schema and API spec are separate phase 4 docs.

## 1. Components

```mermaid
flowchart LR
    subgraph Browser["Browser tab (host or guest)"]
        UI["Client UI<br/>React + themes"] --> SM["Session manager"]
        SM --> P["Protocol<br/>X3DH + Double Ratchet"]
        P --> L["libsodium"]
    end
    SM <-->|"Socket.IO: JSON events"| R["Relay server<br/>Express + Socket.IO"]
    UI -->|"GET /api/config"| R
    R <--> DB[("Postgres")]
    R --> J["Expiry job<br/>every minute"]
    J --> DB
```

| Component | Owns | Never has |
| :--- | :--- | :--- |
| `packages/protocol` | Key generation, X3DH, Double Ratchet, envelopes, safety code, wire message types | Network, storage or UI code |
| `apps/web` | UI, themes, session manager, keys and messages in an encrypted IndexedDB vault on the device | Anything sent to the server unencrypted |
| `apps/server` | Chats, participants, queued ciphertext, presence, expiry, rate limits | Private keys, plaintext, display names, link fingerprints |

## 2. Stack and repo layout

| Layer | Choice |
| :--- | :--- |
| Language | TypeScript (strict), Node 22 |
| Monorepo | pnpm workspaces + Turborepo (task running and caching) |
| Crypto | `libsodium-wrappers-sumo` |
| Client | React, Vite, TanStack Router, Tailwind CSS |
| Server | Express (HTTP: `/api/config`, health check) and Socket.IO (on the same HTTP server, WebSocket transport only), `zod` to validate every event payload |
| Database | Postgres 17, Drizzle ORM, `drizzle-kit` migrations |
| Tests | Vitest (protocol, server), Playwright (end to end and theme screenshots) |
| Hosting | Vercel (client), Oracle Cloud Always Free VM (relay), Supabase (Postgres) |

```
whisper-room/
  app/                     All code (Turborepo monorepo)
    apps/
      web/                 Vite + React + Tailwind: src/{routes,session,components,themes,styles}/
      server/              Express + Socket.IO, built with tsup: src/{app,relay,chats,queue,presence,expiry,rate-limit,config,db}.ts, migrations/
    packages/
      protocol/            Signal Protocol, internal package: src/{keys,x3dh,ratchet,envelope,safety-code,wire}.ts, test/
      typescript-config/   Shared tsconfig presets (base, node, react)
    turbo.json
  docs/                    Planning and design documents
  README.md
```

The top level holds only docs and repository files; every command runs from `app/`.

`apps/web` and `apps/server` import `@whisper-room/protocol` directly from source: Vite compiles it for the web app, `tsx` runs it in development, and `tsup` bundles it into the server build.

## 3. Keys

Every chat gets **fresh keys on both sides**, so nothing links two chats to the same person (this is also what Stranger Mode needs later).

| Key | Type | Owner | Purpose |
| :--- | :--- | :--- | :--- |
| Identity key (IK) | Ed25519 | Host and guest, per chat | Identity; signs the signed prekey; converted to X25519 for DH |
| Signed prekey (SPK) | X25519 | Host, per chat | DH key signed by the host's IK over `"WR_SPK_v1" ‖ SPK_pub` |
| One time prekey (OPK) | X25519 | Host, one per chat | One per chat, since only one guest can join; removed from the server on join |
| Ephemeral key (EK) | X25519 | Guest, per chat | Fresh key for the handshake |
| Ratchet keys | X25519 | Both | New pair at every DH ratchet step |

Ed25519 to X25519 conversion: `crypto_sign_ed25519_pk_to_curve25519`, `crypto_sign_ed25519_sk_to_curve25519`.

**Fingerprint:** `base64url(SHA-256(IK_host_pub)[0..16])`, 22 characters (128 bits).

## 4. Share link

```
https://whisperroom.app/chats/<chatId>#<fingerprint>.<name>
```

| Part | Content | Sent to server? |
| :--- | :--- | :--- |
| `chatId` | 128 random bits, base64url (22 characters), created by the server | Yes |
| `fingerprint` | Host identity fingerprint (section 3) | No |
| `name` | Host display name, base64url UTF 8, optional, up to 32 characters | No |

Browsers never send the part after `#` to the server. The name lets the join step say "Alex invited you" without the server learning it. The chat page also shows the link as a QR code, drawn in the browser; scanning it with a phone camera opens the same page.

## 5. Handshake (X3DH)

The **guest initiates** (Signal's "Alice"); the **host responds** ("Bob").

1. Guest requests the bundle (`get_bundle`), checks `SHA-256(IK_host)[0..16]` equals the link fingerprint, and verifies the SPK signature. Any failure stops here: key mismatch screen (R3).
2. Guest generates IK_guest and EK and computes:

| | Guest computes | Host computes |
| :--- | :--- | :--- |
| DH1 | DH(IK_guest, SPK_host) | DH(SPK_host, IK_guest) |
| DH2 | DH(EK, IK_host) | DH(IK_host, EK) |
| DH3 | DH(EK, SPK_host) | DH(SPK_host, EK) |
| DH4 | DH(EK, OPK_host) | DH(OPK_host, EK) |

3. `SK = HKDF-SHA256(salt = 32 zero bytes, ikm = 32×0xFF ‖ DH1 ‖ DH2 ‖ DH3 ‖ DH4, info = "WR_X3DH_v1", 32 bytes)`.
4. `AD = IK_guest_pub ‖ IK_host_pub` (Ed25519 public keys), bound into every message.
5. Guest sends its first encrypted message (its `profile`) inside `join`, with an X3DH header: `IK_guest`, `EK`, `spkId`, `opkId`.
6. Host recomputes SK, decrypts, replies with its own `profile`, and deletes the OPK private key.

A DH output of all zeros (low order point) aborts the handshake; libsodium's `crypto_scalarmult` throws in that case.

## 6. Double Ratchet

Follows the [Signal specification](https://signal.org/docs/specifications/doubleratchet/).

| Function | Definition |
| :--- | :--- |
| `KDF_RK(rk, dh)` | `HKDF-SHA256(salt = rk, ikm = dh, info = "WR_Ratchet_v1", 64 bytes)` → new RK (32), CK (32) |
| `KDF_CK(ck)` | `MK = HMAC-SHA256(ck, 0x01)`, `CK' = HMAC-SHA256(ck, 0x02)` |
| Message key expansion | `HKDF-SHA256(salt = 32 zero bytes, ikm = MK, info = "WR_Msg_v1", 56 bytes)` → key (32), nonce (24) |
| Encrypt | XChaCha20-Poly1305; associated data `AD ‖ header bytes` |

**Initial state**

* Guest: `DHs = new pair`, `DHr = SPK_host`, `RK, CKs = KDF_RK(SK, DH(DHs, DHr))`.
* Host: `DHs = SPK_host pair`, `RK = SK`; the first guest message triggers the host's first DH ratchet step.

**Header** (authenticated, not encrypted): `dh` (ratchet public key), `pn` (previous chain length), `n` (message number).

**Rules**

* At most 1,000 skipped message keys per chat; a header needing more is rejected (R16).
* Each message key is deleted after use, so a replay or duplicate finds no key and is rejected (R18).
* Decryption runs on a copy of the state, which replaces the live state only on success; a failed message leaves the session unchanged (R17).

## 7. Encrypted payloads

The plaintext inside each ciphertext is JSON:

| `t` | Fields | When |
| :--- | :--- | :--- |
| `profile` | `name` (up to 32 characters; empty shows as "Guest") | First message from each side (R38, R39) |
| `text` | `id` (client message id), `body` (up to 4,000 characters), `ts` (sender's clock) | Every chat message (R8, R9) |

Plaintext is padded to the next multiple of 256 bytes before encryption, so ciphertext size reveals less about message length.

## 8. Safety code

1. `keys = sort([IK_host_pub, IK_guest_pub])` by bytes, so both sides agree.
2. `h = SHA-512("WR_Safety_v1" ‖ keys[0] ‖ keys[1])`.
3. Split the first 60 bytes into 12 chunks of 5 bytes; each chunk as a big endian integer `mod 100000`, zero padded to 5 digits.
4. Shown in the Verify popup as 12 groups of 5 digits (R40).

## 9. Server

### 9.1 Connections and tokens

* One Socket.IO connection per tab. Every event carries a `chatId`, so one connection can serve several chats later.
* Each chat is a Socket.IO room; a socket's seats (`chatId` → `host` or `guest`) live in memory.
* The **client generates** a random 32 byte **participant token** and sends it in `create` or `join`. The server stores only its SHA-256. After a dropped connection, the tab sends `resume` with the token to reclaim its seat. Tokens live only in the tab's memory.
* Because the client already holds its token, a lost reply never locks anyone out (section 9.7).

### 9.2 Chat lifecycle

| Step | Server action |
| :--- | :--- |
| `create` | Check the lifetime against config; insert the chat (`expires_at`, host bundle) and the host participant |
| `get_bundle` | Return the bundle and `expires_at` if the chat exists, hasn't expired and has no guest |
| `join` | One transaction: insert the guest participant (the `(chat_id, role)` primary key allows only one guest; a chat is full when a guest row exists), remove the OPK from the stored bundle, queue the first message for the host |
| `send` | Insert into `queued_messages` (reject if the recipient already has 500); answer `ok` with the `msgId`; push `deliver` if the recipient is online |
| `deliver` callback | Delete the queued row once the recipient's callback arrives |
| `resume` | Verify the token; deliver all queued rows for that person in order |
| `leave` | Delete the chat (rows cascade); send `peer_left` to the other side |
| Expiry job | Every 60 seconds: delete chats with `expires_at <= now()`; send `expired` to any connected socket |

### 9.3 Presence

* Online means a live socket holds that seat; the other side gets `presence` on every change.
* `last_seen_at` is written on disconnect.
* Socket.IO heartbeat: ping every 25 seconds; a socket with no pong within 20 seconds is dropped.

### 9.4 Limits

| Limit | Value |
| :--- | :--- |
| Maximum payload | 32 KB |
| `create` | 5 per minute per connection |
| `get_bundle`, `join`, `resume` | 20 per minute per connection |
| `send` | 10 per second per connection, burst 20 |
| Queue per recipient | 500 messages |

### 9.5 Logging

Event name, first 4 characters of the chat id, outcome and duration only. Never envelopes, tokens, bundles or IP addresses in application logs.

### 9.6 Configuration

Environment variables; lifetime values are served by `GET /api/config` (R37).

| Variable | Default |
| :--- | :--- |
| `CHAT_LIFETIME_OPTIONS_HOURS` | `1,6,12,24` |
| `CHAT_LIFETIME_DEFAULT_HOURS` | `24` |
| `CHAT_LIFETIME_MAX_HOURS` | `24` |
| `QUEUE_MAX_PER_RECIPIENT` | `500` |
| `CLIENT_ORIGIN` | none (required) |
| `DATABASE_URL` | none (required) |

### 9.7 Lost replies (idempotent join)

**The condition.** A request can succeed on the server while its reply is lost: the server commits, then the connection dies before the reply arrives. The client can't tell this apart from a failed request, so it must be safe to send the same request again.

**`join`**

* Socket.IO sends the same `join` again (same token, same envelope) when no callback arrives within 10 seconds, until it gets a result.
* If no guest row exists, the join runs normally.
* If a guest row exists and `SHA-256(token)` matches it, this is the same guest retrying: answer `ok` again and don't queue the first message a second time.
* If a guest row exists and the hash doesn't match, it's someone else: `CHAT_FULL`.

| Connection dies | Server state | Retry result |
| :--- | :--- | :--- |
| Before commit | Transaction rolled back, nothing saved | Normal join succeeds |
| After commit, before the result arrives | Guest row saved with this token's hash | Token matches: `ok` |
| After the result arrives | Guest row saved | No retry; the tab uses `resume` |

**`create`**

* If the `create` result is lost, the host's tab sends `create` again and gets a new chat.
* The first chat is left with no one holding its link; it does no harm and is deleted when it expires.

**Test.** Commit a join, drop the reply, retry with the same token: the result is `ok`, with exactly one guest row and one queued first message.

## 10. Client

### 10.1 Session manager

Holds `Map<chatId, Session>` for every chat this browser started or joined, and saves each change to the vault.

| Field | Content |
| :--- | :--- |
| `role` | `host` or `guest` |
| `token` | Participant token |
| `keys` | Identity, prekeys (host), ratchet state |
| `peer` | Display name, presence |
| `messages` | Decrypted messages with status `sending`, `sent`, `failed` or `received` |
| `expiresAt` | From the server |
| `link` | The share link (host only), to show again after a refresh |

**Vault.** One IndexedDB database holds one record per chat, encrypted with AES-GCM (a fresh nonce per save) under a key the browser generates as non-extractable and keeps in the same database: scripts can use it but never read it out. Saves of one chat are queued, so an older state never overwrites a newer one. On load, expired chats are deleted and a message still `sending` becomes `failed`.

**One tab.** Before connecting, the app takes a Web Lock; a second tab of the app shows "open in another tab" instead, because two tabs on one ratchet would corrupt it.

### 10.2 Connection

* One Socket.IO connection; it reconnects on its own (1 second, doubling up to 15 seconds) and then sends `resume` for each session.
* A `create` or `join` that was sent but never answered is sent again, unchanged, after reconnecting (section 9.7).
* No reconnecting UI; the other side simply sees Offline.

### 10.3 Ending

* End chat sends `leave` for that chat (R36); closing or refreshing the tab sends nothing, and the other person sees Offline.
* Every end path (`leave`, `peer_left`, `expired`) wipes that session from memory and from the vault (R19).

### 10.4 Countdown

Uses `expiresAt` minus a clock offset measured from the server time sent in `hello`, so a wrong device clock doesn't matter (R34).

### 10.5 Routes

| Route | Screen |
| :--- | :--- |
| `/` | Landing: what it is, how it protects you (X3DH, Double Ratchet), a form to start a chat |
| `/chats` | Your chats: the list, and "pick a chat" beside it on desktop (the list alone on a phone) |
| `/chats/:chatId` | One chat, for host and guest; the share link opens it |
| `/chat/:chatId` | Older share links; redirects to `/chats/:chatId` keeping the part after `#` |

The landing and the app are never mixed on one screen. New chat opens a dialog from any screen. The chat page picks its view: the host's invite (link and QR code) until the guest is known; the conversation; the join step when this browser doesn't hold the chat and the link carries its fingerprint; otherwise a short "ended" card with New chat and Back to chats. Link full, Link expired and Key mismatch are states of the join step. Ending a chat yourself returns to `/chats`.

## 11. Theming

Full decision in [phase 3 theming](../phase-03/theming.md). Claymorphism ships first; neumorphism and glassmorphism come later without component changes.

* **Tokens.** Components use semantic CSS variables only (`--surface-card`, `--shadow-raised`, `--radius-card`, `--color-accent`, `--backdrop`, motion tokens). No raw colours, shadows or radii in components.
* **Theme files.** `src/themes/<name>/tokens.css` sets every token on `[data-theme="<name>"]`. Switching sets `data-theme` on `<html>`: no reload, no re-render.
* **Tailwind** classes (`bg-surface-card`, `shadow-raised`, `rounded-card`) map to the variables.
* **Decorations.** `src/themes/<name>/decorations.tsx` registers optional components for fixed slots (page background, hero object, status art). Clay registers blobs and 3D clay objects; a theme without one renders nothing.
* **Registry.** `src/themes/index.ts` lists themes and the required token names; a TypeScript check fails if a theme misses a token.
* **Preference.** The chosen theme may be remembered in `localStorage`; it is a display preference, not chat data.
* **Checks.** Each theme passes WCAG AA contrast and a Playwright screenshot test of every screen.

## 12. Security controls

| Control | Setting |
| :--- | :--- |
| Transport | HTTPS and WSS only; HSTS (`max-age=63072000; includeSubDomains`) |
| Content Security Policy (web) | `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://<relay host> wss://<relay host>; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`. `'wasm-unsafe-eval'` runs libsodium; `'unsafe-inline'` styles are Radix's positioning attributes. Built by `apps/web/src/configs/security-headers.ts`; Vite serves it in dev (plus what hot reload needs) and preview, and **the host must send the same headers** for the production build |
| Content Security Policy (relay) | `default-src 'none'; frame-ancestors 'none'` on every HTTP answer |
| Other headers | `Referrer-Policy: no-referrer` (keeps chat ids out of referrers), `X-Content-Type-Options: nosniff`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin` |
| Fonts | Self-hosted and never inlined, so `font-src 'self'` holds |
| Third party scripts | None on any page |
| Input validation | Every event payload validated with `zod`; extra fields rejected |
| Origin check | Socket.IO connections accepted only when the `Origin` header equals `CLIENT_ORIGIN`; one without an `Origin` is refused |
| Rate limits | Per connection, token buckets (API spec section 7); every event together is capped too, and a flood disconnects |

## 13. Testing

| Layer | What |
| :--- | :--- |
| Protocol unit | HKDF against RFC 5869 vectors; key generation; fingerprint; identical safety code on both sides |
| Protocol properties | Same SK on both sides; 1,000 message conversation; out of order and dropped messages; tampered header and ciphertext rejected; replay rejected; forward secrecy; self healing; wrong fingerprint and bad SPK signature rejected |
| Server | Create; join race (two guests, one wins); queue cap; delivery callback deletes; resume delivers in order; expiry job; leave cascades; rate limits; oversized payloads; logs contain no envelopes |
| End to end | Playwright: two browser contexts start, join, chat, verify, end |
| Themes | Screenshot of every screen per theme; contrast check |

## 14. Deployment

Target cost: about $7 per month (one Lightsail instance); everything else is on free tiers. Step by step: the [deployment runbook](../phase-07/deployment-runbook.md).

| Piece | Where | Notes |
| :--- | :--- | :--- |
| Client | Same Lightsail instance, served by Caddy at `whisper.aryanthakur.dev` | Static build; security headers generated from `security-headers.ts` into a Caddy snippet on every deploy |
| Relay | AWS Lightsail, Mumbai (`ap-south-1`), 1 GB plan, at `relay.whisper.aryanthakur.dev` | Always on; one Node process on `127.0.0.1`, behind Caddy; migrations run on deploy |
| Database | Supabase (free), Postgres 17, Mumbai | The relay connects through the session pooler (port 5432), not the transaction pooler: it sets per-connection timeouts and locks rows in transactions. Only the `public` and `drizzle` schemas are ours. Holds only public keys, token hashes, timestamps and short lived ciphertext |
| DNS | Route 53, `aryanthakur.dev` zone | A and AAAA records for both names, to the instance's static IP |

**Where it's defined**

| Item | Where |
| :--- | :--- |
| Instance, static IP, firewall, DNS, budget alert, deploy role | Terraform, `infrastructure/whisper-room` |
| Server setup | Ansible `site.yml`: roles `base`, `firewall`, `node`, `caddy`, `relay` |
| Releases | Ansible `deploy.yml`, run by the `Deploy` GitHub workflow on every push to `prod` |

**Relay server setup**

| Item | Choice |
| :--- | :--- |
| OS | Ubuntu 24.04 LTS, 1 GB swap |
| Process | Node 22 run by `systemd` as an unprivileged `whisper` user (restart on failure, start on boot, sandboxed) |
| HTTPS and WSS | Caddy as a reverse proxy in front of Node, with automatic certificates; HTTP/1.1 and HTTP/2 |
| Firewall | Only ports 22, 80 and 443 open, twice: the Lightsail firewall and `ufw` on the instance. SSH uses Lightsail's short-lived keys and certificates; no long-lived key needed |
| Updates | Unattended security upgrades, rebooting at 03:00 IST only when an update needs it |
| Deploys | GitHub Actions: CI checks, build, package, then Ansible unpacks a new release, runs migrations, switches `current`, restarts and checks health. AWS access through GitHub OIDC; the role can only fetch this instance's SSH login |
| Secrets | `DATABASE_URL` and config in `/etc/whisper-room/relay.env`, readable only by root and the relay. It never enters GitHub |

**Things to watch**

* Supabase's free tier pauses a project after a week without activity; it has to be restored from the dashboard.
* Releases are kept three deep for rollback, but migrations only go forward: rolling back past a migration needs a migration that undoes it.

A deploy closes every socket; tabs reconnect and `resume`, and chats continue because their state is in Postgres.

## 15. Scaling path

| Step | Change |
| :--- | :--- |
| Several relay instances | Route `deliver` and `presence` between instances with Postgres `LISTEN/NOTIFY`, then Redis pub/sub if needed |
| Multiple chats per person | Wire format and session manager already support it; add a chat list UI |
| Longer or permanent chats | Raise `CHAT_LIFETIME_MAX_HOURS` or allow `expires_at = NULL`; add encrypted IndexedDB for keys on the client |
| Stranger Mode | A matchmaking queue that creates a normal chat for two waiting people |
| New themes | Add `src/themes/<name>/` with tokens and optional decorations |
