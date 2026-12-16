# Whisper Room: Database Schema (MVP)

*Phase 4: Architecture · 10 December 2026*

Postgres 17, migrations with `drizzle-kit`. Behaviour is described in the [technical design](technical-design.md), frames in the [API spec](api-spec.md).

## 1. What is stored, and what never is

| Stored | Never stored |
| :--- | :--- |
| Chat id, lifetime, created and expiry times | Private keys |
| Host's **public** prekey bundle | Plaintext messages |
| Participant role, SHA-256 of their token, join and last seen times | Display names |
| Ciphertext waiting for an offline person (deleted on acknowledgement) | Link fingerprints |
| | IP addresses, user agents |

## 2. Tables

```mermaid
erDiagram
    chats ||--o{ participants : "has (max 2)"
    chats ||--o{ queued_messages : "holds"
    chats {
        text id PK
        jsonb host_bundle
        smallint lifetime_hours
        timestamptz created_at
        timestamptz expires_at
    }
    participants {
        text chat_id PK
        text role PK
        bytea token_hash
        timestamptz joined_at
        timestamptz last_seen_at
    }
    queued_messages {
        bigint id PK
        text chat_id FK
        text recipient_role
        jsonb envelope
        timestamptz created_at
    }
```

### 2.1 `chats`

| Column | Type | Rules |
| :--- | :--- | :--- |
| `id` | `text` | Primary key. 128 random bits, base64url, 22 characters; made by the server on insert (Drizzle `$defaultFn`) |
| `host_bundle` | `jsonb` | Host's public bundle (format in the API spec). `oneTimePreKey` is removed on join |
| `lifetime_hours` | `smallint` | Lifetime the host picked; must be allowed by config |
| `created_at` | `timestamptz` | Default `now()` |
| `expires_at` | `timestamptz` | `created_at + lifetime`. Nullable so a never expiring chat is possible later; always set in the MVP |

### 2.2 `participants`

| Column | Type | Rules |
| :--- | :--- | :--- |
| `chat_id` | `text` | References `chats(id)`, `ON DELETE CASCADE` |
| `role` | `text` | `host` or `guest` |
| `token_hash` | `bytea` | SHA-256 of the participant token (32 bytes); the token itself is never stored |
| `joined_at` | `timestamptz` | Default `now()` |
| `last_seen_at` | `timestamptz` | Updated when their socket closes |

Primary key `(chat_id, role)`, so a chat can never have more than one host and one guest.

**A chat is full when it has a guest row.** There is no separate "locked" column: the guest row is the single source of truth, and the primary key guarantees only one can exist.

### 2.3 `queued_messages`

| Column | Type | Rules |
| :--- | :--- | :--- |
| `id` | `bigint` | Identity primary key; also the message id sent to clients |
| `chat_id` | `text` | References `chats(id)`, `ON DELETE CASCADE` |
| `recipient_role` | `text` | `host` or `guest` |
| `envelope` | `jsonb` | Encrypted envelope exactly as received (format in the API spec) |
| `created_at` | `timestamptz` | Default `now()` |

Every message goes through this table: inserted on `send`, deleted on `ack`. At most 500 rows per recipient.

## 3. Migration `0001_init`

```sql
CREATE TABLE chats (
  id             text PRIMARY KEY,
  host_bundle    jsonb NOT NULL,
  lifetime_hours smallint NOT NULL CHECK (lifetime_hours > 0),
  created_at     timestamptz NOT NULL DEFAULT now(),
  expires_at     timestamptz CHECK (expires_at IS NULL OR expires_at > created_at)
);

CREATE INDEX chats_expires_at_idx ON chats (expires_at) WHERE expires_at IS NOT NULL;

CREATE TABLE participants (
  chat_id      text NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
  role         text NOT NULL CHECK (role IN ('host', 'guest')),
  token_hash   bytea NOT NULL CHECK (octet_length(token_hash) = 32),
  joined_at    timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz,
  PRIMARY KEY (chat_id, role)
);

CREATE TABLE queued_messages (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  chat_id        text NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
  recipient_role text NOT NULL CHECK (recipient_role IN ('host', 'guest')),
  envelope       jsonb NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX queued_messages_recipient_idx ON queued_messages (chat_id, recipient_role, id);
```

