# Whisper Room: Ideation Doc

*A one week build · Gautam Mittal · December 2026*

## 1. The idea

Whisper Room is a working end to end encrypted chat app built from scratch on the Signal Protocol, the same protocol WhatsApp uses. A live side panel shows every key, every encryption step, and exactly what the server can and cannot see as messages fly.

**Pitch:** "I rebuilt WhatsApp's encryption from scratch so you can watch it work."

## 2. Why this project

* **Nobody shows encryption.** Every app says "messages are end to end encrypted" and moves on. Making it visible is the novelty.
* **It answers my own question:** how does WhatsApp's E2E chat actually work? Real curiosity keeps a one week build alive.
* **It signals depth.** Implementing a real cryptographic protocol is rare in student portfolios and reads as serious engineering.
* **It pairs with my other work.** Alongside building GPT from scratch, it builds a clear "I understand systems from first principles" story.

## 3. Audience and the reaction I want

| Audience | Reaction I want |
| :--- | :--- |
| Recruiters (tech and fintech) | "This person goes deep, not just tutorials." |
| Developers on X and GitHub | "Wait, how did you do that?" Stars and reposts. |
| Curious non tech people | "So that's what WhatsApp means by encrypted." |

Primary goal: **recruiters notice me.** Virality is a bonus.

## 4. How WhatsApp's encryption works (plain words)

**The setup.** When Bob installs the app, his phone creates a few key pairs:

* **Identity key:** his long term ID.
* **Signed prekey:** a medium term key, signed by the identity key so nobody can fake it.
* **One time prekeys:** a batch of single use keys.

He uploads only the *public* halves to the server as a "prekey bundle". Private keys never leave his phone.

**Step 1: X3DH (the handshake).** Alice wants to message Bob, who may be offline. She downloads his bundle and combines it with her own keys using 3 or 4 Diffie Hellman calculations. Both sides end up with the same secret without ever sending it. The server only ever held public keys, so it cannot compute the secret.

**Step 2: Double Ratchet (the messaging).** That shared secret seeds two ratchets:

* **Symmetric ratchet:** every message gets a brand new key derived from the previous one, and old keys are deleted. Steal today's key and you still cannot read yesterday's messages (**forward secrecy**).
* **DH ratchet:** every time the conversation switches direction, both sides mix in fresh Diffie Hellman keys. Steal a key and the attacker gets locked out again after the next reply (**self healing**, or post compromise security).

**What the server sees:** who is talking to whom, when, and the size of each message. It never sees the content. That metadata gap is part of the story the demo tells.

## 5. Features

### Must have (core)

* Two users (Alice and Bob) chatting in real time through a relay server.
* X3DH handshake implemented by me.
* Double Ratchet implemented by me, including out of order messages.
* Server stores only public prekey bundles and forwards ciphertext.

### The glass box panel (the hook)

* Split screen: normal chat on the left, live internals on the right.
* Timeline of every crypto event: key generated, DH computed, chain key advanced, message key used and deleted.
* "Server view" tab showing exactly what the server stores: gibberish plus metadata.
* Hover any message to see the key that encrypted it and confirm that key is now gone.

### Attack mode (the wow moment)

* A "Steal Bob's keys" button midway through the chat.
* Show the attacker failing to decrypt **past** messages (forward secrecy).
* Show the attacker reading **one** next message, then getting locked out after the reply turns the DH ratchet (self healing).
* A tampered message test: flip one byte in transit and watch decryption fail loudly.

### Stretch (only if time is left)

* Safety number check: compare key fingerprints, like WhatsApp's QR code screen.
* Side by side "naive encryption" mode with one fixed key, to show why ratchets matter.
* Group chat using sender keys.

## 6. Architecture

```
 Alice's browser                  Relay server                  Bob's browser
 ┌──────────────────┐          ┌─────────────────┐          ┌──────────────────┐
 │ Chat UI          │          │ Prekey bundles  │          │ Chat UI          │
 │ Glass box panel  │ ◀──────▶ │ (public only)   │ ◀──────▶ │ Glass box panel  │
 │ X3DH + Ratchet   │ WebSocket│ Ciphertext relay│ WebSocket│ X3DH + Ratchet   │
 │ Key store        │          │ Server view log │          │ Key store        │
 └──────────────────┘          └─────────────────┘          └──────────────────┘
        All crypto happens here         Sees no content          All crypto happens here
```

**Stack**

| Layer | Choice | Why |
| :--- | :--- | :--- |
| Crypto primitives | libsodium.js (X25519, Ed25519, HKDF, AEAD) | Never write raw primitives myself; implement the protocol on top |
| Protocol logic | TypeScript, written by me | This is the actual project |
| Frontend | React + Vite | Fast to build the split screen panel |
| Visualisation | Event bus from the crypto layer feeding the panel; Framer Motion for animation | Every crypto step emits an event, the panel just listens |
| Relay server | Node.js + WebSocket | Dumb by design: stores bundles, forwards blobs |
| Key storage | In memory (IndexedDB as stretch) | Keep scope tight |
| Tests | Vitest | Round trip, out of order, and attack scenarios |
| Hosting | Vercel (frontend) + Render or Fly.io (server) | Free tiers, live link for the launch |

**Repo layout**

```
whisper-room/
  packages/
    protocol/      x3dh.ts, ratchet.ts, keys.ts, events.ts, tests/
    client/        React app, chat UI, glass box panel, attack mode
    server/        WebSocket relay, prekey store, server view log
  docs/            protocol notes, diagrams, launch assets
  README.md
```

