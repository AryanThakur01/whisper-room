import { Aead, Bytes } from "../crypto";
import { RatchetKdf } from "./kdf";
import type { MessageHeader } from "./message-header";

/** Encrypts one message under its message key, binding the session AD and the header. */
export class MessageCipher {
  static encrypt(
    messageKey: Uint8Array,
    plaintext: Uint8Array,
    sessionData: Uint8Array,
    header: MessageHeader,
  ): Uint8Array {
    const { key, nonce } = RatchetKdf.messageSecrets(messageKey);
    const associatedData = Bytes.concat(sessionData, header.toBytes());

    return Aead.seal(key, nonce, plaintext, associatedData);
  }

  static decrypt(
    messageKey: Uint8Array,
    ciphertext: Uint8Array,
    sessionData: Uint8Array,
    header: MessageHeader,
  ): Uint8Array {
    const { key, nonce } = RatchetKdf.messageSecrets(messageKey);
    const associatedData = Bytes.concat(sessionData, header.toBytes());

    return Aead.open(key, nonce, ciphertext, associatedData);
  }
}
