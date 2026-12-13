import { Bytes } from "./bytes";
import { Sodium } from "./sodium";
import { X25519KeyPair } from "./x25519";

/** Ed25519 operations that only need a public key. */
export class Ed25519 {
  static readonly PUBLIC_KEY_LENGTH = 32;
  static readonly SIGNATURE_LENGTH = 64;

  static verify(publicKey: Uint8Array, message: Uint8Array, signature: Uint8Array): boolean {
    if (publicKey.length !== Ed25519.PUBLIC_KEY_LENGTH) return false;
    if (signature.length !== Ed25519.SIGNATURE_LENGTH) return false;

    return Sodium.lib.crypto_sign_verify_detached(signature, message, publicKey);
  }

  /** Converts an identity public key to X25519, so it can be used in X3DH. */
  static publicKeyToX25519(publicKey: Uint8Array): Uint8Array {
    Bytes.assertLength(publicKey, Ed25519.PUBLIC_KEY_LENGTH, "Ed25519 public key");
    return Sodium.lib.crypto_sign_ed25519_pk_to_curve25519(publicKey);
  }
}

/** An Ed25519 identity key pair: signs prekeys and doubles as an X25519 key for X3DH. */
export class Ed25519KeyPair {
  private constructor(
    readonly publicKey: Uint8Array,
    private readonly privateKey: Uint8Array,
  ) {}

  static generate(): Ed25519KeyPair {
    const { publicKey, privateKey } = Sodium.lib.crypto_sign_keypair();
    return new Ed25519KeyPair(publicKey, privateKey);
  }

  sign(message: Uint8Array): Uint8Array {
    return Sodium.lib.crypto_sign_detached(message, this.privateKey);
  }

  toX25519(): X25519KeyPair {
    const privateKey = Sodium.lib.crypto_sign_ed25519_sk_to_curve25519(this.privateKey);
    return X25519KeyPair.fromPrivateKey(privateKey);
  }
}
