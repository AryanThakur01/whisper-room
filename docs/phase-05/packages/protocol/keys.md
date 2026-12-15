# Protocol: Keys

*`src/keys/` · backlog B3 · design: [technical design §3, §4](../../../phase-04/technical-design.md#3-keys)*

The keys a host creates for one chat, the public bundle a guest fetches, and the fingerprint that ties the bundle to the share link.

## Classes

| Class | File | Methods | Purpose |
| :--- | :--- | :--- | :--- |
| `HostKeys` | `host-keys.ts` | `generate()`, `fingerprint`, `toBundle()`, `oneTimePreKey`, `findOneTimePreKey(id)`, `deleteOneTimePreKey()` | All of a host's keys for one chat; only the bundle leaves the device |
| `SignedPreKey` | `signed-pre-key.ts` | `create(id, identity)`, `isValid(identityKey, preKey)`, `toPublic()` | X25519 key signed over `"WR_SPK_v1" ‖ public key` |
| `OneTimePreKey` | `one-time-pre-key.ts` | `create(id)`, `toPublic()` | Single use X25519 key |
| `PreKeyBundle` | `pre-key-bundle.ts` | `fromJSON`, `toJSON`, `verify(expectedFingerprint)` | The public keys a guest receives |
| `Fingerprint` | `fingerprint.ts` | `of(identityKey)`, `matches(identityKey, fingerprint)` | 22 character value carried after `#` in the link |
| `KeyMismatchError` | `errors.ts` | | Bundle and link disagree |

## Per chat keys

| Key | Type | Id |
| :--- | :--- | :--- |
| Identity | Ed25519 | |
| Signed prekey | X25519 | 1 |
| One-time prekey | X25519 | 1 |

Keys are fresh for every chat, so the first prekeys are always number 1.

## Bundle JSON

Matches the API spec's `Bundle`. Keys are base64url without padding; `oneTimePreKey` is absent once used.

```json
{
  "identityKey": "<Ed25519, 43 chars>",
  "signedPreKey": { "id": 1, "publicKey": "<X25519>", "signature": "<Ed25519, 86 chars>" },
  "oneTimePreKey": { "id": 1, "publicKey": "<X25519>" }
}
```

## What `verify` checks

1. `SHA-256(identityKey)[0..16]` equals the link fingerprint (constant time).
2. The signed prekey's signature verifies under `identityKey`.

Either failure throws `KeyMismatchError`. `fromJSON` separately rejects wrong key lengths and invalid base64url with `CryptoError`.

## Attacks the tests cover

* The server swaps the signed prekey.
* The server swaps the whole bundle for another host's.
* The link carries another host's fingerprint.
* Malformed or wrong length keys.
