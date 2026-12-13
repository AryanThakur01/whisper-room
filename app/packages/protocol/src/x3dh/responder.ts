import { Ed25519, type X25519KeyPair } from "../crypto";
import type { HostKeys, OneTimePreKey } from "../keys";
import { X3dhError } from "./errors";
import { KeyAgreement } from "./key-agreement";
import type { X3dhHeader } from "./x3dh-header";

/** What the host holds after X3DH: the same shared key, the guest's identity and its ratchet key. */
export interface ResponderResult {
  sharedKey: Uint8Array;
  associatedData: Uint8Array;
  peerIdentityKey: Uint8Array;
  ratchetKeyPair: X25519KeyPair;
}

/** The host's side of X3DH: it repeats the guest's key agreement from the header. */
export class X3dhResponder {
  static accept(host: HostKeys, header: X3dhHeader): ResponderResult {
    const signedPreKey = X3dhResponder.signedPreKeyFor(host, header);
    const oneTimePreKey = X3dhResponder.oneTimePreKeyFor(host, header);
    const guestIdentity = Ed25519.publicKeyToX25519(header.identityKey);

    /** The guest's DH1 to DH4, computed from the host's private keys. */
    const dhOutputs = [
      signedPreKey.agree(guestIdentity),
      host.identity.toX25519().agree(header.ephemeralKey),
      signedPreKey.agree(header.ephemeralKey),
    ];
    if (oneTimePreKey) dhOutputs.push(oneTimePreKey.keyPair.agree(header.ephemeralKey));

    const sharedKey = KeyAgreement.sharedKey(dhOutputs);
    const associatedData = KeyAgreement.associatedData(header.identityKey, host.identity.publicKey);
    if (oneTimePreKey) host.deleteOneTimePreKey();

    return {
      sharedKey,
      associatedData,
      peerIdentityKey: header.identityKey,
      ratchetKeyPair: signedPreKey,
    };
  }

  private static signedPreKeyFor(host: HostKeys, header: X3dhHeader): X25519KeyPair {
    if (header.signedPreKeyId !== host.signedPreKey.id) {
      throw new X3dhError(`Unknown signed prekey ${header.signedPreKeyId}`);
    }
    return host.signedPreKey.keyPair;
  }

  private static oneTimePreKeyFor(host: HostKeys, header: X3dhHeader): OneTimePreKey | null {
    if (header.oneTimePreKeyId === null) return null;

    const oneTimePreKey = host.findOneTimePreKey(header.oneTimePreKeyId);
    if (!oneTimePreKey) {
      throw new X3dhError(`One-time prekey ${header.oneTimePreKeyId} is unknown or used`);
    }
    return oneTimePreKey;
  }
}
