import { Bytes, HostKeys, type CreateRequest, type EnvelopeJson } from "@whisper-room/protocol";

const TOKEN_BYTES = 32;

/** Valid request payloads built from real keys. */
export class Requests {
  static token(): string {
    return Bytes.toBase64Url(Bytes.random(TOKEN_BYTES));
  }

  static create(overrides: Partial<CreateRequest> = {}): CreateRequest {
    const bundle = HostKeys.generate().toBundle().toJSON();
    return { lifetimeHours: 24, bundle, token: Requests.token(), ...overrides };
  }

  /** An envelope with the right shape; the relay never looks inside, so random keys do. */
  static envelope(): EnvelopeJson {
    const key = () => Bytes.toBase64Url(Bytes.random(32));
    return { header: { dh: key(), pn: 0, n: 0 }, ciphertext: key() };
  }

  /** The guest's first envelope, which also carries the X3DH header. */
  static firstEnvelope(): EnvelopeJson {
    const key = () => Bytes.toBase64Url(Bytes.random(32));
    const x3dh = { identityKey: key(), ephemeralKey: key(), signedPreKeyId: 1, oneTimePreKeyId: 1 };
    return { ...Requests.envelope(), x3dh };
  }
}
