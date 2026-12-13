import { Bytes } from "./bytes";
import { CryptoError } from "./errors";
import { Sodium } from "./sodium";

/** An X25519 key pair for Diffie-Hellman agreement (prekeys, ephemeral and ratchet keys). */
export class X25519KeyPair {
  static readonly KEY_LENGTH = 32;

  private constructor(
    readonly publicKey: Uint8Array,
    readonly privateKey: Uint8Array,
  ) {}

  static generate(): X25519KeyPair {
    const privateKey = Bytes.random(X25519KeyPair.KEY_LENGTH);
    return X25519KeyPair.fromPrivateKey(privateKey);
  }

  static fromPrivateKey(privateKey: Uint8Array): X25519KeyPair {
    Bytes.assertLength(privateKey, X25519KeyPair.KEY_LENGTH, "X25519 private key");

    const publicKey = Sodium.lib.crypto_scalarmult_base(privateKey);
    return new X25519KeyPair(publicKey, privateKey);
  }

  /** Computes the shared secret with another party's public key. */
  agree(theirPublicKey: Uint8Array): Uint8Array {
    Bytes.assertLength(theirPublicKey, X25519KeyPair.KEY_LENGTH, "X25519 public key");

    try {
      return Sodium.lib.crypto_scalarmult(this.privateKey, theirPublicKey);
    } catch {
      throw new CryptoError("X25519 public key is invalid (low order)");
    }
  }
}
