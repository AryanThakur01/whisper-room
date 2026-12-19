import { Bytes, Ed25519, type Ed25519KeyPair, X25519KeyPair } from "../crypto";

/** The public half of a signed prekey, as published in the bundle. */
export interface PublicSignedPreKey {
  id: number;
  publicKey: Uint8Array;
  signature: Uint8Array;
}

/** A host's X25519 prekey, signed by its identity key so the guest can trust it. */
export class SignedPreKey {
  static readonly CONTEXT = Bytes.fromUtf8("WR_SPK_v1");

  private constructor(
    readonly id: number,
    readonly keyPair: X25519KeyPair,
    readonly signature: Uint8Array,
  ) {}

  static create(id: number, identity: Ed25519KeyPair): SignedPreKey {
    const keyPair = X25519KeyPair.generate();
    const signature = identity.sign(SignedPreKey.signedMessage(keyPair.publicKey));

    return new SignedPreKey(id, keyPair, signature);
  }

  /** Rebuilds a saved prekey; the signature was checked when it was made. */
  static restore(id: number, privateKey: Uint8Array, signature: Uint8Array): SignedPreKey {
    Bytes.assertLength(signature, Ed25519.SIGNATURE_LENGTH, "Signed prekey signature");
    return new SignedPreKey(id, X25519KeyPair.fromPrivateKey(privateKey), signature);
  }

  /** Checks that `identityKey` signed this prekey. */
  static isValid(identityKey: Uint8Array, preKey: PublicSignedPreKey): boolean {
    const message = SignedPreKey.signedMessage(preKey.publicKey);
    return Ed25519.verify(identityKey, message, preKey.signature);
  }

  private static signedMessage(publicKey: Uint8Array): Uint8Array {
    return Bytes.concat(SignedPreKey.CONTEXT, publicKey);
  }

  toPublic(): PublicSignedPreKey {
    return { id: this.id, publicKey: this.keyPair.publicKey, signature: this.signature };
  }
}
