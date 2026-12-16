import type { ErrorCode } from "@whisper-room/protocol";

/** A refusal the client is told about, with its API spec error code. */
export class RelayError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "RelayError";
  }
}
