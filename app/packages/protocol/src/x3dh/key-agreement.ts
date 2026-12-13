import { Bytes, Hkdf } from "../crypto";

/** The HKDF settings that turn the X3DH Diffie-Hellman outputs into one shared key. */
const HKDF_SETTINGS = {
  salt: new Uint8Array(32),
  info: Bytes.fromUtf8("WR_X3DH_v1"),
  length: 32,
};

/** Signal's 32 bytes of 0xFF placed before the DH outputs (domain separation for X25519). */
const PADDING = new Uint8Array(32).fill(0xff);

/** The two derivations both sides of X3DH perform identically. */
export class KeyAgreement {
  static sharedKey(dhOutputs: Uint8Array[]): Uint8Array {
    const ikm = Bytes.concat(PADDING, ...dhOutputs);
    return Hkdf.derive({ ...HKDF_SETTINGS, ikm });
  }

  /** Both identity keys, guest first, bound into every message of the chat. */
  static associatedData(guestIdentityKey: Uint8Array, hostIdentityKey: Uint8Array): Uint8Array {
    return Bytes.concat(guestIdentityKey, hostIdentityKey);
  }
}
