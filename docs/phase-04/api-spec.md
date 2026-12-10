# Whisper Room: API Spec (MVP)

*Phase 4: Architecture · 10 December 2026*

Every HTTP endpoint and WebSocket frame between the client and the relay. Behaviour is in the [technical design](technical-design.md), storage in the [database schema](db-schema.md).

## 1. Conventions

| Item | Rule |
| :--- | :--- |
| Binary values | base64url without padding (keys: 43 characters, signatures: 86, tokens: 43) |
| Times | Unix milliseconds (`number`) |
| `chatId` | 22 characters, `^[A-Za-z0-9_-]{22}$` |
| `reqId` | Client chosen string (up to 36 characters) on every request; the reply echoes it |
| Validation | Every frame is checked with `zod`; unknown `type` or extra fields → `BAD_REQUEST` |
| Protocol version | `1`, sent by the server in `hello` |

## 2. HTTP

### `GET /api/config`

Lifetime settings for the Home screen (R37).

```json
{
  "lifetimeOptionsHours": [1, 6, 12, 24],
  "defaultLifetimeHours": 24,
  "maxLifetimeHours": 24
}
```

### `GET /healthz`

`200 {"status":"ok"}` when the server and database are reachable, otherwise `503`.

## 3. WebSocket

**Endpoint:** `wss://<relay host>/ws`. Upgrades are accepted only from the client origin. One connection per tab. Frames are JSON text, at most 32 KB.

**Keepalive:** WebSocket protocol ping every 25 seconds; two missed pongs close the socket.

**Tokens:** the client generates its participant token (32 random bytes) and sends it in `create` or `join`; replies never contain it.

**Seats:** `create`, `join` and `resume` give the connection a seat (host or guest) in a chat. `send`, `ack` and `leave` work only on chats where this connection holds a seat, otherwise `UNAUTHORIZED`.

### 3.1 Shared shapes

