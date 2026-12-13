import { Ed25519, Ed25519KeyPair, X25519KeyPair } from "../crypto";
import type { PreKeyBundle } from "../keys";
import { KeyAgreement } from "./key-agreement";
import { X3dhHeader } from "./x3dh-header";

/** What the guest holds after X3DH: the shared key plus what the ratchet and host need. */
export interface InitiatorResult {
  identity: Ed25519KeyPair;
  sharedKey: Uint8Array;
  associatedData: Uint8Array;
  header: X3dhHeader;
  peerRatchetKey: Uint8Array;
}

/** The guest's side of X3DH: it starts the handshake from the host's bundle. */
export class X3dhInitiator {
  /** Throws `KeyMismatchError` before any key agreement if the bundle is not the link's host. */
  static start(bundle: PreKeyBundle, expectedFingerprint: string): InitiatorResult {
    bundle.verify(expectedFingerprint);

    const identity = Ed25519KeyPair.generate();
    const ephemeral = X25519KeyPair.generate();
    const hostIdentity = Ed25519.publicKeyToX25519(bundle.identityKey);
    const hostSignedPreKey = bundle.signedPreKey.publicKey;
    const hostOneTimePreKey = bundle.oneTimePreKey;

    /** DH1 to DH3 as in the technical design (section 5); DH4 needs a one-time prekey. */
    const dhOutputs = [
      identity.toX25519().agree(hostSignedPreKey),
      ephemeral.agree(hostIdentity),
      ephemeral.agree(hostSignedPreKey),
    ];
    if (hostOneTimePreKey) dhOutputs.push(ephemeral.agree(hostOneTimePreKey.publicKey));

    const sharedKey = KeyAgreement.sharedKey(dhOutputs);
    const associatedData = KeyAgreement.associatedData(identity.publicKey, bundle.identityKey);
    const header = new X3dhHeader({
      identityKey: identity.publicKey,
      ephemeralKey: ephemeral.publicKey,
      signedPreKeyId: bundle.signedPreKey.id,
      oneTimePreKeyId: hostOneTimePreKey?.id ?? null,
    });

    return { identity, sharedKey, associatedData, header, peerRatchetKey: hostSignedPreKey };
  }
}
