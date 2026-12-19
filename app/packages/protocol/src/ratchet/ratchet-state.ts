import { Bytes, X25519KeyPair } from "../crypto";
import { Chain, type ChainSecrets } from "./chain";
import { RatchetError } from "./errors";
import { SkippedKeys, type SkippedKeysSecrets } from "./skipped-keys";

const ROOT_KEY_LENGTH = 32;

/** A ratchet state as plain data, for saving on this device only. */
export interface RatchetStateSecrets {
  rootKey: string;
  sendingRatchetPrivateKey: string;
  receivingRatchetKey: string | null;
  sendingChain: ChainSecrets | null;
  receivingChain: ChainSecrets | null;
  previousSendingLength: number;
  skippedKeys: SkippedKeysSecrets;
}

const encode = Bytes.toBase64Url;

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

  export(): RatchetStateSecrets {
    const receivingKey = this.receivingRatchetKey;
    return {
      rootKey: encode(this.rootKey),
      sendingRatchetPrivateKey: encode(this.sendingRatchet.privateKey),
      receivingRatchetKey: receivingKey && encode(receivingKey),
      sendingChain: this.sendingChain?.export() ?? null,
      receivingChain: this.receivingChain?.export() ?? null,
      previousSendingLength: this.previousSendingLength,
      skippedKeys: this.skippedKeys.export(),
    };
  }

  /** Rebuilds a state from `export()`; every key length is checked. */
  static restore(secrets: RatchetStateSecrets): RatchetState {
    const keyLength = X25519KeyPair.KEY_LENGTH;
    const decodeKey = (text: string, label: string) =>
      Bytes.fromBase64UrlOfLength(text, keyLength, label);
    const receivingKey = secrets.receivingRatchetKey;
    return new RatchetState({
      rootKey: Bytes.fromBase64UrlOfLength(secrets.rootKey, ROOT_KEY_LENGTH, "Root key"),
      sendingRatchet: X25519KeyPair.fromPrivateKey(
        decodeKey(secrets.sendingRatchetPrivateKey, "Ratchet key"),
      ),
      receivingRatchetKey:
        receivingKey === null ? null : decodeKey(receivingKey, "Peer ratchet key"),
      sendingChain: secrets.sendingChain && Chain.restore(secrets.sendingChain),
      receivingChain: secrets.receivingChain && Chain.restore(secrets.receivingChain),
      previousSendingLength: secrets.previousSendingLength,
      skippedKeys: SkippedKeys.restore(secrets.skippedKeys),
    });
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
