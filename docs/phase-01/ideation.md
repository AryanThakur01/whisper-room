# Whisper Room: Ideation Doc

*A one week build · Aryan Thakur · December 2026*

## 1. The idea

Whisper Room is a production end to end encrypted chat app built from scratch on the Signal Protocol, the same protocol WhatsApp uses. The first release is private one to one chat. The product is heading towards talking to random strangers, first by text and then by video call, with nobody in between able to read or watch.

**Pitch:** "Talk to strangers privately: end to end encrypted chat and video calls, on the Signal Protocol built from scratch."

## 2. How WhatsApp's encryption works (plain words)

**The setup.** When Bob installs the app, his phone creates a few key pairs:

* **Identity key:** his long term ID.
* **Signed prekey:** a medium term key, signed by the identity key so nobody can fake it.
* **One time prekeys:** a batch of single use keys.

He uploads only the *public* halves to the server as a "prekey bundle". Private keys never leave his phone.

**Step 1: X3DH (the handshake).** Alice wants to message Bob, who may be offline. She downloads his bundle and combines it with her own keys using 3 or 4 Diffie Hellman calculations. Both sides end up with the same secret without ever sending it. The server only ever held public keys, so it cannot compute the secret.

**Step 2: Double Ratchet (the messaging).** That shared secret seeds two ratchets:

* **Symmetric ratchet:** every message gets a brand new key derived from the previous one, and old keys are deleted. Steal today's key and you still cannot read yesterday's messages (**forward secrecy**).
* **DH ratchet:** every time the conversation switches direction, both sides mix in fresh Diffie Hellman keys. Steal a key and the attacker gets locked out again after the next reply (**self healing**, or post compromise security).

**What the server sees:** who is talking to whom, when, and the size of each message. It never sees the content.

## 3. Features

1. Start a chat: open the app, get a share link.
2. Join a chat: open the link to connect with the person who shared it.
3. One to one text chat in real time.
4. X3DH handshake to set up the shared secret.
5. Double Ratchet: a new key for every message, with old keys deleted.
6. Out of order messages decrypt correctly.
7. Tampered messages are rejected.
8. Replayed and duplicate messages are rejected.
9. Relay server that stores only public prekey bundles and forwards ciphertext.
10. Keys and messages live in memory; closing the tab ends the chat.
11. Neumorphic chat UI.
12. Chats expire after a lifetime the host picks, up to a maximum set on the server (24 hours today, configurable later).

## 4. Architecture

```
 Alice's browser                  Relay server                  Bob's browser
 ┌──────────────────┐          ┌─────────────────┐          ┌──────────────────┐
 │ Chat UI          │          │ Prekey bundles  │          │ Chat UI          │
 │ Session manager  │ ◀──────▶ │ (public only)   │ ◀──────▶ │ Session manager  │
 │ X3DH + Ratchet   │ WebSocket│ Ciphertext relay│ WebSocket│ X3DH + Ratchet   │
 │ Key store        │          │ No private keys │          │ Key store        │
 └──────────────────┘          └─────────────────┘          └──────────────────┘
        All crypto happens here         Sees no content          All crypto happens here
```

**Designed to grow**

The MVP builds a single chat, but the code is structured so these can be added later without a rewrite:

* **Multiple chats per person:** every chat is its own session with its own id, keys and ratchet state. Nothing assumes one chat per tab or per user.
* **Stranger matching:** the protocol and the relay don't care how two people were paired. Today a share link pairs them; later a matchmaking queue can create the same kind of chat between two strangers.
* **Relay keyed by chat id:** the server routes messages by chat id and participant, not by a global user, so it can carry many chats at once.
* **Lifetime stored per chat:** each chat has its own expiry time in Postgres. Longer or permanent chats are a server config change; the client would add encrypted local storage for keys.

**Stack**

| Layer | Choice | Why |
| :--- | :--- | :--- |
| Crypto primitives | libsodium.js (X25519, Ed25519, HKDF, AEAD) | Never write raw primitives myself; implement the protocol on top |
| Protocol logic | TypeScript, written by me | This is the actual project |
| Frontend | React + Vite | Fast to build the chat UI |
| UI style | Neumorphism (soft UI): raised and inset surfaces from paired light and dark shadows on one base colour | Soft, tactile look that sets it apart from a stock chat app |
| Relay server | Node.js + WebSocket | Dumb by design: stores bundles, forwards blobs |
| Database | Postgres (managed: Neon, Supabase or Render) | Chat metadata, public bundles and held ciphertext survive restarts and deploys; lifetime is a column, so longer or permanent chats later need no migration |
| Key storage (client) | In memory, in the tab | Keep scope tight |
| Tests | Vitest | Round trip, out of order, tampering, replay and key compromise scenarios |
| Hosting | Vercel (frontend) + Render or Fly.io (server) + managed Postgres | Free tiers, live link for the launch |

**Repo layout**

```
whisper-room/
  packages/
    protocol/      x3dh.ts, ratchet.ts, keys.ts, tests/
    client/        React app, neumorphic chat UI
    server/        WebSocket relay, Postgres access, expiry job
  docs/            protocol notes, diagrams, launch assets
  README.md
```

## 5. Seven day build plan

| Day | Focus | Done when |
| :--- | :--- | :--- |
| 1 | Protocol design: key types, message formats and the handshake flow, based on the Signal X3DH and Double Ratchet specs | Design written in `docs/` |
| 2 | Keys and X3DH in the protocol package | Alice and Bob derive the same shared secret in a test |
| 3 | Double Ratchet | 100 messages round trip in a test, including out of order delivery |
| 4 | Relay server + basic chat UI | Two browser tabs chat encrypted through the server |
| 5 | Hardening: tampering, replay, online and offline status, error handling | Security behaviour tests pass; a person who goes offline and comes back gets their held messages |
| 6 | Neumorphic UI polish + deploy | Live link works and the UI is finished |
| 7 | Launch: README, launch video, X post, LinkedIn post | Everything published |

