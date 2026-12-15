# Whisper Room: Feature Backlog (MVP)

*Phase 2: Definition · 10 December 2026*

Build tasks from the [PRD](prd.md). **R** numbers refer to PRD requirements. B1 to B9 were built in the order below; from B10 onward the order is set by the [phase 5 build plan](../phase-05/build-plan.md), which groups tasks into walking skeleton slices.

**Size:** S ≈ 1 hour · M ≈ 3 hours · L ≈ 6 hours

## 1. Setup

| ID | Task | Covers | Priority | Size |
| :--- | :--- | :--- | :--- | :--- |
| B1 | Turborepo monorepo: `apps/web` (Vite + React), `apps/server` (Express + ws), `packages/protocol`; TypeScript, Vitest; CI runs typecheck, tests and build | | Must | S |

## 2. Protocol (`packages/protocol`)

| ID | Task | Covers | Priority | Size |
| :--- | :--- | :--- | :--- | :--- |
| B2 | libsodium wrappers: X25519, Ed25519, HKDF SHA 256 (RFC 5869 test vectors), XChaCha20 Poly1305 | R20 | Must | S |
| B3 | Key generation: identity key, signed prekey, one time prekey, identity fingerprint | R2, R13 | Must | M |
| B4 | X3DH: initiator and responder, signed prekey check, one time prekey used once | R13 | Must | M |
| B5 | Double Ratchet: symmetric ratchet and DH ratchet | R14, R15 | Must | L |
| B6 | Out of order messages: skipped message keys, capped at 1,000 | R16 | Must | M |
| B7 | Message envelope: header + ciphertext, serialised for the wire | R14 | Must | S |
| B8 | Tamper and replay rejection | R17, R18 | Must | S |
| B9 | Security tests: forward secrecy, self healing, key compromise | R14, R15 | Must | M |

## 3. Relay server (`apps/server`)

| ID | Task | Covers | Priority | Size |
| :--- | :--- | :--- | :--- | :--- |
| B37 | Postgres: managed database, migrations for `chats`, `participants`, `queued_messages` | R21 | Must | M |
| B10 | Socket.IO relay: live connections in memory, chat state in Postgres, keyed by chat id and participant | R21, R23 | Must | M |
| B11 | Lifetime config (max, options, default) served to the client | R37 | Must | S |
| B12 | Create chat: store the host's public bundle and `expires_at`, from config, reject above max | R1, R32, R33 | Must | S |
| B13 | Join chat: insert the guest row, guarded by the `(chat_id, role)` primary key so only one guest wins; "full" and "expired" responses | R4, R5 | Must | S |
| B14 | Forward ciphertext, acknowledge, delete the queued row on acknowledgement | R10, R22 | Must | S |
| B15 | Presence: track Online and Offline per participant; hold up to 500 messages in Postgres for an offline person until expiry | R24, R30 | Must | M |
| B16 | Leave signal, delete the chat when it ends | R25, R36 | Must | S |
| B38 | Expiry job: every minute, delete expired chats and tell anyone still connected | R33, R35 | Must | S |
| B17 | Rate limits and maximum payload size | R26, R27 | Must | S |

## 4. Client (`apps/web`)

| ID | Task | Covers | Priority | Size |
| :--- | :--- | :--- | :--- | :--- |
| B18 | Session manager: in memory, one session per chat id, wiped when the chat ends | R19, R23 | Must | M |
| B19 | Start flow: lifetime picker, create chat, share link with fingerprint after `#` | R1, R2, R32 | Must | M |
| B20 | Join flow: fingerprint check, X3DH, open chat | R3, R13 | Must | M |
| B21 | Chat screen: send and receive, 4,000 character limit, "other person left" notice | R8, R9, R11 | Must | M |
| B22 | Online and Offline status in the chat header; send leave on `pagehide` | R30, R36 | Must | M |
| B23 | Time remaining, expired screen | R34, R35 | Must | S |
| B24 | Error screens and notices: link full, link expired, key mismatch, message rejected | R17, R29 | Must | S |
| B25 | Copy link with "Copied" confirmation | R6 | Must | S |
| B35 | Display names: input on start and join, exchanged encrypted, shown in the header | R38, R39 | Must | M |
| B36 | Verify popup: safety code from both identity keys | R40 | Must | S |
| B26 | Message status: sending, sent | R10 | Should | S |
| B27 | 5 minutes left notice | R34 | Should | S |
| B28 | Native Share button on mobile | R7 | Should | S |

## 5. Interface

| ID | Task | Covers | Priority | Size |
| :--- | :--- | :--- | :--- | :--- |
| B29 | Neumorphic design tokens and components; WCAG AA contrast, visible focus | R28 | Must | M |
| B30 | Responsive layout for mobile | R31 | Must | S |

## 6. Ship

| ID | Task | Covers | Priority | Size |
| :--- | :--- | :--- | :--- | :--- |
| B31 | Security headers: strict CSP, HTTPS and WSS only | NFR Security | Must | S |
| B32 | Deploy client (Vercel), relay (Oracle Cloud VM with Caddy and systemd, deployed by GitHub Actions) and Supabase Postgres | | Must | L |
| B33 | README: what it is, architecture, how to run | | Must | S |
| B34 | Launch video, X post, LinkedIn post | | Must | S |

## 7. Not in the MVP

| Item | Covers |
| :--- | :--- |
| Typing indicator | R12 |

## 8. Cut order

If time runs short, cut in this order: B28, B27, B26, then neumorphic polish in B29 (keep plain components). Never cut B8 or B9.

## 9. Estimate

| Priority | Tasks | Hours |
| :--- | :--- | :--- |
| Must | 35 | ~73 |
| Should | 3 | ~3 |
| **Total** | **38** | **~76** |
