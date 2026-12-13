import { Bytes, CryptoError, X25519KeyPair } from "../crypto";

/** Bytes per counter in the encoded header (unsigned 32-bit, big endian). */
const COUNTER_LENGTH = 4;
const MAX_COUNTER = 0xffffffff;

/** The header as it travels in an envelope. */
export interface MessageHeaderJson {
  dh: string;
  pn: number;
  n: number;
}

/** Checks a counter fits the 32-bit field it is encoded into. */
const checkCounter = (value: number, label: string): number => {
  if (Number.isInteger(value) && value >= 0 && value <= MAX_COUNTER) return value;
  throw new CryptoError(`${label} must be a 32-bit unsigned integer`);
};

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

  static fromJSON(json: MessageHeaderJson): MessageHeader {
    const ratchetKey = Bytes.fromBase64UrlOfLength(json.dh, X25519KeyPair.KEY_LENGTH, "dh");
    const previousChainLength = checkCounter(json.pn, "pn");
    const messageNumber = checkCounter(json.n, "n");

    return new MessageHeader({ ratchetKey, previousChainLength, messageNumber });
  }

  toJSON(): MessageHeaderJson {
    const dh = Bytes.toBase64Url(this.ratchetKey);
    return { dh, pn: this.previousChainLength, n: this.messageNumber };
  }
}