**Buffer rule:** if Day 3 slips, cut UI polish first. Never cut the security behaviour tests.

## 6. Launch plan

**Launch video (45 to 60 seconds)**

1. Opening: "Private chat from a link. No account, nothing stored, end to end encrypted."
2. Alice and Bob chat in two browsers through the live relay.
3. Cut to the relay's logs: it only ever holds ciphertext.
4. Tease what's next: random stranger chats, then encrypted video calls.
5. Close: "Open source, link in bio."

**X post:** the launch video with links to the live app and the repo.

**GitHub README:** a GIF at the top, what Whisper Room is, the architecture diagram, and how to run locally.

**LinkedIn:** a launch post linking the live app and the repo.

## 7. Risks and scope cuts

| Risk | Mitigation |
| :--- | :--- |
| Crypto bugs that silently break security | Use libsodium for primitives, follow the Signal specs exactly, write tests for each property I claim |
| Overclaiming security | Claim only properties that have tests |
| Double Ratchet takes longer than a day | Ship without out of order handling first, add it after |
| UI polish eats all the time | Build plain components first; add neumorphic styling only if Day 6 has spare hours |
| Deploy issues on launch day | Deploy a rough version on Day 4, not Day 7 |

## 8. Success criteria

* Live link that a new user can use with zero setup.
* Two browsers chat end to end encrypted through the deployed relay.
* Tests pass for handshake, ratchet, out of order delivery, tampering, replay, and key compromise.
* README with what it is, the architecture, and how to run it.
* Launched on X, LinkedIn, and Instagram within 7 days.

## 9. Where the product is heading

The week one release is the foundation: private one to one encrypted chat. The product direction is private conversations with strangers, random text chats first and then video calls, built on the same protocol package and relay.

### 9.1 Stranger Mode: talk to a random person, securely

Hit "Find someone" and Whisper Room pairs you with a random online user. The chat is end to end encrypted from the first message, so even the matchmaking server never sees what strangers say to each other.

**How it would work**

* **Throwaway identities:** each session generates fresh identity and prekeys that are deleted when the chat ends. No account, no phone number, nothing that links two sessions to the same person.
* **Matchmaking queue:** the server only pairs two waiting users and swaps their public prekey bundles. After that it just relays ciphertext, same as normal Whisper Room.
* **Ephemeral by default:** messages vanish when either person leaves; keys are wiped from memory.
* **Optional interest tags:** match on shared tags (cricket, coding, finance) without revealing anything else.
* **"Skip" button:** ends the session, destroys keys, and drops you back into the queue.

**The hard problem: safety without reading messages**

Anonymous chat with strangers attracts abuse. Omegle shut down in 2023 largely because of this. E2E makes moderation harder because the server cannot read content. Ideas to explore:

* **Message franking:** the reporter can prove to the server what a specific message said, without the server reading every chat. Facebook Messenger uses a version of this for reported encrypted messages.
* **On device filtering:** a small classifier on the user's own device warns before showing harmful content; nothing leaves the device.
* **Age gate and rate limits:** 18+ only, cap on skips per minute, cooldown after reports.
* **Reputation without identity:** anonymous tokens that let repeat offenders be blocked without tracking who anyone is.

### 9.2 Video Chat: Omegle style, but private

Extend Stranger Mode (and normal chats) to live video calls.

**How it would work**

* **WebRTC for the call:** browsers connect peer to peer, and WebRTC already encrypts media in transit (DTLS SRTP).
* **True end to end encryption:** when a call has to pass through a relay server (TURN or an SFU), add an extra encryption layer on each video frame using Insertable Streams with SFrame. The keys come from the existing Whisper Room session, so the relay only forwards scrambled frames.
* **Key verification on screen:** both users see the same short safety code or emoji set during the call, proving nobody is in the middle.

**Extra challenges**

* Real time moderation of video is far harder than text; on device nudity or violence detection would be essential before any public launch.
* NAT traversal and TURN server costs grow fast with users.
* Bandwidth and quality on Indian mobile networks.

### 9.3 Other ideas for later

* **Group chats** using sender keys (how WhatsApp groups work).
* **Disappearing messages** with a timer.
* **Mobile app** built with React Native, reusing the protocol package.
* **Multi device support:** the same account on phone and laptop, each device with its own keys.

## 10. References

* [WhatsApp Encryption Overview: Technical White Paper by Meta (primary protocol reference)](https://scontent.xx.fbcdn.net/v/t39.8562-6/871795314_1758118625263288_7193349538318804642_n.pdf?_nc_cat=111&ccb=1-7&_nc_sid=e280be&_nc_ohc=sZizcwHQwrQQ7kNvwGcUqoZ&_nc_oc=Adqn7yHWpgsTGRLiMW3Jh6y3-QeyFjzvrTIGFgP1DX9GZSPRCRHEVeq0XfHiG4yD81A&_nc_zt=14&_nc_ht=scontent.xx&_nc_gid=I2caKN23q-LpxDKYdwd9sA&_nc_ss=7b389&oh=00_AQVmihOGO_MA5cAEfddDtAH4kmcgQ9sJiocLzLTDxinNDQ&oe=6B1EA7B6) (signed CDN link, expires around 13 Dec 2026; keep a local copy in `docs/`)
* [Signal: The X3DH Key Agreement Protocol](https://signal.org/docs/specifications/x3dh/)
* [Signal: The Double Ratchet Algorithm](https://signal.org/docs/specifications/doubleratchet/)
* [libsodium documentation](https://libsodium.gitbook.io/doc/)
