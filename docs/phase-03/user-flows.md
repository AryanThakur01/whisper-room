# Whisper Room: User Flows (MVP)

*Phase 3: Design · 10 December 2026*

Every path through the app, from the [PRD](../phase-02/prd.md). **R** numbers refer to PRD requirements.

## 1. Overview

```mermaid
flowchart LR
    H["Host: Home"] --> S["Share link"]
    S -->|"guest opens link"| J["Guest: Join"]
    J --> C["Chat"]
    C --> E{"How it ends"}
    E --> E1["Chat ended"]
    E --> E2["Chat expired"]
    J -.->|"link problem"| X["Link full / Link expired / Key mismatch"]
```

## 2. Host: start a chat

```mermaid
flowchart TD
    A["Open app: Home"] --> B["Enter display name (blank = Guest)"]
    B --> C["Pick lifetime: 1, 6, 12 or 24 hours"]
    C --> D["Click Start a chat"]
    D --> E["Browser generates identity key, prekeys and fingerprint"]
    E --> F["Server creates chat, sets expiry, stores public bundle"]
    F --> G["Share link screen: link with fingerprint after #"]
    G --> H["Copy link (Copied) or Share on mobile"]
    H --> I{"What happens next?"}
    I -->|"Guest joins"| J["Chat opens"]
    I -->|"Host clicks Cancel or closes tab"| K["Chat deleted; link now expired"]
    I -->|"Lifetime runs out"| L["Chat expired screen"]
```

Covers R1, R2, R6, R7, R32, R33, R38.

## 3. Guest: join a chat

```mermaid
flowchart TD
    A["Open link"] --> B{"Chat state on server"}
    B -->|"Not found or expired"| X1["Link expired screen"]
    B -->|"Already has a guest"| X2["Link full screen"]
    B -->|"Waiting for guest"| C["Join screen: time remaining"]
    C --> D["Enter display name, click Join chat"]
    D --> E["Fetch host's public bundle"]
    E --> F{"Key matches fingerprint in link?"}
    F -->|"No"| X3["Key mismatch warning: chat could not be secured"]
    F -->|"Yes"| G["X3DH: Securing the session"]
    G --> H["Chat locks; both see the chat screen"]
```

Covers R3, R4, R5, R13, R34, R38.

### Join handshake in detail

```mermaid
sequenceDiagram
    participant Host as Host's browser
    participant Server as Relay server
    participant Guest as Guest's browser
    Host->>Server: Create chat (public bundle, lifetime)
    Server-->>Host: Chat id, expiry time
    Note over Host,Guest: Host sends link outside the app (chat id + fingerprint)
    Guest->>Server: Join chat id
    Server-->>Guest: Host's public bundle, time remaining
    Guest->>Guest: Check bundle against fingerprint in link
    Guest->>Guest: X3DH, encrypt first message (display name)
    Guest->>Server: First message
    Server-->>Host: Forward, chat locked
    Host->>Host: X3DH, decrypt, show guest's name
    Host->>Server: Reply with host's display name (encrypted)
    Server-->>Guest: Forward
```

Display names travel inside the encrypted messages, so the server never sees them (R39).

## 4. Chatting

```mermaid
flowchart TD
    A["Type message (up to 4,000 characters)"] --> B["Encrypt with Double Ratchet"]
    B --> C["Status: sending"]
    C --> D["Server acknowledges: sent"]
    D --> E["Other side receives"]
    E --> F{"Decrypts and verifies?"}
    F -->|"Yes"| G["Message shown"]
    F -->|"Tampered or replayed"| H["Discarded; notice: message failed verification"]
```

Covers R8, R9, R10, R14 to R18.

## 5. Verify the other person

```mermaid
flowchart TD
    A["Click Verify in chat header"] --> B["Popup: safety code from both identity keys"]
    B --> C["Compare the code with the other person outside the app"]
    C -->|"Codes match"| D["Close popup: nobody is in the middle"]
    C -->|"Codes differ"| E["End the chat"]
```

Covers R40.

## 6. Online and offline

```mermaid
flowchart TD
    A["Person's connection drops"] --> B["Other person sees them as Offline"]
    B --> C{"Before the chat expires?"}
    C -->|"Comes back"| D["Shown as Online; held messages delivered"]
    C -->|"Chat expires first"| E["Chat expired screen"]
```

Messages for an offline person are held on the server, up to 500 (R24, R30).

## 7. How a chat ends

```mermaid
flowchart TD
    A["Chat open"] --> B{"Trigger"}
    B -->|"Click End chat"| C["Confirm: End this chat?"]
    C -->|"Keep chatting"| A
    C -->|"End chat"| D["Chat ended screen"]
    B -->|"Close or refresh tab"| E["Leave sent on pagehide"]
    B -->|"Lifetime runs out"| F["Server closes both connections"]
    B -->|"Crash or device dies"| G["No signal sent"]
    D --> H["Other person: notice that they left, composer disabled"]
    E --> H
    F --> I["Both: Chat expired screen"]
    G --> J["Other person: shown as Offline until they end it or it expires"]
    H --> K["Start a new chat"]
    I --> K
```

In every case, keys and messages are wiped from the tab and the server deletes the chat (R19, R25, R35, R36).

## 8. Time remaining

| Moment | What the person sees |
| :--- | :--- |
| Join screen | Time the chat has left |
| Chat header | Countdown |
| 5 minutes left | Notice in the chat (Should, R34) |
| Expiry | Chat expired screen for both |
