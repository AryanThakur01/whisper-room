import { Ed25519KeyPair } from "../crypto";
import { Fingerprint } from "./fingerprint";
import { OneTimePreKey } from "./one-time-pre-key";
import { PreKeyBundle } from "./pre-key-bundle";
import { SignedPreKey } from "./signed-pre-key";

/** Every chat starts from fresh keys, so the first prekeys are always number 1. */
const FIRST_PREKEY_ID = 1;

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
