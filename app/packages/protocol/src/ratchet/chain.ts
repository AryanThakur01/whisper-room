import { Bytes } from "../crypto";
import { RatchetKdf } from "./kdf";

const CHAIN_KEY_LENGTH = 32;

/** A chain as plain data, for saving on this device only. */
export interface ChainSecrets {
  key: string;
  steps: number;
}

/** A sending or receiving chain: each step gives one message key and forgets the old chain key. */
export class Chain {
  constructor(
    private key: Uint8Array,
    private steps = 0,
  ) {}

  /** How many message keys this chain has handed out. */
  get length(): number {
    return this.steps;
  }

  nextMessageKey(): Uint8Array {
    const step = RatchetKdf.chainStep(this.key);
    this.key = step.chainKey;
    this.steps += 1;

    return step.messageKey;
  }

  clone(): Chain {
    return new Chain(this.key, this.steps);
  }

  export(): ChainSecrets {
    return { key: Bytes.toBase64Url(this.key), steps: this.steps };
  }

  static restore(secrets: ChainSecrets): Chain {
    const key = Bytes.fromBase64UrlOfLength(secrets.key, CHAIN_KEY_LENGTH, "Chain key");
    return new Chain(key, secrets.steps);
  }
}
