import { Bytes, Hkdf, Hmac } from "../crypto";

const ROOT_INFO = Bytes.fromUtf8("WR_Ratchet_v1");
const MESSAGE_INFO = Bytes.fromUtf8("WR_Msg_v1");
const MESSAGE_KEY_CONSTANT = Uint8Array.of(0x01);
const CHAIN_KEY_CONSTANT = Uint8Array.of(0x02);
const KEY_LENGTH = 32;
const NONCE_LENGTH = 24;

/** The three key derivations of the Double Ratchet (technical design, section 6). */
export class RatchetKdf {
  /** KDF_RK: mixes a new Diffie-Hellman output into the root key. */
  static rootStep(rootKey: Uint8Array, dhOutput: Uint8Array) {
    const params = { ikm: dhOutput, salt: rootKey, info: ROOT_INFO, length: 2 * KEY_LENGTH };
    const output = Hkdf.derive(params);

    return { rootKey: output.slice(0, KEY_LENGTH), chainKey: output.slice(KEY_LENGTH) };
  }

  /** KDF_CK: moves a chain one step and yields that step's message key. */
  static chainStep(chainKey: Uint8Array) {
    const messageKey = Hmac.sha256(chainKey, MESSAGE_KEY_CONSTANT);
    const nextChainKey = Hmac.sha256(chainKey, CHAIN_KEY_CONSTANT);

    return { messageKey, chainKey: nextChainKey };
  }

  /** Expands a message key into the cipher key and nonce for that one message. */
  static messageSecrets(messageKey: Uint8Array) {
    const salt = new Uint8Array(KEY_LENGTH);
    const params = { ikm: messageKey, salt, info: MESSAGE_INFO, length: KEY_LENGTH + NONCE_LENGTH };
    const output = Hkdf.derive(params);

    return { key: output.slice(0, KEY_LENGTH), nonce: output.slice(KEY_LENGTH) };
  }
}
