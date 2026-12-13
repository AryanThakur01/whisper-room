import { Aead, Bytes } from "../crypto";
import { RatchetKdf } from "./kdf";
import type { MessageHeader } from "./message-header";
import { Padding } from "./padding";

/** Encrypts one padded message under its message key, binding the session AD and the header. */
export class MessageCipher {
  static encrypt(
    messageKey: Uint8Array,
    plaintext: Uint8Array,
    sessionData: Uint8Array,
    header: MessageHeader,
  ): Uint8Array {
    const { key, nonce } = RatchetKdf.messageSecrets(messageKey);
    const associatedData = Bytes.concat(sessionData, header.toBytes());

    return Aead.seal(key, nonce, Padding.pad(plaintext), associatedData);
  }

  static decrypt(
    messageKey: Uint8Array,
    ciphertext: Uint8Array,
    sessionData: Uint8Array,
    header: MessageHeader,
  ): Uint8Array {
    const { key, nonce } = RatchetKdf.messageSecrets(messageKey);
    const associatedData = Bytes.concat(sessionData, header.toBytes());

    const padded = Aead.open(key, nonce, ciphertext, associatedData);
    return Padding.unpad(padded);
  }
}
