import { X25519KeyPair } from "../crypto";

/** The public half of a one-time prekey, as published in the bundle. */
export interface PublicOneTimePreKey {
  id: number;
  publicKey: Uint8Array;
}

/** A host's single-use X25519 prekey; the server drops it once a guest joins. */
export class OneTimePreKey {
  private constructor(
    readonly id: number,
    readonly keyPair: X25519KeyPair,
  ) {}

  static create(id: number): OneTimePreKey {
    return new OneTimePreKey(id, X25519KeyPair.generate());
  }

  static restore(id: number, privateKey: Uint8Array): OneTimePreKey {
    return new OneTimePreKey(id, X25519KeyPair.fromPrivateKey(privateKey));
  }

  toPublic(): PublicOneTimePreKey {
    return { id: this.id, publicKey: this.keyPair.publicKey };
  }
}
