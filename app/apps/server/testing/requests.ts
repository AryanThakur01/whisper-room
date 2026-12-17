import { Bytes, HostKeys, type CreateRequest } from "@whisper-room/protocol";

const TOKEN_BYTES = 32;

/** Valid request payloads built from real keys. */
export class Requests {
  static create(overrides: Partial<CreateRequest> = {}): CreateRequest {
    const bundle = HostKeys.generate().toBundle().toJSON();
    const token = Bytes.toBase64Url(Bytes.random(TOKEN_BYTES));
    return { lifetimeHours: 24, bundle, token, ...overrides };
  }
}
