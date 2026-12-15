# Protocol: Crypto

*`src/crypto/` · backlog B2*

Thin classes over libsodium (`libsodium-wrappers-sumo`). Everything above this layer uses these classes, never libsodium directly.

## Classes

| Class | File | Methods | Used for |
| :--- | :--- | :--- | :--- |
| `Sodium` | `sodium.ts` | `init()`, `lib` | Loads libsodium once; every class reads it through `Sodium.lib` |
| `Bytes` | `bytes.ts` | `random`, `concat`, `equal`, `assertLength`, `toBase64Url`, `fromBase64Url`, `fromBase64UrlOfLength`, `toHex`, `fromHex`, `fromUtf8` | Byte helpers and encodings |
| `Hash` | `hash.ts` | `sha256`, `sha512` | Fingerprints, safety code |
| `Hmac` | `hmac.ts` | `sha256(key, message)` | KDF_CK and HKDF |
| `Hkdf` | `hkdf.ts` | `derive`, `extract`, `expand` | Every key derivation |
| `X25519KeyPair` | `x25519.ts` | `generate`, `fromPrivateKey`, `agree(theirPublicKey)` | Prekeys, ephemeral and ratchet keys |
| `Ed25519`, `Ed25519KeyPair` | `ed25519.ts` | `verify`, `publicKeyToX25519`; `generate`, `sign`, `toX25519` | Identity keys and prekey signatures |
| `Aead` | `aead.ts` | `seal`, `open` (caller's nonce); `encrypt`, `decrypt` (random nonce in front) | XChaCha20-Poly1305 |

## Details worth knowing

* **`Bytes.equal` is constant time**, so comparisons never leak where two values differ.
* **`Bytes.fromUtf8` uses `TextEncoder`**, not libsodium, so constants like `"WR_SPK_v1"` can be created at import time.
* **`Bytes.fromBase64Url` throws `CryptoError`** on invalid input, because keys arrive from an untrusted server. `fromBase64UrlOfLength` also checks the length.
* **HKDF is built on `Hmac`:** this libsodium build has no HKDF function, so `Hkdf` implements RFC 5869 and is checked against its test vectors.
* **`X25519KeyPair.agree` rejects low order public keys** (an all zero shared secret) with `CryptoError`.
* **`Ed25519.verify` returns `false`** for a malformed key or signature instead of throwing.
* **`Aead.open` throws `DecryptionError`** for any failure: tampering, wrong key, wrong nonce, wrong associated data.

## Test vectors

| Test | Standard |
| :--- | :--- |
| `hkdf.test.ts` | RFC 5869 test cases 1 to 3 |
| `hmac.test.ts` | RFC 4231 test cases 2 and 6 |
| `x25519.test.ts` | RFC 7748 section 6.1 |
| `hash.test.ts` | FIPS 180-2 "abc" vectors |
