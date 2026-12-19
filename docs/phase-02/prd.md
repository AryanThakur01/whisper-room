# Whisper Room: Product Requirements Document (MVP)

*Phase 2: Definition · Owner: Aryan Thakur · Status: Draft · 10 December 2026*

Related: [Ideation doc](../phase-01/ideation.md) · [Phases](../phases.md)

## 1. Overview

**Product.** Whisper Room is a web app for private one to one chats. One person opens the app and gets a link, the other opens the link, and they are talking over end to end encryption built on the Signal Protocol (X3DH + Double Ratchet). There are no accounts, and a chat is stored only on the devices of its two people, encrypted, until it ends; every chat expires after a lifetime the host picks, up to a maximum set on the server (24 hours today).

**MVP goal.** Ship a working, deployed, end to end encrypted one to one chat that a stranger can use from a link with zero setup, and that is structured to grow into multiple chats and stranger matching later.

## 2. Users

| User | Need |
| :--- | :--- |
| **Host** | Wants to start a private conversation quickly and send someone a link to it |
| **Guest** | Received a link and wants to join with no sign up, install or setup |

## 3. Goals and non goals

**Goals**

* Two people can chat in real time from a share link, with no account.
* The relay server can never read message content: it only ever holds public keys and ciphertext.
* Every security property we claim (forward secrecy, self healing, tamper and replay rejection) is backed by a test.
* Live on a public URL, with the code and a launch video published on X.

**Non goals (for the MVP)**

* Accounts, login, usernames or contact lists.
* Saving anything: no message history, no storage across tab reloads.
* More than one chat at a time, group chats, multiple devices.
* Stranger matching, video or voice calls, file or image sharing.
* Native mobile apps.

## 4. User flows

**Host**

1. Opens the app, enters a display name, picks how long the chat lasts (1, 6, 12 or 24 hours today), and clicks **Start a chat**.
2. Gets a share link and copies it.
3. Waits on the "Waiting for the other person to join" screen.
4. Guest joins and the chat opens.

**Guest**

1. Opens the link and sees how long the chat has left.
2. Enters a display name and clicks **Join chat**.
3. The handshake runs ("Securing the session") and the chat opens.

**Ending**

* Either person clicks **End chat** (with confirmation) or closes the tab. The other person sees "The other person left", and the chat ends for both.
* Or the chat's lifetime runs out, and it ends for both: "This chat has expired".

## 5. Requirements

Priority uses MoSCoW: **Must** ships in the MVP; **Should** ships if time allows; **Won't** is explicitly out of the MVP.

### 5.1 Start and join

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| R1 | The host can start a chat with one click and gets a share link | Must |
| R2 | The share link contains a random chat id (at least 128 bits) and, after the `#`, a fingerprint of the host's identity key. The `#` part is never sent to the server | Must |
| R3 | The guest's browser checks the host's key against the fingerprint in the link before the handshake, and stops with a warning if they don't match | Must |
| R4 | The chat locks once the guest joins. A third person opening the link sees "This chat is full" | Must |
| R5 | If the host leaves before anyone joins, the link stops working and shows "This link has expired" | Must |
| R6 | A "Copy link" button with "Copied" confirmation | Must |
| R7 | A native "Share" button on mobile (Web Share API) | Should |

### 5.2 Messaging

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| R8 | Both people can send and receive text messages in real time | Must |
| R9 | Messages are up to 4,000 characters; longer input is blocked in the composer | Must |
| R10 | Each outgoing message shows its status: sending, then sent once the server confirms it | Should |
| R11 | A notice shows when the other person has left, and the composer is disabled | Must |
| R12 | Typing indicator | Won't |

### 5.3 Encryption

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| R13 | X3DH handshake sets up the shared secret, using the host's identity key, signed prekey and one time prekey | Must |
| R14 | Double Ratchet encrypts every message with its own key; used keys are deleted | Must |
| R15 | The DH ratchet turns whenever the conversation changes direction (self healing) | Must |
| R16 | Messages that arrive out of order decrypt correctly. At most 1,000 skipped message keys are kept per chat | Must |
| R17 | Tampered messages (any changed byte in header or ciphertext) fail to decrypt and are discarded, with a notice in the chat | Must |
| R18 | Replayed or duplicate messages are discarded | Must |
| R19 | Private keys, ratchet state and messages are stored only on the person's device, encrypted with a browser key that can't be exported, and are wiped when the chat ends; the server never has them | Must |
| R20 | Cryptographic primitives come from libsodium (X25519, Ed25519, HKDF SHA 256, XChaCha20 Poly1305); the protocol logic is ours | Must |

### 5.4 Relay server

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| R21 | Stores only, in Postgres: chat id, the host's public prekey bundle, created and expiry times, participants and their presence, and held ciphertext for an offline person. Live connections are tracked in memory | Must |
| R22 | Forwards ciphertext between the two people in a chat and deletes it as soon as the recipient acknowledges it | Must |
| R23 | Routes by chat id and participant, never by a global user (so multiple chats and stranger matching can be added later) | Must |
| R24 | If a person goes offline, messages for them are held until they come back or the chat expires, up to 500 messages | Must |
| R25 | Deletes everything about a chat as soon as it ends | Must |
| R26 | Rate limits chat creation and message sending per connection | Must |
| R27 | Rejects frames above a maximum size | Must |

