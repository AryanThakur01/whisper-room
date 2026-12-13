import type { X25519KeyPair } from "../crypto";
import type { Chain } from "./chain";

/** The values one side of a chat remembers between messages. */
export interface RatchetStateFields {
  rootKey: Uint8Array;
  sendingRatchet: X25519KeyPair;
  receivingRatchetKey: Uint8Array | null;
  sendingChain: Chain | null;
  receivingChain: Chain | null;
  previousSendingLength: number;
}

/** Everything one side of a chat remembers between messages. */
export class RatchetState implements RatchetStateFields {
  rootKey: Uint8Array;
  sendingRatchet: X25519KeyPair;
  receivingRatchetKey: Uint8Array | null;
  sendingChain: Chain | null;
  receivingChain: Chain | null;
  previousSendingLength: number;

  constructor(fields: RatchetStateFields) {
    this.rootKey = fields.rootKey;
    this.sendingRatchet = fields.sendingRatchet;
    this.receivingRatchetKey = fields.receivingRatchetKey;
    this.sendingChain = fields.sendingChain;
    this.receivingChain = fields.receivingChain;
    this.previousSendingLength = fields.previousSendingLength;
  }

  /** A working copy, so a message that fails leaves the real state untouched. */
  clone(): RatchetState {
    const sendingChain = this.sendingChain?.clone() ?? null;
    const receivingChain = this.receivingChain?.clone() ?? null;

    return new RatchetState({ ...this, sendingChain, receivingChain });
  }
}
