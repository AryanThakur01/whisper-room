# Protocol: Double Ratchet

*`src/ratchet/` · backlog B5, B6 · design: [technical design §6](../../../phase-04/technical-design.md#6-double-ratchet)*

Encrypts every message with a new key. Keys move forward on every message (symmetric ratchet) and are refreshed with a new Diffie-Hellman exchange whenever the turn changes (DH ratchet). Follows the [Signal specification](https://signal.org/docs/specifications/doubleratchet/).

## Classes

| Class | File | Purpose |
| :--- | :--- | :--- |
| `DoubleRatchet` | `double-ratchet.ts` | One side of a session: `initiator`, `responder`, `encrypt`, `decrypt`, `snapshot` |
| `RatchetState` | `ratchet-state.ts` | What a side remembers; `clone()`, `skipReceivingTo(n)` |
| `Chain` | `chain.ts` | Sending or receiving chain: `nextMessageKey()`, `length` |
| `RatchetKdf` | `kdf.ts` | `rootStep` (KDF_RK), `chainStep` (KDF_CK), `messageSecrets` |
| `MessageCipher` | `message-cipher.ts` | Pads and encrypts one message, binding session AD and header |
| `MessageHeader` | `message-header.ts` | `ratchetKey`, `previousChainLength`, `messageNumber`; `toBytes`, `toJSON`, `fromJSON` |
| `Padding` | `padding.ts` | ISO/IEC 7816-4 padding to 256 byte blocks |
| `SkippedKeys` | `skipped-keys.ts` | Keys for messages not yet arrived, at most 1,000, each used once |
| `RatchetError` | `errors.ts` | Too early, duplicate, gap too large |

## Key derivations

| Name | Definition |
| :--- | :--- |
| `rootStep` | `HKDF(salt = root key, ikm = DH output, info = "WR_Ratchet_v1", 64)` → new root key, chain key |
| `chainStep` | message key = `HMAC(chain key, 0x01)`, next chain key = `HMAC(chain key, 0x02)` |
| `messageSecrets` | `HKDF(salt = 32 zero bytes, ikm = message key, info = "WR_Msg_v1", 56)` → cipher key (32), nonce (24) |

Each message key yields its own nonce, so `Aead.seal` is called with a nonce that is never reused.

## Starting a session

| Side | Constructor | Initial state |
| :--- | :--- | :--- |
| Guest | `DoubleRatchet.initiator(x3dhResult)` | New ratchet key pair; sending chain from `rootStep(sharedKey, DH(new key, host signed prekey))`; can send at once |
| Host | `DoubleRatchet.responder(x3dhResult)` | Root key = shared key, ratchet key = signed prekey pair; no chains, so `encrypt` throws `RatchetError` until the first message arrives |

## `encrypt(plaintext)`

1. Build the header: own ratchet public key, previous chain length, message number.
2. Take the next message key from the sending chain.
3. Pad to 256 bytes and encrypt with associated data = session AD ‖ header bytes.

Returns `{ header, ciphertext }`.

## `decrypt(message)`

Runs on a **clone** of the state, which replaces the real state only if decryption succeeds. A rejected message leaves the session unchanged.

`messageKeyFor` finds the key in this order:

1. **Stored key:** the message arrived late; take its key from `SkippedKeys` (deleting it).
2. **New ratchet key:** store the rest of the current receiving chain up to `previousChainLength`, then run the DH ratchet step.
3. **Skip ahead:** store keys up to `messageNumber`.
4. **Next key:** a message number below the chain position means it was already received (`RatchetError`).

## The DH ratchet step

```
receiving chain = rootStep(root key, DH(our ratchet key, their new ratchet key))
new ratchet key pair
sending chain   = rootStep(root key, DH(new ratchet key, their new ratchet key))
```

## Limits

| Limit | Value | When exceeded |
| :--- | :--- | :--- |
| Gap in one header | 1,000 messages | `RatchetError`, nothing stored |
| Stored skipped keys | 1,000 | Oldest key dropped |
| Counters | 32-bit unsigned | `CryptoError` from `MessageHeader.fromJSON` |
| Padding block | 256 bytes | Ciphertext = padded length + 16 byte tag |
