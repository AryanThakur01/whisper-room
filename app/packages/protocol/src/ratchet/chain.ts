import { RatchetKdf } from "./kdf";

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
}
