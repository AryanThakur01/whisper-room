# Whisper Room: API Spec (MVP)

*Phase 4: Architecture · 10 December 2026*

Every HTTP endpoint and Socket.IO event between the client and the relay. Behaviour is in the [technical design](technical-design.md), storage in the [database schema](db-schema.md).

## 1. Conventions

| Item | Rule |
| :--- | :--- |
| Binary values | base64url without padding (keys: 43 characters, signatures: 86, tokens: 43) |
| Times | Unix milliseconds (`number`) |
| `chatId` | 22 characters, `^[A-Za-z0-9_-]{22}$` |
| Validation | Every event payload is checked with `zod`; extra fields → `BAD_REQUEST` |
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

## 3. Socket.IO

**Endpoint:** `wss://<relay host>/socket.io/`, Socket.IO v4 with the WebSocket transport only (no long polling). Connections are accepted only from the client origin. One connection per tab. Payloads are JSON, at most 32 KB.

**Keepalive and reconnect:** Socket.IO's heartbeat pings every 25 seconds and drops a connection with no pong within 20 seconds. The client reconnects on its own, waiting 1 second and doubling up to 15 seconds.

**Requests:** the client emits an event with a payload and an acknowledgement callback. The server calls the callback exactly once:

```json
{ "ok": true, "chatId": "…", "expiresAt": 1765800000000 }
{ "ok": false, "error": { "code": "CHAT_FULL", "message": "This chat already has a guest" } }
```

An unanswered request is sent again after 10 seconds, up to 3 times (Socket.IO `ackTimeout` and `retries`). Every request is safe to repeat (technical design §9.7).

**Tokens:** the client generates its participant token (32 random bytes) and sends it in `create` or `join`; replies never contain it.

**Seats:** `create`, `join` and `resume` give the connection a seat (host or guest) in a chat and put it in that chat's room. `send` works only on chats where this connection holds a seat, otherwise `UNAUTHORIZED`. `leave` (End chat) is checked by the seat's token instead, so it works right after a refresh, before `resume` has answered.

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

## 4. Events: client to server

| Event | Payload | Result when `ok` | Possible errors |
| :--- | :--- | :--- | :--- |
| `create` | `lifetimeHours`, `bundle`, `token` | `chatId`, `expiresAt` | `LIFETIME_NOT_ALLOWED`, `RATE_LIMITED` |
| `get_bundle` | `chatId` | `bundle`, `expiresAt` | `CHAT_NOT_FOUND`, `CHAT_FULL`, `RATE_LIMITED` |
| `join` | `chatId`, `token`, `envelope` (with `x3dh`) | `expiresAt`, `peerOnline` | `CHAT_NOT_FOUND`, `CHAT_FULL`, `RATE_LIMITED` |
| `resume` | `chatId`, `token` | `role`, `expiresAt`, `peerJoined`, `peerOnline`; queued `deliver` events follow | `CHAT_NOT_FOUND`, `UNAUTHORIZED` |
| `send` | `chatId`, `envelope` | `msgId` (message status becomes "sent") | `QUEUE_FULL`, `CHAT_NOT_FOUND`, `UNAUTHORIZED`, `RATE_LIMITED` |
| `leave` | `chatId`, `token` | empty (also when the chat was already gone) | `UNAUTHORIZED` |

## 5. Events: server to client

| Event | Payload | When |
| :--- | :--- | :--- |
| `hello` | `protocolVersion`, `serverTime` | Connection opens |
| `peer_joined` | `chatId` | Guest joined (to the host) |
| `deliver` | `chatId`, `msgId`, `envelope` | A message for this person; the client calls the callback after decrypting it, and the server deletes the queued row |
| `presence` | `chatId`, `peer` (`online` or `offline`) | The other person's connection opens (`join`, `resume`) or closes; no `offline` while another connection of the same seat is still open |
| `peer_left` | `chatId` | The other person ended the chat with `leave`; it is already deleted. Sent only to the other seat's connections |
| `expired` | `chatId` | The chat reached its expiry time and was deleted |

A client acknowledges a `deliver` even when decryption fails (tampered or replayed), so a bad message is not delivered again.

## 6. Error codes

| `code` | Meaning | Client shows |
| :--- | :--- | :--- |
| `BAD_REQUEST` | Payload failed validation | Generic error |
| `UNAUTHORIZED` | No seat in this chat, or wrong token | Link expired |
| `CHAT_NOT_FOUND` | Chat doesn't exist, ended or expired | Link expired (guest), Chat expired (participant) |
| `CHAT_FULL` | A different guest already joined | Link full |
| `LIFETIME_NOT_ALLOWED` | Lifetime not in the server's options | Home, with config reloaded |
| `QUEUE_FULL` | Recipient already has 500 waiting messages | Message marked "Not sent" |
| `RATE_LIMITED` | Too many requests | Retry quietly; generic error if it persists |
| `INTERNAL` | Server fault | Generic error |

**Disconnects:** a connection from another origin is refused; a payload over 32 KB disconnects the socket; when the server shuts down, the client reconnects and resumes.

## 7. Rate limits (per connection)

| Events | Limit |
| :--- | :--- |
| `create` | 5 per minute |
| `get_bundle`, `join`, `resume`, `leave` | 20 per minute, shared |
| `send` | 10 per second, burst 20 |
| Every event together, known or not | 30 per second, burst 60; past that the connection is closed |

Over a limit the request is answered `RATE_LIMITED`. The client retries `send` after 0.5, 1 and 2 seconds with the same envelope, then marks the message "Not sent".

## 8. Example: a full chat

```mermaid
sequenceDiagram
    participant H as Host tab
    participant S as Relay
    participant G as Guest tab
    S-->>H: hello
    H->>S: create (lifetimeHours 6, bundle, token)
    S-->>H: ok (chatId, expiresAt)
    Note over H,G: Host shares the link outside the app
    S-->>G: hello
    G->>S: get_bundle (chatId)
    S-->>G: ok (bundle, expiresAt)
    Note over G: Check fingerprint, run X3DH
    G->>S: join (chatId, token, envelope with x3dh and profile)
    S-->>G: ok (expiresAt, peerOnline)
    S-->>H: peer_joined
    S-->>H: deliver (msgId 1, envelope)
    H-->>S: callback (msgId 1 deleted)
    H->>S: send (envelope with host profile)
    S-->>H: ok (msgId 2)
    S-->>G: deliver (msgId 2, envelope)
    G-->>S: callback (msgId 2 deleted)
    Note over H,G: Chatting continues with send and deliver
    G->>S: leave (End chat)
    S-->>G: ok
    S-->>H: peer_left
```

**Reconnect after a dropped connection**

1. Socket.IO reconnects; the new connection receives `hello`.
2. Client sends `resume` (`chatId`, `token`) for each session.
3. Server answers `ok`, sends `deliver` for every queued message in order, and sends `presence: online` to the other person.

**Lost reply to `join`**

If the connection drops after `join` is sent but before its callback runs, Socket.IO sends the identical `join` again (same `token`, same `envelope`). The server answers:

| Server state | Result |
| :--- | :--- |
| No guest yet (the first attempt rolled back) | `ok`, as a normal join |
| Guest row with the same token hash (the first attempt committed) | `ok` again; the first message is not queued twice |
| Guest row with a different token hash | `CHAT_FULL` |

A lost `create` result is handled by sending `create` again, which makes a new chat; the unused one expires on its own.
