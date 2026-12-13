import { Bytes } from "../crypto";

/** Bytes per counter in the encoded header (unsigned 32-bit, big endian). */
const COUNTER_LENGTH = 4;

/** The header's fields. */
export interface MessageHeaderFields {
  ratchetKey: Uint8Array;
  previousChainLength: number;
  messageNumber: number;
}

/** Sent in the clear with every message and authenticated as associated data. */
export class MessageHeader implements MessageHeaderFields {
  readonly ratchetKey: Uint8Array;
  readonly previousChainLength: number;
  readonly messageNumber: number;

  constructor(fields: MessageHeaderFields) {
    this.ratchetKey = fields.ratchetKey;
    this.previousChainLength = fields.previousChainLength;
    this.messageNumber = fields.messageNumber;
  }

  toBytes(): Uint8Array {
    const counters = new Uint8Array(2 * COUNTER_LENGTH);
    const view = new DataView(counters.buffer);
    view.setUint32(0, this.previousChainLength);
    view.setUint32(COUNTER_LENGTH, this.messageNumber);

    return Bytes.concat(this.ratchetKey, counters);
  }
}
