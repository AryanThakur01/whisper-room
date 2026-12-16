import type { ErrorCode, WireError } from "@whisper-room/protocol";

/** The relay refused a request; `code` says why (API spec section 6). */
class RelayRequestError extends Error {
  readonly code: ErrorCode;

  constructor(error: WireError) {
    super(error.message);
    this.name = "RelayRequestError";
    this.code = error.code;
  }
}

export { RelayRequestError };
