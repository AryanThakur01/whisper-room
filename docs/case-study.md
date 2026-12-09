# Case Study Template: Whisper Room

> **How to use this template:**
>
> * Every section has a guidance block (the quoted text starting with **What to add**). Fill in the section, then delete the guidance block.
> * Text in `[square brackets]` is a placeholder. Replace it with your real details.
> * Use real numbers wherever you can (timings, test counts, message sizes). Numbers make a case study believable; adjectives do not.
> * Write as if explaining to a smart engineer who has never seen your project. Short sentences, plain words.
> * Diagrams use Mermaid, which GitHub renders automatically inside markdown.

# Whisper Room: Building WhatsApp Style Encryption From Scratch

## Summary

| | |
| :--- | :--- |
| **What** | A browser chat app that implements the Signal Protocol (X3DH + Double Ratchet) from scratch, the same protocol WhatsApp uses |
| **My role** | Solo developer: design, protocol implementation, frontend, backend, launch |
| **Timeline** | 9 Dec 2026 to 15 Dec 2026 (one week build) |
| **Stack** | TypeScript, libsodium.js, React, Vite, TanStack Router, Tailwind CSS, Node.js, WebSocket, Vitest, GitHub Actions |
| **Links** | [Repo](https://github.com/AryanThakur01/whisper-room) · [Demo video] · [Live demo] |

**TL;DR:** [3 to 4 sentences covering the problem, what you built, the hardest part, and the result.]

> **What to add:** The whole case study in 30 seconds. Many readers stop here, so it must stand alone.
>
> **How:** Write this section LAST, after everything else is done. Pull the single most impressive result into the TL;DR.
>
> **Example:** "Whisper Room is a browser chat app implementing the Signal Protocol (X3DH and Double Ratchet) from scratch. An attack mode demonstrates forward secrecy by stealing keys mid conversation. The protocol layer has [N] tests covering out of order delivery and tampering, and encrypts a message in [X] ms."

## 1. Context and Problem

End to end encryption protects the daily conversations of billions of people on WhatsApp and Signal, yet to the person using it, it is a single line of grey text: "Messages are end to end encrypted." The keys, the handshake, and the ratchets that make that sentence true run silently on the phone. Users have to take the promise on trust, and even most developers have never seen the Signal Protocol work step by step. Specs and white papers explain it, but they are dense.

Whisper Room set out to answer three concrete questions by building the protocol from scratch. What does the server actually see when two people chat? How can two people agree on a secret key when one of them is offline? And if an attacker steals a device's keys in the middle of a conversation, what can they read: the past, the future, or neither?

## 2. Goals and Non Goals

**Goals**

* [Goal 1]
* [Goal 2]
* [Goal 3]

**Non goals**

* [Non goal 1]
* [Non goal 2]

> **What to add:** What the system must achieve, and what you deliberately chose NOT to do.
>
> **How:** Goals should be checkable ("two users exchange messages that the server cannot decrypt"), not vague ("make it secure"). Non goals show judgment and scope control, which is exactly what real engineering teams write in design docs.
>
> **Example non goals:** "Not production audited cryptography." "No multi device support in v1." "No message persistence; chats live in memory."

## 3. Requirements and Threat Model

### 3.1 Functional requirements

* [Users can start a session with someone who is offline]
* [Messages arrive and decrypt even when delivered out of order]

### 3.2 Non functional requirements

| Requirement | Target | Why |
| :--- | :--- | :--- |
| [Encryption time per message] | [< 5 ms] | [Must feel instant] |
| [Message delivery latency on localhost] | [< 50 ms] | [Real time chat] |
| [Server knowledge of content] | [Zero] | [Core promise of E2E] |

### 3.3 Threat model

| Attacker | What they can do | What Whisper Room guarantees |
| :--- | :--- | :--- |
| Curious server | Reads everything it stores and relays | [Cannot read message content] |
| Network eavesdropper | Captures all traffic | [Sees only ciphertext] |
| Attacker who steals a device's current keys | [Reads keys from memory at one moment] | [Past messages stay safe (forward secrecy); future ones become safe after the next reply (post compromise security)] |
| Attacker who tampers with messages | [Flips bytes in transit] | [Tampering is detected and the message is rejected] |

**Out of scope:** [Metadata protection (who talks to whom), compromised endpoints at all times, side channel attacks.]

> **What to add:** For a security system, the threat model is the most important section. It states exactly who you defend against and what you promise.
>
> **How:** List each attacker, their capability, and your guarantee. Be honest about what is out of scope; a clearly stated limitation builds more trust than an overclaim.

## 4. Solution Overview

```mermaid
flowchart LR
    A[Alice's browser<br/>Chat UI<br/>X3DH + Double Ratchet] <-- ciphertext over WebSocket --> S[Relay server<br/>Public prekey bundles<br/>Forwards blobs only]
    S <-- ciphertext over WebSocket --> B[Bob's browser<br/>Chat UI<br/>X3DH + Double Ratchet]
```

[2 to 3 paragraphs explaining the components and what each one is responsible for.]

> **What to add:** The big picture: components, what each does, and how data flows between them.
>
> **How:** One diagram, then one short paragraph per component. Emphasise the key design idea: all crypto runs on clients and the server is deliberately "dumb".

## 5. Deep Dive: How a Message Travels

### 5.1 Session setup (X3DH)

```mermaid
sequenceDiagram
    participant Bob
    participant Server
    participant Alice
    Bob->>Server: Upload public prekey bundle
    Alice->>Server: Request Bob's bundle
    Server-->>Alice: Bob's identity key, signed prekey, one time prekey
    Alice->>Alice: Compute shared secret (3 to 4 DH operations)
    Alice->>Server: First message + her ephemeral public key
    Server-->>Bob: Forward
    Bob->>Bob: Compute the same shared secret
```

[Explain each step in plain words.]

### 5.2 Messaging (Double Ratchet)

[Explain the symmetric ratchet and the DH ratchet. Add a diagram.]

### 5.3 Data formats

```json
{
  "header": { "dhPublicKey": "[base64]", "previousChainLength": 0, "messageNumber": 3 },
  "ciphertext": "[base64]"
}
```

> **What to add:** The technical heart. Show you understand the protocol, not just that you used it.
>
> **How:** Use sequence diagrams for flows and real data structures from your code. Explain WHY each step exists (for example, why one time prekeys exist), not only what happens. Link to the Signal specs for full detail instead of copying them.

## 6. Key Design Decisions and Tradeoffs

| Decision | Options considered | Chosen | Why | Tradeoff accepted |
| :--- | :--- | :--- | :--- | :--- |
| Crypto primitives | Write my own, WebCrypto, libsodium.js | [libsodium.js] | [Audited, has X25519 and Ed25519] | [Extra bundle size] |
| Where crypto runs | Server, client | [Client only] | [Server must never see keys] | [More complex client] |
| Transport | HTTP polling, WebSocket | [WebSocket] | [Real time, simple] | [Connection management] |
| Message storage | Database, in memory | [In memory] | [Scope; less data to protect] | [Messages lost on refresh] |

> **What to add:** The 4 to 6 most important choices you made. This is the section senior engineers read most closely.
>
> **How:** For each decision, list the real alternatives and an honest tradeoff. "Every choice has a cost" is the mindset. This format is borrowed from Architecture Decision Records (ADRs) used in industry.

## 7. Implementation Highlights

**Project structure**

```
whisper-room/
  packages/protocol/   [X3DH, ratchet, keys, events]
  packages/client/     [React app, chat UI, attack mode]
  packages/server/     [WebSocket relay, prekey store]
```

**Highlight 1: [e.g. Handling out of order messages]**

```ts
// [Short, real snippet from your code, 10 to 20 lines max]
```

[Explain what the code does and why it is interesting.]

**Highlight 2: [e.g. Detecting a tampered message]**

[Same format.]

> **What to add:** 2 or 3 pieces of code you are proud of or that solve a non obvious problem.
>
> **How:** Short snippets only, with explanation. Link to the full file in the repo. Never paste large chunks of code.

## 8. Security Analysis

**What is protected**

* [Message content, from the server and the network]
* [Past messages after a key compromise]
* [Message integrity]

**What is NOT protected (known limitations)**

* [Metadata: the server knows who talks to whom, when, and message sizes]
* [No identity verification UI yet, so a malicious server could swap keys (man in the middle) unless users compare safety numbers]
* [Not independently audited; educational use only]

> **What to add:** An honest review of your system against the threat model from section 3.
>
> **How:** Go through each threat and say whether your design handles it, and how. Then list limitations clearly. Real security write ups always include this; it shows maturity, not weakness.

## 9. Testing and Validation

| Test type | What it checks | Count | Result |
| :--- | :--- | :--- | :--- |
| Unit tests | [Key generation, KDF chains, encryption round trip] | [N] | [All pass] |
| Protocol tests | [Both sides derive the same secret; 1,000 message conversation] | [N] | [All pass] |
| Edge cases | [Out of order, dropped, duplicate messages] | [N] | [All pass] |
| Attack scenarios | [Key theft, tampered ciphertext, replayed message] | [N] | [All rejected or contained] |

[Describe how you tested the attack mode and any test vectors you used.]

> **What to add:** Proof that it works, especially the security properties.
>
> **How:** A table of test categories with real counts. Mention coverage if you measured it. Show at least one test that proves a security property (for example, "after stealing Bob's keys at message 50, messages 1 to 49 fail to decrypt").

## 10. Performance and Reliability

| Metric | Result | How measured |
| :--- | :--- | :--- |
| [Encrypt + decrypt time per message] | [X ms] | [Average over 10,000 messages, laptop specs] |
| [Session setup time (X3DH)] | [X ms] | [Average over N runs] |
| [Message overhead (ciphertext vs plaintext size)] | [X bytes] | [Header + auth tag] |
| [End to end latency on localhost] | [X ms] | [Timestamp at send vs render] |

**Failure modes handled:** [Server restart, client reconnect, message arriving after a long gap.]

> **What to add:** Numbers that show the system is practical, plus how it behaves when things go wrong.
>
> **How:** Write a small benchmark script and record results. Always state how you measured and on what hardware. "Fast" is not a result; "2.1 ms on an M1 laptop" is.

## 11. Challenges and How I Solved Them

**Challenge 1: [Title, e.g. "Bob could not decrypt Alice's first message"]**

* **Problem:** [What went wrong, with the symptom]
* **Investigation:** [How you found the cause]
* **Fix:** [What you changed]
* **Lesson:** [What you will do differently]

**Challenge 2: [Title]**

[Same format.]

> **What to add:** 2 or 3 real struggles told as short stories. This is what readers remember most.
>
> **How:** Pull these from your daily build log. Be specific: the error message, the wrong assumption, the moment it clicked. A real bug story beats any list of features.

## 12. Results

* [What works end to end]
* [Test and performance headline numbers]
* [Launch results: GitHub stars, demo views, feedback, if any]
* [Screenshot or GIF of the final product]

> **What to add:** The outcome, measured.
>
> **How:** Lead with the strongest result. Include visuals. If you have user feedback or a notable comment, quote it briefly.

## 13. Path to Production

| Area | Current state | What production would need |
| :--- | :--- | :--- |
| Security assurance | [Self tested] | [Independent cryptographic audit] |
| Identity | [Anonymous sessions] | [Accounts, safety number verification, key change warnings] |
| Devices | [Single device] | [Multi device sessions, encrypted key backup] |
| Storage | [In memory] | [Encrypted local storage, message history] |
| Scale | [Single relay process] | [Horizontally scaled relays, message queue, load balancing] |
| Delivery | [Online only] | [Offline queue, push notifications] |
| Observability | [Console logs] | [Metrics, alerting, privacy safe logging] |
| Abuse and safety | [None] | [Rate limiting, reporting via message franking] |

> **What to add:** The gap between your build and a real production system, and how you would close it.
>
> **How:** This section is what makes a student project read like real engineering. It shows you know what "production" means: reliability, scale, operations, security assurance. Keep each row concrete.

## 14. Lessons Learned

* [Technical lesson, e.g. "Cryptography fails silently; tests for security properties matter more than tests for features"]
* [Process lesson, e.g. "Building the event log before the UI made debugging 10x easier"]
* [Personal lesson]

> **What to add:** 3 to 5 genuine takeaways.
>
> **How:** Each lesson should be specific enough that someone else could apply it. Avoid generic ones like "I learned a lot about encryption".

## 15. What's Next

* [Stranger Mode: random, anonymous, end to end encrypted chats]
* [Video calls with frame level encryption (WebRTC Insertable Streams and SFrame)]
* [Group chats with sender keys]

> **What to add:** The roadmap, briefly.
>
> **How:** Pull from the Future Extensions section of the ideation doc. 3 to 5 bullets, ordered by priority.

## 16. References

* [WhatsApp Encryption Overview: Technical White Paper by Meta]
* [Signal: The X3DH Key Agreement Protocol](https://signal.org/docs/specifications/x3dh/)
* [Signal: The Double Ratchet Algorithm](https://signal.org/docs/specifications/doubleratchet/)
* [libsodium documentation](https://libsodium.gitbook.io/doc/)
* [Any articles, videos or repos that helped you]

> **What to add:** Everything you relied on.
>
> **How:** Link sources so readers can verify your claims and go deeper.

## Appendix: Glossary

| Term | Meaning |
| :--- | :--- |
| End to end encryption (E2E) | [Only the sender and recipient can read messages] |
| X3DH | [Key agreement protocol that sets up a shared secret, even if the recipient is offline] |
| Double Ratchet | [Algorithm that gives every message a new key] |
| Forward secrecy | [Stealing today's keys does not expose past messages] |
| Post compromise security | [The session heals after a key theft] |
| Prekey bundle | [Public keys a user uploads so others can start a session] |

> **What to add:** Definitions for every technical term, so non experts can follow.
>
> **How:** One plain line per term.