## 4. Key queries

"Live" below means `expires_at IS NULL OR expires_at > now()`.

**Create chat** (one transaction)

```sql
INSERT INTO chats (id, host_bundle, lifetime_hours, expires_at)
VALUES ($id, $bundle, $hours, now() + make_interval(hours => $hours))
RETURNING expires_at;

INSERT INTO participants (chat_id, role, token_hash) VALUES ($id, 'host', $token_hash);
```

**Get bundle**

```sql
SELECT c.host_bundle, c.expires_at,
       EXISTS (SELECT 1 FROM participants p
               WHERE p.chat_id = c.id AND p.role = 'guest') AS has_guest
FROM chats c
WHERE c.id = $id AND (c.expires_at IS NULL OR c.expires_at > now());
```

No row → `CHAT_NOT_FOUND`. `has_guest` true → `CHAT_FULL`.

**Join** (one transaction; only one guest can win)

```sql
-- Only one guest per chat: the (chat_id, role) primary key makes a second insert conflict.
INSERT INTO participants (chat_id, role, token_hash)
SELECT id, 'guest', $token_hash
FROM chats
WHERE id = $id AND (expires_at IS NULL OR expires_at > now())
ON CONFLICT (chat_id, role) DO NOTHING
RETURNING joined_at;
-- 0 rows: roll back, then check why:
--   chat missing or expired              -> CHAT_NOT_FOUND
--   guest row with the same token_hash   -> same guest retrying a lost reply: answer joined, queue nothing
--   guest row with a different token_hash -> CHAT_FULL

UPDATE chats SET host_bundle = host_bundle - 'oneTimePreKey' WHERE id = $id
RETURNING expires_at;

INSERT INTO queued_messages (chat_id, recipient_role, envelope)
VALUES ($id, 'host', $first_envelope)
RETURNING id;
```

If two joins arrive together, the second insert waits on the first one's uncommitted row. If the first commits, the second conflicts and returns no row (`CHAT_FULL`); if the first rolls back, the second succeeds.

**Send** (one transaction; the row lock stops two sends racing past the cap)

```sql
SELECT 1 FROM participants WHERE chat_id = $id AND role = $recipient FOR UPDATE;

INSERT INTO queued_messages (chat_id, recipient_role, envelope)
SELECT $id, $recipient, $envelope
WHERE (SELECT count(*) FROM queued_messages
       WHERE chat_id = $id AND recipient_role = $recipient) < $queue_max
RETURNING id;
-- 0 rows: QUEUE_FULL
```

**Acknowledge** (a person can only delete their own messages)

```sql
DELETE FROM queued_messages
WHERE id = $msg_id AND chat_id = $id AND recipient_role = $my_role;
```

**Resume**

```sql
SELECT role, token_hash FROM participants WHERE chat_id = $id;
-- compare SHA-256(token) with each token_hash in constant time

SELECT id, envelope FROM queued_messages
WHERE chat_id = $id AND recipient_role = $my_role
ORDER BY id;
```

**Mark offline**

```sql
UPDATE participants SET last_seen_at = now() WHERE chat_id = $id AND role = $role;
```

**Leave**

```sql
DELETE FROM chats WHERE id = $id;  -- participants and queued messages cascade
```

**Expiry job** (every 60 seconds)

```sql
DELETE FROM chats WHERE expires_at <= now() RETURNING id;
```

The server sends `expired` to any socket still holding a returned chat id.

## 5. Retention and backups

* Nothing outlives its chat: ending, leaving or expiry deletes every row through the cascade.
* The longest any row can exist is the maximum lifetime (24 hours today).
* Managed backups therefore hold only public keys, token hashes, timestamps and short lived ciphertext.

## 6. Later changes this schema already allows

| Change | Schema impact |
| :--- | :--- |
| Longer or permanent chats | None: raise the config maximum or store `expires_at = NULL` |
| Multiple chats per person | None: chats are independent rows |
| Group rooms | Widen `role` into a member id and drop the two seat primary key |
| Accounts | New `users` table; optional `user_id` on `participants` |
