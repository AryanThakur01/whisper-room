import { Bytes } from "./bytes";
import { DecryptionError } from "./errors";
import { Sodium } from "./sodium";

/** libsodium's "secret nonce" argument, which XChaCha20-Poly1305 does not use. */
const UNUSED_SECRET_NONCE = null;

/** XChaCha20-Poly1305 authenticated encryption; output is nonce followed by ciphertext. */
export class Aead {
  static readonly KEY_LENGTH = 32;
  static readonly NONCE_LENGTH = 24;
  static readonly TAG_LENGTH = 16;

  static encrypt(key: Uint8Array, plaintext: Uint8Array, associatedData: Uint8Array): Uint8Array {
    Bytes.assertLength(key, Aead.KEY_LENGTH, "AEAD key");

    const seal = Sodium.lib.crypto_aead_xchacha20poly1305_ietf_encrypt;
    const nonce = Bytes.random(Aead.NONCE_LENGTH);
    const ciphertext = seal(plaintext, associatedData, UNUSED_SECRET_NONCE, nonce, key);

    return Bytes.concat(nonce, ciphertext);
  }

  static decrypt(key: Uint8Array, sealed: Uint8Array, associatedData: Uint8Array): Uint8Array {
    Bytes.assertLength(key, Aead.KEY_LENGTH, "AEAD key");
    if (sealed.length < Aead.NONCE_LENGTH + Aead.TAG_LENGTH) throw new DecryptionError();

    const open = Sodium.lib.crypto_aead_xchacha20poly1305_ietf_decrypt;
    const nonce = sealed.subarray(0, Aead.NONCE_LENGTH);
    const ciphertext = sealed.subarray(Aead.NONCE_LENGTH);

    try {
      return open(UNUSED_SECRET_NONCE, ciphertext, associatedData, nonce, key);
    } catch {
      throw new DecryptionError();
    }
  }
}
