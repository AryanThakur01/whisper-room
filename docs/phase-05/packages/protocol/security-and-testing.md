# Protocol: Security and Testing

*`test/` · backlog B8, B9*

What the package guarantees, where those guarantees stop, and the tests that prove them.

## Guarantees

| Property | Meaning | Proved by |
| :--- | :--- | :--- |
| Server can't impersonate the host | A bundle not matching the link fingerprint, or with a bad prekey signature, stops the handshake | `keys/pre-key-bundle.test.ts`, `x3dh/handshake.test.ts` |
| Tamper rejection (R17) | Any changed bit in header or ciphertext is rejected; the session keeps working | `security/tamper.test.ts` |
| Replay rejection (R18) | A message is accepted once, whatever the timing or direction | `security/replay.test.ts` |
| Forward secrecy | A stolen state can't decrypt messages already read, or earlier turns | `security/forward-secrecy.test.ts` |
| Self-healing | A thief with a stolen state is locked out after one full round trip | `security/self-healing.test.ts` |
| Long-term key theft | Stolen host keys can't open a chat whose one-time prekey was used, nor any other chat | `security/key-compromise.test.ts` |
| Length hiding | Message length is visible only to the nearest 256 bytes | `ratchet/double-ratchet.test.ts` |

## Known limits

* **Until healing:** a stolen state reads new messages until the next full round trip.
* **Without a one-time prekey:** stolen long-term host keys reveal the first messages. Every chat has one, and the host deletes it after use.
* **Metadata:** the relay sees who talks to whom, when and roughly how much.
* **Device compromise:** malware on a device sees plaintext; no protocol prevents that.

## Test suites

All commands from `app/`.

| Command | Runs |
| :--- | :--- |
| `pnpm test` | Every package |
| `pnpm --filter @whisper-room/protocol test` | This package only |
| `pnpm --filter @whisper-room/protocol exec vitest run test/security` | Attack scenarios only |

| Folder | Focus |
| :--- | :--- |
| `test/crypto/` | Wrappers, against published test vectors |
| `test/keys/` | Fingerprint, prekeys, bundle validation |
| `test/x3dh/` | Header, key agreement, full handshake |
| `test/ratchet/` | KDFs, chains, header, padding, conversations, out of order delivery |
| `test/envelope/` | Wire format |
| `test/security/` | Tamper, replay, forward secrecy, self-healing, key compromise |

## Test helpers

| Helper | Purpose |
| :--- | :--- |
| `test/setup.ts` | Runs `Sodium.init()` before every test file |
| `test/ratchet/session-pair.ts` | `createSessionPair()`: a real X3DH handshake, returns both ratchets |
| `test/security/wire-session.ts` | `WireSession`: messages always travel as envelope JSON; `expectRejected()` asserts a `CryptoError` and that the session still works |

## Checking the tests themselves

The security suites were checked by breaking the code on purpose and confirming a test failed each time:

| Deliberate bug | Caught |
| :--- | :--- |
| Header left out of the associated data | Yes |
| Skipped keys not deleted after use | Yes |
| No working copy during decryption | Yes |
| One-time prekey not deleted | Yes |
| DH4 left out of the shared key | Yes, after the key compromise test was rewritten to attack by hand |
| Host never makes a fresh ratchet key | Yes, though it breaks every conversation, not only the healing test |
