import { Bytes, Ed25519, X25519KeyPair } from "../crypto";

/** The X3DH header as it travels in the guest's first envelope. */
export interface X3dhHeaderJson {
  identityKey: string;
  ephemeralKey: string;
  signedPreKeyId: number;
  oneTimePreKeyId?: number;
}

/** The header's decoded fields. */
export interface X3dhHeaderFields {
  identityKey: Uint8Array;
  ephemeralKey: Uint8Array;
  signedPreKeyId: number;
  oneTimePreKeyId: number | null;
}

/** What the guest tells the host so the host can repeat the key agreement. */
export class X3dhHeader {
  readonly identityKey: Uint8Array;
  readonly ephemeralKey: Uint8Array;
  readonly signedPreKeyId: number;
  readonly oneTimePreKeyId: number | null;

  constructor(fields: X3dhHeaderFields) {
    this.identityKey = fields.identityKey;
    this.ephemeralKey = fields.ephemeralKey;
    this.signedPreKeyId = fields.signedPreKeyId;
    this.oneTimePreKeyId = fields.oneTimePreKeyId;
  }

  static fromJSON(json: X3dhHeaderJson): X3dhHeader {
    const decodeKey = Bytes.fromBase64UrlOfLength;
    const identityKey = decodeKey(json.identityKey, Ed25519.PUBLIC_KEY_LENGTH, "identityKey");
    const ephemeralKey = decodeKey(json.ephemeralKey, X25519KeyPair.KEY_LENGTH, "ephemeralKey");
    const signedPreKeyId = json.signedPreKeyId;
    const oneTimePreKeyId = json.oneTimePreKeyId ?? null;

    return new X3dhHeader({ identityKey, ephemeralKey, signedPreKeyId, oneTimePreKeyId });
  }

  toJSON(): X3dhHeaderJson {
    const json: X3dhHeaderJson = {
      identityKey: Bytes.toBase64Url(this.identityKey),
      ephemeralKey: Bytes.toBase64Url(this.ephemeralKey),
      signedPreKeyId: this.signedPreKeyId,
    };

    if (this.oneTimePreKeyId !== null) json.oneTimePreKeyId = this.oneTimePreKeyId;
    return json;
  }
}
