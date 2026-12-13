import { Bytes } from "../crypto";
import { MessageHeader, type MessageHeaderJson, type RatchetMessage } from "../ratchet";
import { X3dhHeader, type X3dhHeaderJson } from "../x3dh";

/** One encrypted message as it travels between client and relay (API spec, "Envelope"). */
export interface EnvelopeJson {
  header: MessageHeaderJson;
  ciphertext: string;
  x3dh?: X3dhHeaderJson;
}

/** A ratchet message ready for the wire; the guest's first one also carries the X3DH header. */
export class Envelope {
  constructor(
    readonly message: RatchetMessage,
    readonly x3dh: X3dhHeader | null = null,
  ) {}

  static fromJSON(json: EnvelopeJson): Envelope {
    const header = MessageHeader.fromJSON(json.header);
    const ciphertext = Bytes.fromBase64Url(json.ciphertext);
    const x3dh = json.x3dh ? X3dhHeader.fromJSON(json.x3dh) : null;

    return new Envelope({ header, ciphertext }, x3dh);
  }

  toJSON(): EnvelopeJson {
    const header = this.message.header.toJSON();
    const ciphertext = Bytes.toBase64Url(this.message.ciphertext);
    const json: EnvelopeJson = { header, ciphertext };

    if (this.x3dh) json.x3dh = this.x3dh.toJSON();
    return json;
  }
}
