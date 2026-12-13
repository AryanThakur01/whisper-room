import type { X25519KeyPair } from "../crypto";
import type { Chain } from "./chain";
import { RatchetError } from "./errors";
import { SkippedKeys } from "./skipped-keys";

/** The values one side of a chat remembers between messages. */
export interface RatchetStateFields {
  rootKey: Uint8Array;
  sendingRatchet: X25519KeyPair;
  receivingRatchetKey: Uint8Array | null;
  sendingChain: Chain | null;
  receivingChain: Chain | null;
  previousSendingLength: number;
  skippedKeys: SkippedKeys;
}

/** Everything one side of a chat remembers between messages. */
export class RatchetState implements RatchetStateFields {
  rootKey: Uint8Array;
  sendingRatchet: X25519KeyPair;
  receivingRatchetKey: Uint8Array | null;
  sendingChain: Chain | null;
  receivingChain: Chain | null;
  previousSendingLength: number;
  skippedKeys: SkippedKeys;

  constructor(fields: RatchetStateFields) {
    this.rootKey = fields.rootKey;
    this.sendingRatchet = fields.sendingRatchet;
    this.receivingRatchetKey = fields.receivingRatchetKey;
    this.sendingChain = fields.sendingChain;
    this.receivingChain = fields.receivingChain;
    this.previousSendingLength = fields.previousSendingLength;
    this.skippedKeys = fields.skippedKeys;
  }

  /** A working copy, so a message that fails leaves the real state untouched. */
  clone(): RatchetState {
    const sendingChain = this.sendingChain?.clone() ?? null;
    const receivingChain = this.receivingChain?.clone() ?? null;
    const skippedKeys = this.skippedKeys.clone();

    return new RatchetState({ ...this, sendingChain, receivingChain, skippedKeys });
  }

  /** Advances the receiving chain to `messageNumber`, storing the keys it passes over. */
  skipReceivingTo(messageNumber: number): void {
    const chain = this.receivingChain;
    const ratchetKey = this.receivingRatchetKey;
    if (!chain || !ratchetKey) return;

    const gap = messageNumber - chain.length;
    if (gap > SkippedKeys.MAX_KEYS) throw new RatchetError(`Too many skipped messages (${gap})`);

    while (chain.length < messageNumber) {
      const skippedNumber = chain.length;
      this.skippedKeys.add(ratchetKey, skippedNumber, chain.nextMessageKey());
    }
  }
}
