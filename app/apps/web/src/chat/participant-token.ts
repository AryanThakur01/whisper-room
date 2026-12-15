import { Bytes } from "@whisper-room/protocol";

const TOKEN_BYTES = 32;

/** The random secret that lets this tab reclaim its seat; the relay only stores its hash. */
class ParticipantToken {
  static generate(): string {
    return Bytes.toBase64Url(Bytes.random(TOKEN_BYTES));
  }
}

export { ParticipantToken };
