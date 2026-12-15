# Protocol: Envelope

*`src/envelope/` · backlog B7 · wire format: [API spec §3.1](../../../phase-04/api-spec.md#31-shared-shapes)*

One encrypted message in the form it travels between client and relay.

## Class

| Member | Purpose |
| :--- | :--- |
| `new Envelope(message, x3dh?)` | Wraps a `RatchetMessage`; the guest's first message also passes its `X3dhHeader` |
| `envelope.message` | `{ header, ciphertext }`, ready for `DoubleRatchet.decrypt` |
| `envelope.x3dh` | `X3dhHeader` or `null` |
| `toJSON()` | Wire form; `JSON.stringify(envelope)` calls it |
| `Envelope.fromJSON(json)` | Parses and validates the wire form |

## JSON

```json
{
  "header": { "dh": "<X25519 ratchet key>", "pn": 0, "n": 3 },
  "ciphertext": "<base64url>",
  "x3dh": { "identityKey": "…", "ephemeralKey": "…", "signedPreKeyId": 1, "oneTimePreKeyId": 1 }
}
```

`x3dh` is present only on the guest's first message, inside the `join` frame.

## Validation in `fromJSON`

| Field | Rule | Error |
| :--- | :--- | :--- |
| `header.dh` | base64url, 32 bytes | `CryptoError` |
| `header.pn`, `header.n` | Integer from 0 to 2³² − 1 | `CryptoError` |
| `ciphertext` | Valid base64url | `CryptoError` |
| `x3dh` | Keys 32 bytes | `CryptoError` |

Authenticity is not checked here; `DoubleRatchet.decrypt` does that.

## Not here yet

The plaintext payloads inside the ciphertext (`profile` and `text`, technical design §7) arrive with the client tasks that use them (B21, B35).