### 5.5 Interface

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| R28 | Neumorphic (soft UI) style across all screens | Must |
| R29 | Screens: Home (with lifetime picker), Share link, Join, Chat, End chat confirmation, Chat ended, Chat expired, Link full, Link expired, Verify popup | Must |
| R30 | The chat header shows the other person as Online or Offline | Must |
| R31 | Works on desktop and mobile browsers | Must |

### 5.6 Chat lifetime and exits

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| R32 | When starting a chat, the host picks its lifetime from the options the server offers. Today: 1, 6, 12 or 24 hours, default 24 hours | Must |
| R33 | The lifetime counts from when the chat is created. The server sets the expiry time and enforces it, rejecting any request above its maximum. The expiry time is stored per chat, so longer or permanent lifetimes later need only a config change | Must |
| R37 | The maximum lifetime, the options offered and the default are server configuration, not hard coded. The client fetches them from the server, so they can be changed or extended later without a client release | Must |
| R34 | The join screen and the chat header show the time remaining; a notice appears when 5 minutes are left | Must |
| R35 | At expiry the server closes both connections and deletes the chat; both tabs wipe keys and messages and show "This chat has expired" | Must |
| R36 | Either person can end the chat with End chat, after a confirmation; it is deleted for both and the other person is told immediately. Closing or refreshing the tab does not end it: the other person sees Offline | Must |

### 5.7 Display names and verification

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| R38 | Each person enters a display name when starting or joining (up to 32 characters; "Guest" if left blank). Each sees the other's name in the chat header | Must |
| R39 | Display names are exchanged end to end encrypted inside the chat; the server never sees them | Must |
| R40 | A "Verify" button in the chat header opens a popup with a safety code computed from both identity keys. Both people see the same code and can compare it outside the app | Must |

## 6. Non functional requirements

| Area | Requirement |
| :--- | :--- |
| **Privacy** | The server never receives plaintext, private keys, display names or the link fingerprint. Server logs contain no message content or ciphertext |
| **Security** | Strict Content Security Policy; HTTPS and WSS only; no third party scripts on the chat pages |
| **Performance** | Encrypt + decrypt under 5 ms per message on a mid range laptop; message delivery under 300 ms (p95) on the deployed relay; handshake completes in under 1 second |
| **Reliability** | A dropped connection that comes back before the chat expires resumes the same session without losing messages. Chats and held messages survive server restarts and deploys, because their state is in Postgres |
| **Browser support** | Latest two versions of Chrome, Firefox, Safari and Edge, on desktop and mobile |
| **Accessibility** | Text and controls meet WCAG AA contrast (neumorphism needs care here); visible focus states; fully usable by keyboard |
| **Scalability** | Chat state is keyed by chat id so the relay can carry many simultaneous chats and later support multiple chats per person and stranger matching without a rewrite |

## 7. Edge cases

| Case | Expected behaviour |
| :--- | :--- |
| Third person opens a link that is in use | "This chat is full" screen |
| Host closes the tab before the guest joins | Guest sees "This link has expired" |
| Fingerprint in the link doesn't match the key from the server | Handshake stops; guest sees a warning that the chat could not be secured |
| Either person refreshes the tab | Keys are gone, so the chat ends; the other person sees that they left |
| Connection drops | The other person sees them as Offline; when they come back they show as Online and held messages arrive |
| Browser crashes or the device dies (no leave signal) | The other person sees them as Offline until they end the chat or it expires |
| Chat reaches the end of its lifetime | Ends for both: "This chat has expired" |
| A tab comes back online after the chat expired | "This chat has expired" |
| Guest opens the link after the chat expired | "This link has expired" |
| Message fails verification | Discarded; notice "A message failed verification and was discarded" |
| Same link opened in a second tab by the host | Treated as a third person: "This chat is full" |

## 8. Success metrics

| Metric | Target |
| :--- | :--- |
| The live app works end to end from a fresh browser with zero setup | Yes, before launch |
| Security tests (handshake, ratchet, out of order, tampering, replay, key compromise) | 100% passing in CI |
| Server never stores plaintext or private keys | Verified by inspecting server state and logs in a test |
| Launch published (repo, launch video, X post) | Within the build week |
| Chats started in the first week after launch | Track as a count (no personal data) |

## 9. Release scope

**In the MVP:** everything marked **Must** in section 5.

**After the MVP** (see [ideation section 9](../phase-01/ideation.md#9-where-the-product-is-heading)):

1. Multiple chats at once
2. Stranger Mode (random matching)
3. Video calls
4. Group chats, disappearing messages, multiple devices, mobile app

## 10. Dependencies

* libsodium.js for cryptographic primitives.
* Vercel for the frontend and an Oracle Cloud Always Free VM for the relay (WebSocket support required).
* Supabase for Postgres.
* A domain with HTTPS.
