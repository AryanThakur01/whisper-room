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
| 5 | Go offline, come back, leave | B15, B16, B22 |
| 6 | Use names, verify, share the link | B35, B36, B25, B28 |
| 7 | Hit every error safely | B24, B17, B31 |
| 8 | Use the real design on any screen | B29, B30 |
| 9 | Ship it | B32, B33, B34 |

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

## Slice 5: Offline, return, leave

**Demo:** Bob closes his tab, Alice sends two messages, Bob returns and receives both; Alice leaves and Bob sees “other person left”.

| Layer | Work |
| :--- | :--- |
| web | Online and Offline in the header, `leave` on `pagehide` (B22); reconnect with `resume`; “other person left” notice |
| relay | `presence` pushes, queue up to 500 per person, `QUEUE_FULL`, `resume` replays queued `deliver` events (B15); `leave` deletes the chat, `peer_left` push (B16) |

## Slice 6: Names, verification, sharing

**Demo:** both enter names and see each other's in the header; the verify popup shows the same safety code in both tabs; the link copies with “Copied”.

| Layer | Work |
| :--- | :--- |
| web | Name input on start and join, sent as an encrypted `profile` payload (B35); verify popup (B36); copy link (B25); native Share on mobile (B28) |
| protocol | Plaintext payloads `profile` and `text`; safety code from both identity keys |

## Slice 7: Errors and hardening

**Demo:** a full link, an expired link, a tampered message and a flood of events each show the right screen or notice.

| Layer | Work |
| :--- | :--- |
| web | Error screens and notices: link full, link expired, key mismatch, message rejected (B24) |
| relay | Rate limits, 32 KB payload limit, origin check (B17) |
| both | Strict CSP, HTTPS and WSS only (B31) |

## Slice 8: Design

**Demo:** every screen uses the neumorphic components, passes WCAG AA contrast and works at phone width.

| Layer | Work |
| :--- | :--- |
| web | Design tokens and components (B29); responsive layout (B30) |

## Slice 9: Ship

**Demo:** the public link works from two phones.

| Work | Backlog |
| :--- | :--- |
| Deploy client, relay and database once the [pending items](../phase-04/pending.md) are settled | B32 |
| README: what it is, architecture, how to run | B33 |
| Launch video and posts | B34 |

A walking skeleton is normally deployed as soon as slice 1 works. Hosting is still pending, so slices run locally until it is settled; deploy at the first slice boundary after that, not at the end.

## Cut order

Unchanged from the [backlog](../phase-02/feature-backlog.md#8-cut-order): B28, B27, B26, then neumorphic polish in B29. Every slice still ends in a working demo after a cut.