**Bundle** (host's public keys)

```json
{
  "identityKey": "<Ed25519 public key>",
  "signedPreKey": { "id": 1, "publicKey": "<X25519>", "signature": "<Ed25519 signature>" },
  "oneTimePreKey": { "id": 1, "publicKey": "<X25519>" }
}
```

**Envelope** (one encrypted message)

```json
{
  "header": { "dh": "<X25519 ratchet public key>", "pn": 0, "n": 3 },
  "ciphertext": "<XChaCha20-Poly1305 output>",
  "x3dh": {
    "identityKey": "<guest Ed25519 public key>",
    "ephemeralKey": "<X25519>",
    "signedPreKeyId": 1,
    "oneTimePreKeyId": 1
  }
}
```

`x3dh` is present only on the guest's first message (inside `join`). The server never looks inside `header` or `ciphertext`.

## 4. Frames: client to server

| `type` | Fields | Success reply | Possible errors |
| :--- | :--- | :--- | :--- |
| `create` | `reqId`, `lifetimeHours`, `bundle`, `token` | `created` | `LIFETIME_NOT_ALLOWED`, `RATE_LIMITED` |
| `get_bundle` | `reqId`, `chatId` | `bundle` | `CHAT_NOT_FOUND`, `CHAT_FULL`, `RATE_LIMITED` |
| `join` | `reqId`, `chatId`, `token`, `envelope` (with `x3dh`) | `joined` | `CHAT_NOT_FOUND`, `CHAT_FULL`, `RATE_LIMITED` |
| `resume` | `reqId`, `chatId`, `token` | `resumed`, then queued `deliver` frames | `CHAT_NOT_FOUND`, `UNAUTHORIZED` |
| `send` | `reqId`, `chatId`, `envelope` | `accepted` | `QUEUE_FULL`, `CHAT_NOT_FOUND`, `UNAUTHORIZED`, `RATE_LIMITED` |
| `ack` | `chatId`, `msgId` | none | `UNAUTHORIZED` |
| `leave` | `chatId` | none | none (ignored if the chat is gone) |

## 5. Frames: server to client

**Replies**

| `type` | Fields | Sent after |
| :--- | :--- | :--- |
| `hello` | `protocolVersion`, `serverTime` | Connection opens |
| `created` | `reqId`, `chatId`, `expiresAt` | `create` |
| `bundle` | `reqId`, `chatId`, `bundle`, `expiresAt` | `get_bundle` |
| `joined` | `reqId`, `chatId`, `expiresAt`, `peerOnline` | `join` |
| `resumed` | `reqId`, `chatId`, `role`, `expiresAt`, `peerJoined`, `peerOnline` | `resume` |
| `accepted` | `reqId`, `chatId`, `msgId` | `send` (message status becomes "sent") |
| `error` | `reqId` (if any), `chatId` (if any), `code`, `message` | Any failed request |

**Pushes**

| `type` | Fields | When |
| :--- | :--- | :--- |
| `peer_joined` | `chatId` | Guest joined (to the host) |
| `deliver` | `chatId`, `msgId`, `envelope` | A message for this person; client replies `ack` after decrypting and storing it |
| `presence` | `chatId`, `peer` (`online` or `offline`) | The other person's connection opens or closes |
| `peer_left` | `chatId` | The other person sent `leave`; the chat is deleted |
| `expired` | `chatId` | The chat reached its expiry time and was deleted |

A client acknowledges a `deliver` even when decryption fails (tampered or replayed), so a bad message is not delivered again.

## 6. Error codes

| `code` | Meaning | Client shows |
| :--- | :--- | :--- |
| `BAD_REQUEST` | Frame failed validation | Generic error |
| `UNAUTHORIZED` | No seat in this chat, or wrong token | Link expired |
| `CHAT_NOT_FOUND` | Chat doesn't exist, ended or expired | Link expired (guest), Chat expired (participant) |
| `CHAT_FULL` | A different guest already joined | Link full |
| `LIFETIME_NOT_ALLOWED` | Lifetime not in the server's options | Home, with config reloaded |
| `QUEUE_FULL` | Recipient already has 500 waiting messages | Message marked "Not sent" |
| `RATE_LIMITED` | Too many requests | Retry quietly; generic error if it persists |
| `INTERNAL` | Server fault | Generic error |

**Close codes:** `1008` origin not allowed, `1009` frame over 32 KB, `1001` server shutting down (client reconnects and resumes).

## 7. Rate limits (per connection)

| Frames | Limit |
| :--- | :--- |
| `create` | 5 per minute |
| `get_bundle`, `join`, `resume` | 20 per minute |
| `send` | 10 per second, burst 20 |

## 8. Example: a full chat

```mermaid
sequenceDiagram
    participant H as Host tab
    participant S as Relay
    participant G as Guest tab
    S-->>H: hello
    H->>S: create (lifetimeHours 6, bundle, token)
    S-->>H: created (chatId, expiresAt)
    Note over H,G: Host shares the link outside the app
    S-->>G: hello
    G->>S: get_bundle (chatId)
    S-->>G: bundle (bundle, expiresAt)
    Note over G: Check fingerprint, run X3DH
    G->>S: join (chatId, token, envelope with x3dh and profile)
    S-->>G: joined (expiresAt, peerOnline)
    S-->>H: peer_joined
    S-->>H: deliver (msgId 1, envelope)
    H->>S: ack (msgId 1)
    H->>S: send (envelope with host profile)
    S-->>H: accepted (msgId 2)
    S-->>G: deliver (msgId 2, envelope)
    G->>S: ack (msgId 2)
    Note over H,G: Chatting continues with send, accepted, deliver, ack
    G->>S: leave
    S-->>H: peer_left
```

**Reconnect after a dropped connection**

1. New socket receives `hello`.
2. Client sends `resume` (`chatId`, `token`) for each session.
3. Server replies `resumed`, sends `deliver` for every queued message in order, and sends `presence: online` to the other person.

**Lost reply to `join`**

If the connection drops after `join` is sent but before `joined` arrives, the client sends the identical `join` again (same `token`, same `envelope`). The server answers:

| Server state | Reply |
| :--- | :--- |
| No guest yet (the first attempt rolled back) | `joined`, as a normal join |
| Guest row with the same token hash (the first attempt committed) | `joined` again; the first message is not queued twice |
| Guest row with a different token hash | `CHAT_FULL` |

A lost `created` is handled by sending `create` again, which makes a new chat; the unused one expires on its own.
