import { Bytes, Ed25519, X25519KeyPair } from "../crypto";
import type { BundleJson } from "./bundle-json";
import { KeyMismatchError } from "./errors";
import { Fingerprint } from "./fingerprint";
import type { PublicOneTimePreKey } from "./one-time-pre-key";
import { SignedPreKey, type PublicSignedPreKey } from "./signed-pre-key";

/** Decodes a base64url key and checks its length. */
const decodeKey = (text: string, length: number, label: string): Uint8Array => {
  const bytes = Bytes.fromBase64Url(text);
  Bytes.assertLength(bytes, length, label);
  return bytes;
};

/** The host's public keys, which a guest fetches to start the X3DH handshake. */
export class PreKeyBundle {
  constructor(
    readonly identityKey: Uint8Array,
    readonly signedPreKey: PublicSignedPreKey,
    readonly oneTimePreKey: PublicOneTimePreKey | null,
  ) {}

  static fromJSON(json: BundleJson): PreKeyBundle {
    const identityKey = decodeKey(json.identityKey, Ed25519.PUBLIC_KEY_LENGTH, "identityKey");
    const signedPreKey = {
      id: json.signedPreKey.id,
      publicKey: decodeKey(json.signedPreKey.publicKey, X25519KeyPair.KEY_LENGTH, "signedPreKey"),
      signature: decodeKey(json.signedPreKey.signature, Ed25519.SIGNATURE_LENGTH, "signature"),
    };
    const oneTimePreKey = json.oneTimePreKey && {
      id: json.oneTimePreKey.id,
      publicKey: decodeKey(json.oneTimePreKey.publicKey, X25519KeyPair.KEY_LENGTH, "oneTimePreKey"),
    };

    return new PreKeyBundle(identityKey, signedPreKey, oneTimePreKey ?? null);
  }

  toJSON(): BundleJson {
    const { id, publicKey, signature } = this.signedPreKey;
    const json: BundleJson = {
      identityKey: Bytes.toBase64Url(this.identityKey),
      signedPreKey: {
        id,
        publicKey: Bytes.toBase64Url(publicKey),
        signature: Bytes.toBase64Url(signature),
      },
    };

    if (this.oneTimePreKey) {
      const oneTimeKey = Bytes.toBase64Url(this.oneTimePreKey.publicKey);
      json.oneTimePreKey = { id: this.oneTimePreKey.id, publicKey: oneTimeKey };
    }
    return json;
  }

  /** Throws unless the bundle belongs to the host in the link and its prekey is properly signed. */
  verify(expectedFingerprint: string): void {
    if (!Fingerprint.matches(this.identityKey, expectedFingerprint)) {
      throw new KeyMismatchError("Identity key does not match the link fingerprint");
    }
    if (!SignedPreKey.isValid(this.identityKey, this.signedPreKey)) {
      throw new KeyMismatchError("Signed prekey signature is invalid");
    }
  }
}
