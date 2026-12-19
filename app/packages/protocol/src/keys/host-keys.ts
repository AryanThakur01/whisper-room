import { Bytes, Ed25519KeyPair } from "../crypto";
import { Fingerprint } from "./fingerprint";
import { OneTimePreKey } from "./one-time-pre-key";
import { PreKeyBundle } from "./pre-key-bundle";
import { SignedPreKey } from "./signed-pre-key";

/** Every chat starts from fresh keys, so the first prekeys are always number 1. */
const FIRST_PREKEY_ID = 1;

/** A host's private keys as plain data, for saving on this device only. */
export interface HostKeysSecrets {
  identityPrivateKey: string;
  signedPreKey: { id: number; privateKey: string; signature: string };
  oneTimePreKey: { id: number; privateKey: string } | null;
}

const encode = Bytes.toBase64Url;
const decode = Bytes.fromBase64Url;

/** The keys a host creates for one chat; only the bundle leaves the device. */
export class HostKeys {
  private constructor(
    readonly identity: Ed25519KeyPair,
    readonly signedPreKey: SignedPreKey,
    private oneTimeKey: OneTimePreKey | null,
  ) {}

  static generate(): HostKeys {
    const identity = Ed25519KeyPair.generate();
    const signedPreKey = SignedPreKey.create(FIRST_PREKEY_ID, identity);
    const oneTimePreKey = OneTimePreKey.create(FIRST_PREKEY_ID);

    return new HostKeys(identity, signedPreKey, oneTimePreKey);
  }

  /** Rebuilds the keys from `export()`; lengths are checked, so a damaged record fails loudly. */
  static restore(secrets: HostKeysSecrets): HostKeys {
    const identity = Ed25519KeyPair.fromPrivateKey(decode(secrets.identityPrivateKey));
    const saved = secrets.signedPreKey;
    const signedPreKey = SignedPreKey.restore(
      saved.id,
      decode(saved.privateKey),
      decode(saved.signature),
    );
    const oneTime = secrets.oneTimePreKey;
    const oneTimePreKey = oneTime && OneTimePreKey.restore(oneTime.id, decode(oneTime.privateKey));

    return new HostKeys(identity, signedPreKey, oneTimePreKey);
  }

  /** The private keys as plain data; named `export`, not `toJSON`, so it never leaks by accident. */
  export(): HostKeysSecrets {
    const { id, keyPair, signature } = this.signedPreKey;
    const oneTime = this.oneTimeKey;

    return {
      identityPrivateKey: encode(this.identity.exportPrivateKey()),
      signedPreKey: { id, privateKey: encode(keyPair.privateKey), signature: encode(signature) },
      oneTimePreKey: oneTime && { id: oneTime.id, privateKey: encode(oneTime.keyPair.privateKey) },
    };
  }

  get oneTimePreKey(): OneTimePreKey | null {
    return this.oneTimeKey;
  }

  findOneTimePreKey(id: number): OneTimePreKey | null {
    return this.oneTimeKey?.id === id ? this.oneTimeKey : null;
  }

  /** Called once a guest has used it; it must never serve a second handshake. */
  deleteOneTimePreKey(): void {
    this.oneTimeKey = null;
  }

  get fingerprint(): string {
    return Fingerprint.of(this.identity.publicKey);
  }

  toBundle(): PreKeyBundle {
    const signedPreKey = this.signedPreKey.toPublic();
    const oneTimePreKey = this.oneTimeKey?.toPublic() ?? null;

    return new PreKeyBundle(this.identity.publicKey, signedPreKey, oneTimePreKey);
  }
}
