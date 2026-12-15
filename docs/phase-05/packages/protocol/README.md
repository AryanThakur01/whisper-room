# Protocol Package

*Phase 5: Build · `app/packages/protocol` · `@whisper-room/protocol`*

The Signal Protocol for Whisper Room: key generation, the X3DH handshake, the Double Ratchet and the wire envelope. Pure TypeScript on libsodium, with no network, storage or UI code.

## Who uses it

| User | Uses |
| :--- | :--- |
| `apps/web` | Everything: the host and guest run the whole protocol in the browser |
| `apps/server` | Only `PROTOCOL_VERSION` and the JSON shapes (`BundleJson`, `EnvelopeJson`); the relay never decrypts |

It is an internal package: `package.json` exports `src/index.ts` directly, so apps compile it themselves and there is no build step.

## Layout

```
src/
  crypto/     libsodium wrappers: bytes, hashes, HKDF, X25519, Ed25519, AEAD
  keys/       host keys, signed and one-time prekeys, bundle, fingerprint
  x3dh/       the handshake: guest (initiator) and host (responder)
  ratchet/    the Double Ratchet: chains, KDFs, header, padding, skipped keys
  envelope/   the wire format of one encrypted message
  index.ts    re-exports everything, plus PROTOCOL_VERSION
test/         one folder per module, plus security/ for attack scenarios
```

## Quick start: a full chat

```ts
import {
  Bytes, DoubleRatchet, Envelope, HostKeys, PreKeyBundle, Sodium, X3dhInitiator, X3dhResponder,
} from "@whisper-room/protocol";

await Sodium.init();

// Host: create keys, send the bundle to the relay, put the fingerprint in the link
const hostKeys = HostKeys.generate();
const bundleJson = hostKeys.toBundle().toJSON();
const fingerprint = hostKeys.fingerprint;

// Guest: check the bundle against the link, run X3DH, send the first message
const handshake = X3dhInitiator.start(PreKeyBundle.fromJSON(bundleJson), fingerprint);
const guest = DoubleRatchet.initiator(handshake);
const joinEnvelope = new Envelope(guest.encrypt(Bytes.fromUtf8("hi")), handshake.header).toJSON();

// Host: finish X3DH from the header, read the message, reply
const received = Envelope.fromJSON(joinEnvelope);
const host = DoubleRatchet.responder(X3dhResponder.accept(hostKeys, received.x3dh!));
host.decrypt(received.message);
const replyJson = new Envelope(host.encrypt(Bytes.fromUtf8("hello"))).toJSON();
```

Every message after the first is `new Envelope(ratchet.encrypt(bytes)).toJSON()` to send and `ratchet.decrypt(Envelope.fromJSON(json).message)` to read.

## Modules

| Page | Covers | Backlog |
| :--- | :--- | :--- |
| [Crypto](crypto.md) | `Sodium`, `Bytes`, `Hash`, `Hmac`, `Hkdf`, `X25519KeyPair`, `Ed25519`, `Aead` | B2 |
| [Keys](keys.md) | `HostKeys`, `SignedPreKey`, `OneTimePreKey`, `PreKeyBundle`, `Fingerprint` | B3 |
| [X3DH](x3dh.md) | `X3dhInitiator`, `X3dhResponder`, `KeyAgreement`, `X3dhHeader` | B4 |
| [Double Ratchet](ratchet.md) | `DoubleRatchet`, `Chain`, `RatchetKdf`, `MessageHeader`, `Padding`, `SkippedKeys` | B5, B6 |
| [Envelope](envelope.md) | `Envelope` and its JSON | B7 |
| [Security and testing](security-and-testing.md) | Guarantees, known limits, test suites | B8, B9 |

## Errors

Every rejection is a `CryptoError`, so one `catch` handles all of them.

| Error | Thrown when | Client shows |
| :--- | :--- | :--- |
| `CryptoError` | Bad input: wrong key length, invalid base64url, bad padding | Generic error |
| `DecryptionError` | A message fails authentication: tampered, wrong key, wrong chat | "Message rejected" notice |
| `KeyMismatchError` | The bundle does not match the link fingerprint, or its prekey signature is invalid | Key mismatch screen |
| `X3dhError` | The X3DH header names a prekey the host does not have, or one already used | Generic error |
| `RatchetError` | Host sends too early, duplicate message, gap over 1,000 | "Message rejected" notice |

## Before first use

Call `await Sodium.init()` once at start up. Any crypto call before it throws `CryptoError("Call Sodium.init() before using crypto")`.
