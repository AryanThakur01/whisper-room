# Whisper Room: Build Plan (Walking Skeleton)

*Phase 5: Build · 15 December 2026*

From B10 onward the backlog is built as **vertical slices**: each slice goes through every layer (web → relay → database, using the protocol package) and ends with something you can click through in two browser tabs. Backlog IDs are unchanged; this page only sets their order and how each one is split.

## How a slice is built

1. **Demo first:** write down what you will see in two tabs when the slice works.
2. **Outside-in:** start at the screen, then the events or routes it needs, then the tables those need.
3. **Thin, then complete:** a slice builds only the part of a task it needs; the rest comes in a later slice.
4. **Test first** at every layer, as in [the conventions](README.md#conventions).

Events and errors follow the [API spec](../phase-04/api-spec.md); tables follow the [database schema](../phase-04/db-schema.md).

## Slices

| Slice | You can… | Backlog |
| :--- | :--- | :--- |
| 0 | *Setup and protocol (done)* | B1 to B9 |
| 1 | Create a chat and see its link | B37, B10, B12, B19 (thin) |
| 2 | Open the link and send “hi” | B13, B18, B20, B21 (thin) |
| 3 | Chat back and forth | B14, B21, B26 |
| 4 | Pick a lifetime and watch it expire | B11, B19, B23, B27, B38 |
| 5 | Keep chats across refreshes, from two pages | B18 complete, B15 (resume) |
| 6 | Go offline, come back, leave | B15, B16, B22 |
| 7 | Use names, verify, share the link | B35, B36, B25, B28 |
| 8 | Hit every error safely | B24, B17, B31 |
| 9 | Use the real design on any screen | B29, B30 |
| 10 | Ship it | B32, B33, B34 |

## Slice 1: Create a chat (the skeleton)

**Demo:** Alice clicks “Start chat”; a link with `#fingerprint` appears; the chat row is in Postgres.

| Layer | Work |
| :--- | :--- |
| web | Home with one button; `HostKeys.generate()`; connect with Socket.IO; emit `create`; show the link (B19 thin: default lifetime, no picker) |
| relay | Event validation and seat tracking (B10 thin); `create` answered with `chatId` and `expiresAt` (B12 thin: default lifetime only) |
| database | Postgres 17 in Docker, `drizzle-kit` migrations for `chats` and `participants`, Postgres timeouts from [pending](../phase-04/pending.md); `/healthz` checks the database (B37) |
| protocol | Already done: `HostKeys`, `toBundle`, `fingerprint` |

Also: `.env.example` for the relay and web app.

## Slice 2: Open the link and send “hi”

**Demo:** Bob opens the link in a second tab and sends “hi”; it appears in Alice's tab.

| Layer | Work |
| :--- | :--- |
| web | Session manager (B18); join flow: read `#fingerprint`, `get_bundle`, `X3dhInitiator.start`, `join` with the first envelope (B20); plain message list (B21 thin) |
| relay | `get_bundle`, `join` with one guest winning on `(chat_id, role)`, `CHAT_FULL`, `CHAT_NOT_FOUND`; `peer_joined` push; the first envelope delivered to Alice (B13) |
| database | Guest row in `participants`; `oneTimePreKey` removed from `host_bundle` on join |
| protocol | `X3dhResponder.accept`, `DoubleRatchet`, `Envelope` |

## Slice 3: Chat back and forth

**Demo:** Alice and Bob trade messages; each shows “sending” then “sent”.

| Layer | Work |
| :--- | :--- |
| web | Full chat screen: send box, 4,000 character limit (B21); message status (B26); `deliver` callback after decrypting |
| relay | `send` answered with `msgId`; `deliver`, whose callback deletes the queued row (B14) |
| database | `queued_messages` migration |

## Slice 4: Lifetime and expiry

**Demo:** Alice picks 1 hour; both tabs count down; at zero both show the expired screen.

| Layer | Work |
| :--- | :--- |
| web | Lifetime picker from config (B19 complete); time remaining and expired screen (B23); 5 minutes left notice (B27) |
| relay | `GET /api/config` (B11); `LIFETIME_NOT_ALLOWED` and the max check (B12 complete); expiry job every minute with `expired` push (B38) |

## Slice 5: Persistent chats on two pages

**Demo:** Alice starts a chat and lands on its chat page with a link and QR code; Bob scans the QR and joins; they chat. Both refresh: each sees the conversation again and new messages keep arriving. The main page lists Alice's chat under “Started by you” and Bob's under “Joined”.

Built in two parts, each ending in a working demo.

### 5a: Persistence (IndexedDB)

Each chat's keys, seat token and decrypted messages live in this browser's IndexedDB, encrypted, in one record per chat. A refresh restores every chat and reconnects it.

| Piece | Layer | Work |
| :--- | :--- | :--- |
| 5a.1 | protocol | Save and restore keys: `HostKeys` and the Double Ratchet state (root key, chains, skipped keys) to JSON and back. Tests: after a restore, decryption and encryption continue exactly where they stopped |
| 5a.2 | web | `ChatChannel` saves and restores itself: the host's keys before the guest's first message, the ratchet after |
| 5a.3 | web | `ChatVault`: one IndexedDB database; each chat stored as one record, encrypted with a non-extractable AES-GCM key kept in the same database. `put`, `get`, `list`, `delete` |
| 5a.4 | web | `ChatSessions` writes every change (new chat, peer, message, status) to the vault, restores every chat on load, drops expired ones, and deletes a chat's record when it ends |
| 5a.5 | relay | `resume { chatId, token }`: compares the token's hash with the seat (constant time), seats the connection, answers `role`, `expiresAt`, `peerJoined`, `peerOnline`, then delivers that seat's queued messages; `UNAUTHORIZED` or `CHAT_NOT_FOUND` otherwise (B15) |
| 5a.6 | web | On every connection, `resume` each stored chat, so a refresh or a dropped connection picks up where it left off |

### 5b: Two pages

The app ends with two pages: **main** (`/`) and **chat** (`/chat/$chatId`). The share link points at the chat page, which handles host and guest alike.

| Piece | Layer | Work |
| :--- | :--- | :--- |
| 5b.1 | web | The share link becomes `/chat/<chatId>#<fingerprint>` (was `/r/…`); `ShareLink.build` and `parse` change, the `/r/$chatId` route goes |
| 5b.2 | web | The chat page decides what to show from the vault and the link: no stored chat and a fingerprint → the guest's join step (and its failure screens); host before the guest arrives → waiting with link and QR; otherwise the conversation; ended chats → expired or not-open screens |
| 5b.3 | web | QR code of the share link on the host's waiting view, drawn in the browser (no outside service); scanning it with a phone camera opens the chat page |
| 5b.4 | web | Main page: start a chat (lifetime picker) and go straight to its chat page; two lists from the vault, “Started by you” and “Joined”, each row showing the other person, waiting or active, and time left; a row opens its chat |
| 5b.5 | web | Clean-up: the Join page, share ticket and `/r` route are removed; the router holds the two pages (plus `/components` in development) |

### Docs to update with this slice

* **PRD R19 / privacy promise:** from “nothing is stored” to “stored only on your device, encrypted, until the chat ends; the server never has your keys or messages”.
* **Technical design:** section 4 (link format), section 10.1 (session manager now persisted), section 10.5 (routes).
* **This plan and the phase 5 README** as pieces land.

### Decisions

1. **Encryption at rest:** yes, with a non-extractable AES-GCM browser key.
2. **QR scanning:** the phone's camera app opens the link; no in-app scanner.
3. **Two tabs:** one tab holds the chats (Web Locks); another shows "open in another tab".
4. **List labels:** "Started by you" and "Joined".

## Slice 6: Offline, return, leave

**Demo:** Bob closes his tab and Alice's header shows Offline; Alice sends two messages; Bob comes back, receives both and Alice sees Online. Alice taps End chat: Bob sees "The other person ended this chat" and it is gone from both main pages.

`resume` was built in slice 5. Closing or refreshing a tab never ends a chat; only End chat sends `leave` (R36).

| Piece | Layer | Work |
| :--- | :--- | :--- |
| 6.1 | relay | `presence { chatId, peer: online \| offline }` pushed to the other person when a seat's connection opens (`join`, `resume`) or closes (B15) |
| 6.2 | web | Online or Offline in the chat header and on each main page row; starts from `peerOnline` in the `join` and `resume` answers (R30) |
| 6.3 | relay | At most 500 queued messages per recipient; past that `send` answers `QUEUE_FULL` (B15) |
| 6.4 | web | `QUEUE_FULL` marks the message "Not sent" |
| 6.5 | relay | `leave { chatId }` from a seat holder deletes the chat (seats and queue go with it) and pushes `peer_left` (B16) |
| 6.6 | web | End chat on the chat page and on each main page row, after a confirmation; "The other person ended this chat" on `peer_left`; both remove the chat from memory and the vault (B22) |

## Slice 7: Names, verification, sharing

**Demo:** Alice enters her name and starts a chat; Bob enters his and joins; each sees the other's name in the header and on the main page. Both open Verify and see the same safety code. On a phone, Share opens the share sheet.

| Piece | Layer | Work |
| :--- | :--- | :--- |
| 7.1 | protocol | `SafetyCode.of(keyA, keyB)` per [technical design section 8](../phase-04/technical-design.md): both identity keys sorted, SHA-512, 12 groups of 5 digits. Tests: same code on both sides, different keys give a different code, a fixed test vector (B36) |
| 7.2 | protocol | Both identity keys readable from a running or restored ratchet (they are its associated data), so the code survives a refresh |
| 7.3 | web | Name field on the main page and the join step: up to 32 characters, trimmed, blank means "Guest". A "Remember my name on this device" checkbox, unticked by default; unticking deletes the saved name (B35) |
| 7.4 | web | Names travel end to end encrypted: the guest's first message carries its `profile`; the host sends its own `profile` as soon as the guest's first message arrives (R39) |
| 7.5 | web | Names wherever "Guest" shows today: chat header, main page rows, end screens. A received name is checked again (length, characters) and shown only as text |
| 7.6 | web | Verify in the chat header: a popup with the safety code and how to compare it (R40) |
| 7.7 | web | Share next to Copy where the browser has a native share sheet, hidden elsewhere (B28); Copy with "Copied" already exists (B25) |

**Decisions:** the host's name is not put in the link (the join step stays "You're invited to a private chat"); names can't be changed during a chat.

## Slice 8: Errors and hardening

**Demo:** another site can't connect to the relay; a flood of `send` gets `RATE_LIMITED` while normal chatting never notices; a tampered message shows a notice instead of vanishing; the app is served under a strict Content Security Policy.

Already in place: the link full, link expired and key mismatch screens (join step), and the 32 KB payload limit.

| Piece | Layer | Work |
| :--- | :--- | :--- |
| 8.1 | relay | Origin check: a WebSocket connection is accepted only from `CLIENT_ORIGIN` (B17) |
| 8.2 | relay | Rate limits per connection, as in [API spec section 7](../phase-04/api-spec.md): `create` 5 a minute; `get_bundle`, `join`, `resume`, `leave` 20 a minute; `send` 10 a second, bursts of 20; answered `RATE_LIMITED` (R26) |
| 8.3 | relay | A cap on all events per connection, so a client flooding unknown or malformed events is disconnected; the 32 KB limit stays (R27) |
| 8.4 | web | `RATE_LIMITED` is retried quietly with a short back-off; if it persists the message shows "Not sent" |
| 8.5 | web | A message that can't be decrypted shows "A message couldn't be read and was dropped", at most once every few seconds (B24) |
| 8.6 | both | Strict CSP and HSTS for the web app (set in Vite for dev and preview, written down for the host); the relay sends the same protective headers (B31) |

## Slice 9: Design

**Demo:** every screen looks right and works at phone and desktop width, in clay and neumorphism, light and dark; colours pass WCAG AA; everything works from the keyboard.

The clay and neumorphism themes, the components and the responsive layout already existed (B29, B30), so this slice audits and polishes them.

| Piece | Work |
| :--- | :--- |
| 9.1 | Contrast test: every text and control colour pair, in both themes and both modes, against WCAG AA (4.5:1 text, 3:1 focus ring and status dot) |
| 9.2 | Screen audit, `pnpm audit:screens` in `apps/web`: headless Chrome walks a host and a guest through every screen at 390 and 1440 px and writes one contact sheet per screen with all four looks. Run on demand against `pnpm dev` |
| 9.3 | Fixes from the audit: the chat header fits a phone (smaller avatar, clock icon for the time left), tidier waiting line, a deeper neumorphism red for contrast |
| 9.4 | Keyboard: reading-order Tab on the main page, Verify and End chat open with Enter, keep focus inside, close on Escape and return focus; the share-link field gets a visible focus ring |
| 9.5 | Reduced motion: smooth scrolling and press or hover transitions follow the system setting, as the floating shapes and waiting dots already did |

## UI redesign (after slice 9)

**Demo:** on desktop, your chats, the open chat and its details sit side by side under a real navbar; on a phone, one screen at a time with ⋮ menus. The main page explains the Signal Protocol and links to the code. Light and dark, compact and professional clay. Mockup: the "Whisper Room redesign" design canvas.

| Piece | Work |
| :--- | :--- |
| R.1 | New clay tokens, light and dark: warm base, one indigo accent, soft layered shadows; new `line`, `success`, `warning`, `danger-soft`; all pairs in the contrast test |
| R.2 | Compact buttons (36 to 48 px), cards and inputs; a ⋮ dropdown menu (Radix, non-modal so a dialog opened from it leaves the page usable) |
| R.3 | Navbar (home, How it works, Security, GitHub, light/dark, New chat; ⋮ on phones) and the app shell (chats, main, details) on the same two routes |
| R.4 | Chat sidebar: search, All/Started/Joined, rows with last message, presence, a time-left bar and a ⋮ End chat |
| R.5 | Conversation header with Verify and ⋮; restyled bubbles and composer; details panel (time ring, safety code, protection, End chat); dialogs return focus to whatever opened them |
| R.6 | Waiting view: QR, link with Copy, Share, what happens next, Cancel |
| R.7 | Landing on the main page: hero with the start form, how it works, the X3DH and Double Ratchet explainer, Verify, open source with the GitHub and portfolio links |
| R.8 | Screen audit in clay light and dark at 390 and 1440 px; on a phone an open chat takes the whole screen |

Neumorphism is parked: its theme still exists but the navbar only offers light and dark.

## Slice 10: Ship

**Demo:** the public link works from two phones.

| Work | Backlog |
| :--- | :--- |
| Deploy client, relay and database once the [pending items](../phase-04/pending.md) are settled | B32 |
| README: what it is, architecture, how to run | B33 |
| Launch video and posts | B34 |

A walking skeleton is normally deployed as soon as slice 1 works. Hosting is still pending, so slices run locally until it is settled; deploy at the first slice boundary after that, not at the end.

## Cut order

Unchanged from the [backlog](../phase-02/feature-backlog.md#8-cut-order): B28, B27, B26, then neumorphic polish in B29. Every slice still ends in a working demo after a cut.
