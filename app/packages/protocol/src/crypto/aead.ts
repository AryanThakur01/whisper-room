import { Bytes } from "./bytes";
import { DecryptionError } from "./errors";
import { Sodium } from "./sodium";

/** libsodium's "secret nonce" argument, which XChaCha20-Poly1305 does not use. */
const UNUSED_SECRET_NONCE = null;

/** XChaCha20-Poly1305 authenticated encryption. */
export class Aead {
  static readonly KEY_LENGTH = 32;
  static readonly NONCE_LENGTH = 24;
  static readonly TAG_LENGTH = 16;

  /** Encrypts with a fresh random nonce; output is nonce followed by ciphertext. */
  static encrypt(key: Uint8Array, plaintext: Uint8Array, associatedData: Uint8Array): Uint8Array {
    const nonce = Bytes.random(Aead.NONCE_LENGTH);
    const ciphertext = Aead.seal(key, nonce, plaintext, associatedData);

    return Bytes.concat(nonce, ciphertext);
  }

  /** Reverses `encrypt`: splits off the nonce, then opens the ciphertext. */
  static decrypt(key: Uint8Array, sealed: Uint8Array, associatedData: Uint8Array): Uint8Array {
    if (sealed.length < Aead.NONCE_LENGTH + Aead.TAG_LENGTH) throw new DecryptionError();

    const nonce = sealed.subarray(0, Aead.NONCE_LENGTH);
    const ciphertext = sealed.subarray(Aead.NONCE_LENGTH);

    return Aead.open(key, nonce, ciphertext, associatedData);
  }

  /** Encrypts with a nonce the caller guarantees is never reused with this key. */
  static seal(
    key: Uint8Array,
    nonce: Uint8Array,
    plaintext: Uint8Array,
    associatedData: Uint8Array,
  ): Uint8Array {
    Aead.assertKeyAndNonce(key, nonce);

    const seal = Sodium.lib.crypto_aead_xchacha20poly1305_ietf_encrypt;
    return seal(plaintext, associatedData, UNUSED_SECRET_NONCE, nonce, key);
  }

  static open(
    key: Uint8Array,
    nonce: Uint8Array,
    ciphertext: Uint8Array,
    associatedData: Uint8Array,
  ): Uint8Array {
    Aead.assertKeyAndNonce(key, nonce);

    const open = Sodium.lib.crypto_aead_xchacha20poly1305_ietf_decrypt;
    try {
      return open(UNUSED_SECRET_NONCE, ciphertext, associatedData, nonce, key);
    } catch {
      throw new DecryptionError();
    }
  }

  private static assertKeyAndNonce(key: Uint8Array, nonce: Uint8Array): void {
    Bytes.assertLength(key, Aead.KEY_LENGTH, "AEAD key");
    Bytes.assertLength(nonce, Aead.NONCE_LENGTH, "AEAD nonce");
  }
}
