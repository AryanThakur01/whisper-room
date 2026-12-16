/** Error codes the relay answers with (API spec section 6). */
export type ErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "CHAT_NOT_FOUND"
  | "CHAT_FULL"
  | "LIFETIME_NOT_ALLOWED"
  | "QUEUE_FULL"
  | "RATE_LIMITED"
  | "INTERNAL";

export interface WireError {
  code: ErrorCode;
  message: string;
}

/** What the relay passes to a request's acknowledgement callback. */
export type Result<T> = ({ ok: true } & T) | { ok: false; error: WireError };
