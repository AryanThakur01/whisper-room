import { Bytes, X25519KeyPair } from "../crypto";
import type { InitiatorResult, ResponderResult } from "../x3dh";
import { Chain } from "./chain";
import { RatchetError } from "./errors";
import { RatchetKdf } from "./kdf";
import { MessageCipher } from "./message-cipher";
import { MessageHeader } from "./message-header";
import { RatchetState, type RatchetStateSecrets } from "./ratchet-state";
import { SafetyCode } from "../keys/safety-code";
import { SkippedKeys } from "./skipped-keys";

/** One encrypted message: the clear header and the ciphertext. */
export interface RatchetMessage {
  header: MessageHeader;
  ciphertext: Uint8Array;
}

/** One side of a chat's Double Ratchet session, started from the X3DH result. */
// The session's associated data: both identity keys (technical design section 5).
const SESSION_DATA_LENGTH = 64;

/** One side's whole session as plain data, for saving on this device only. */
export interface RatchetSecrets {
  state: RatchetStateSecrets;
  sessionData: string;
}

export class DoubleRatchet {
  private constructor(
    private state: RatchetState,
    private readonly sessionData: Uint8Array,
  ) {}

  /** Guest: starts sending at once, ratcheting against the host's signed prekey. */
  static initiator({ sharedKey, associatedData, peerRatchetKey }: InitiatorResult): DoubleRatchet {
    const sendingRatchet = X25519KeyPair.generate();
    const dhOutput = sendingRatchet.agree(peerRatchetKey);
    const root = RatchetKdf.rootStep(sharedKey, dhOutput);
    const state = new RatchetState({
      rootKey: root.rootKey,
      sendingRatchet,
      receivingRatchetKey: peerRatchetKey,
      sendingChain: new Chain(root.chainKey),
      receivingChain: null,
      previousSendingLength: 0,
      skippedKeys: new SkippedKeys(),
    });

    return new DoubleRatchet(state, associatedData);
  }

  /** Host: waits for the guest's first message, which triggers its first ratchet step. */
  static responder({ sharedKey, associatedData, ratchetKeyPair }: ResponderResult): DoubleRatchet {
    const state = new RatchetState({
      rootKey: sharedKey,
      sendingRatchet: ratchetKeyPair,
      receivingRatchetKey: null,
      sendingChain: null,
      receivingChain: null,
      previousSendingLength: 0,
      skippedKeys: new SkippedKeys(),
    });

    return new DoubleRatchet(state, associatedData);
  }

  /** The code both people compare; the session data is the guest's and the host's identity keys. */
  safetyCode(): SafetyCode {
    const half = SESSION_DATA_LENGTH / 2;
    return SafetyCode.of(this.sessionData.subarray(0, half), this.sessionData.subarray(half));
  }

  /** The session as plain data; named `export`, not `toJSON`, so it never leaks by accident. */
  export(): RatchetSecrets {
    return { state: this.state.export(), sessionData: Bytes.toBase64Url(this.sessionData) };
  }

  /** Rebuilds a session from `export()`; it carries on exactly where it stopped. */
  static restore(secrets: RatchetSecrets): DoubleRatchet {
    const sessionData = Bytes.fromBase64UrlOfLength(
      secrets.sessionData,
      SESSION_DATA_LENGTH,
      "Session data",
    );
    return new DoubleRatchet(RatchetState.restore(secrets.state), sessionData);
  }

  /** An independent copy of this session; tests use it to model a stolen device. */
  snapshot(): DoubleRatchet {
    return new DoubleRatchet(this.state.clone(), this.sessionData);
  }

  encrypt(plaintext: Uint8Array): RatchetMessage {
    const { sendingChain, sendingRatchet, previousSendingLength } = this.state;
    if (!sendingChain) throw new RatchetError("Cannot send before the first message arrives");

    const header = new MessageHeader({
      ratchetKey: sendingRatchet.publicKey,
      previousChainLength: previousSendingLength,
      messageNumber: sendingChain.length,
    });
    const messageKey = sendingChain.nextMessageKey();
    const ciphertext = MessageCipher.encrypt(messageKey, plaintext, this.sessionData, header);

    return { header, ciphertext };
  }

  /** Works on a copy of the state and keeps it only if the message decrypts. */
  decrypt({ header, ciphertext }: RatchetMessage): Uint8Array {
    const working = this.state.clone();
    const messageKey = DoubleRatchet.messageKeyFor(working, header);
    const plaintext = MessageCipher.decrypt(messageKey, ciphertext, this.sessionData, header);
    this.state = working;

    return plaintext;
  }

  /** Finds the key for a message: stored if it arrived late, otherwise from the chain. */
  private static messageKeyFor(state: RatchetState, header: MessageHeader): Uint8Array {
    const { ratchetKey, previousChainLength, messageNumber } = header;
    const skipped = state.skippedKeys.take(ratchetKey, messageNumber);
    if (skipped) return skipped;

    if (DoubleRatchet.isNewRatchetKey(state, header)) {
      state.skipReceivingTo(previousChainLength);
      DoubleRatchet.ratchetStep(state, header);
    }
    state.skipReceivingTo(messageNumber);

    const receivingChain = state.receivingChain;
    if (!receivingChain) throw new RatchetError("No receiving chain for this ratchet key");
    if (messageNumber < receivingChain.length) throw new RatchetError("Message already received");

    return receivingChain.nextMessageKey();
  }

  private static isNewRatchetKey(state: RatchetState, header: MessageHeader): boolean {
    const current = state.receivingRatchetKey;
    return current === null || !Bytes.equal(current, header.ratchetKey);
  }

  /** The DH ratchet: a new receiving chain from their key, then a new sending chain from ours. */
  private static ratchetStep(state: RatchetState, header: MessageHeader): void {
    const theirKey = header.ratchetKey;
    const receivingSecret = state.sendingRatchet.agree(theirKey);
    const receiving = RatchetKdf.rootStep(state.rootKey, receivingSecret);

    const sendingRatchet = X25519KeyPair.generate();
    const sendingSecret = sendingRatchet.agree(theirKey);
    const sending = RatchetKdf.rootStep(receiving.rootKey, sendingSecret);

    state.previousSendingLength = state.sendingChain?.length ?? 0;
    state.receivingRatchetKey = theirKey;
    state.receivingChain = new Chain(receiving.chainKey);
    state.sendingRatchet = sendingRatchet;
    state.sendingChain = new Chain(sending.chainKey);
    state.rootKey = sending.rootKey;
  }
}
