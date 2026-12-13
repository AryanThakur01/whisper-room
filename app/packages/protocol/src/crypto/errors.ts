/** Invalid input to a crypto operation, such as a key of the wrong length. */
export class CryptoError extends Error {
  override name = "CryptoError";
}

/** Ciphertext failed authentication: tampered, wrong key or wrong associated data. */
export class DecryptionError extends CryptoError {
  override name = "DecryptionError";

  constructor() {
    super("Decryption failed");
  }
}