## 7. Seven day build plan

| Day | Focus | Done when |
| :--- | :--- | :--- |
| 1 | Learn: read the Signal X3DH and Double Ratchet specs, sketch the flow on paper | I can explain both on a whiteboard without notes |
| 2 | Keys and X3DH in the protocol package | Alice and Bob derive the same shared secret in a test |
| 3 | Double Ratchet | 100 messages round trip in a test, including out of order delivery |
| 4 | Relay server + basic chat UI | Two browser tabs chat encrypted through the server |
| 5 | Glass box panel + server view | Every crypto event animates live in the panel |
| 6 | Attack mode + polish + deploy | Live link works; steal keys demo behaves as designed |
| 7 | Launch: README, demo video, X thread, LinkedIn post | Everything published |

**Buffer rule:** if Day 3 slips, cut stretch features first, then animation polish. Never cut attack mode; it is the hook.

## 8. Launch plan

**Demo reel (45 to 60 seconds)**

1. Hook: "WhatsApp says your chats are encrypted. I rebuilt it to see what that actually means."
2. Alice sends "hi", the panel lights up with keys and ratchet steps.
3. Cut to server view: pure gibberish.
4. Hit "Steal Bob's keys": old messages stay locked.
5. Bob replies, the attacker gets locked out again. "It heals itself."
6. Close: "Open source, link in bio."

**X thread:** one tweet per concept (prekeys, X3DH, ratchet, self healing), each with a GIF from the panel. The last tweet links the repo and the live demo.

**GitHub README:** a GIF at the top, a plain words explainer, architecture diagram, how to run locally, and a clear "educational, not audited" note.

**LinkedIn (recruiter angle):** a short post on what I learned about security engineering, linking the demo. Pin the repo on GitHub and add it to my resume under projects.

## 9. Risks and scope cuts

| Risk | Mitigation |
| :--- | :--- |
| Crypto bugs that silently break security | Use libsodium for primitives, follow the Signal specs exactly, write tests for each property I claim |
| Overclaiming security | Label it "educational, not production ready" everywhere |
| Double Ratchet takes longer than a day | Ship without out of order handling first, add it after |
| Visual panel eats all the time | Start with a plain event log; animate only if Day 5 has spare hours |
| Deploy issues on launch day | Deploy a rough version on Day 4, not Day 7 |

## 10. Success criteria

* Live demo link that a stranger can use with zero setup.
* Attack mode clearly demonstrates forward secrecy and self healing.
* Tests pass for handshake, ratchet, out of order delivery, and tampering.
* README that a non developer can follow.
* Launched on X, LinkedIn, and Instagram within 7 days.

## 11. Open questions

* Browser only, or also a CLI version for developers?
* Should the attack mode be a guided story (step by step) or free play?
* Tagline for Whisper Room?
* Do I post daily build in public updates during the week, or only launch at the end?

## 12. Future extensions

### 12.1 Stranger Mode: talk to a random person, securely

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

### 12.2 Video Chat: Omegle style, but private

Extend Stranger Mode (and normal chats) to live video calls.

**How it would work**

* **WebRTC for the call:** browsers connect peer to peer, and WebRTC already encrypts media in transit (DTLS SRTP).
* **True end to end encryption:** when a call has to pass through a relay server (TURN or an SFU), add an extra encryption layer on each video frame using Insertable Streams with SFrame. The keys come from the existing Whisper Room session, so the relay only forwards scrambled frames.
* **Key verification on screen:** both users see the same short safety code or emoji set during the call, proving nobody is in the middle.
* **Glass box for video:** the panel shows frame keys rotating live and what the relay server sees, which is noise.

**Extra challenges**

* Real time moderation of video is far harder than text; on device nudity or violence detection would be essential before any public launch.
* NAT traversal and TURN server costs grow fast with users.
* Bandwidth and quality on Indian mobile networks.

### 12.3 Other ideas for later

* **Group chats** using sender keys (how WhatsApp groups work).
* **Disappearing messages** with a timer.
* **Mobile app** built with React Native, reusing the protocol package.
* **Multi device support:** the same account on phone and laptop, each device with its own keys.

## 13. References

* [WhatsApp Encryption Overview: Technical White Paper by Meta (primary protocol reference)](https://scontent.xx.fbcdn.net/v/t39.8562-6/871795314_1758118625263288_7193349538318804642_n.pdf?_nc_cat=111&ccb=1-7&_nc_sid=e280be&_nc_ohc=sZizcwHQwrQQ7kNvwGcUqoZ&_nc_oc=Adqn7yHWpgsTGRLiMW3Jh6y3-QeyFjzvrTIGFgP1DX9GZSPRCRHEVeq0XfHiG4yD81A&_nc_zt=14&_nc_ht=scontent.xx&_nc_gid=I2caKN23q-LpxDKYdwd9sA&_nc_ss=7b389&oh=00_AQVmihOGO_MA5cAEfddDtAH4kmcgQ9sJiocLzLTDxinNDQ&oe=6B1EA7B6) (signed CDN link, expires around 13 Dec 2026; keep a local copy in `docs/`)
* [Signal: The X3DH Key Agreement Protocol](https://signal.org/docs/specifications/x3dh/)
* [Signal: The Double Ratchet Algorithm](https://signal.org/docs/specifications/doubleratchet/)
* [libsodium documentation](https://libsodium.gitbook.io/doc/)
