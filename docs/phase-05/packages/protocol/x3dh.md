# Protocol: X3DH

*`src/x3dh/` · backlog B4 · design: [technical design §5](../../../phase-04/technical-design.md#5-handshake-x3dh)*

The handshake that gives guest and host the same shared key without ever sending it. The guest initiates; the host responds when the guest's first message arrives.

## Classes

| Class | File | Method | Returns |
| :--- | :--- | :--- | :--- |
| `X3dhInitiator` | `initiator.ts` | `start(bundle, expectedFingerprint)` | `InitiatorResult`: `identity`, `sharedKey`, `associatedData`, `header`, `peerRatchetKey` |
| `X3dhResponder` | `responder.ts` | `accept(hostKeys, header)` | `ResponderResult`: `sharedKey`, `associatedData`, `peerIdentityKey`, `ratchetKeyPair` |
| `KeyAgreement` | `key-agreement.ts` | `sharedKey(dhOutputs)`, `associatedData(guestKey, hostKey)` | The steps both sides run identically |
| `X3dhHeader` | `x3dh-header.ts` | `fromJSON`, `toJSON` | What the guest sends so the host can repeat the agreement |
| `X3dhError` | `errors.ts` | | Unknown or used prekey |

## The four Diffie-Hellman steps

| | Guest computes | Host computes |
| :--- | :--- | :--- |
| DH1 | guest identity × host signed prekey | host signed prekey × guest identity |
| DH2 | guest ephemeral × host identity | host identity × guest ephemeral |
| DH3 | guest ephemeral × host signed prekey | host signed prekey × guest ephemeral |
| DH4 | guest ephemeral × host one-time prekey | host one-time prekey × guest ephemeral |

Identity keys are Ed25519 and are converted to X25519 for these steps. DH4 is skipped when the bundle has no one-time prekey.

```
sharedKey      = HKDF(salt = 32 zero bytes, ikm = 32×0xFF ‖ DH1 ‖ DH2 ‖ DH3 ‖ DH4, info = "WR_X3DH_v1", 32 bytes)
associatedData = guest identity key ‖ host identity key
```

## Order of checks

**Guest (`start`):** `bundle.verify(fingerprint)` runs first, so an impostor's bundle throws `KeyMismatchError` before any key agreement.

**Host (`accept`):**

1. The header's signed prekey id must match, otherwise `X3dhError`.
2. If the header names a one-time prekey, it must still exist, otherwise `X3dhError`.
3. Compute DH1 to DH4 and the shared key.
4. Delete the one-time prekey, so the same header can never be accepted twice.

## Header JSON

Travels as the `x3dh` field of the guest's first envelope.

```json
{ "identityKey": "<Ed25519>", "ephemeralKey": "<X25519>", "signedPreKeyId": 1, "oneTimePreKeyId": 1 }
```

## Handing over to the ratchet

| Side | Starts its ratchet with |
| :--- | :--- |
| Guest | `DoubleRatchet.initiator(result)`: uses `peerRatchetKey` (the host's signed prekey) |
| Host | `DoubleRatchet.responder(result)`: uses `ratchetKeyPair` (its signed prekey pair) |
