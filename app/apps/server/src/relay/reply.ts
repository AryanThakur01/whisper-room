import type { Result } from "@whisper-room/protocol";
import { RelayError } from "./relay-error";

const INTERNAL_MESSAGE = "Something went wrong on the server";

/** Builds what a request's callback receives. */
export class Reply {
  static ok<T extends object>(value: T): Result<T> {
    return { ok: true, ...value };
  }

  /** Known refusals keep their code; anything else is logged and hidden as INTERNAL. */
  static failure(error: unknown): Result<never> {
    if (error instanceof RelayError) {
      return { ok: false, error: { code: error.code, message: error.message } };
    }
    console.error("Request failed:", error instanceof Error ? error.message : error);
    return { ok: false, error: { code: "INTERNAL", message: INTERNAL_MESSAGE } };
  }
}
