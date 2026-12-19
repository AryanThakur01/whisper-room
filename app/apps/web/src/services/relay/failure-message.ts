import { RelayRequestError } from "./relay-request-error";

type Attempt = "start" | "join" | "end";

// Only when nothing better is known: the request never got a clear answer.
const NO_ANSWER: Record<Attempt, string> = {
  start: "Couldn't start a chat. Check your connection and try again.",
  join: "Couldn't reach Whisper Room. Check your connection and try again.",
  end: "Couldn't end the chat. Check your connection and try again.",
};

// What to tell the person for each refusal the relay explains (API spec section 6).
const BY_CODE: Partial<Record<string, string>> = {
  RATE_LIMITED: "Too many tries in a short time. Wait a minute, then try again.",
  LIFETIME_NOT_ALLOWED: "That length isn't offered any more. Pick another and try again.",
};

/** The one sentence to show when starting, joining or ending a chat fails. */
class FailureMessage {
  static of(error: unknown, attempt: Attempt): string {
    const known = error instanceof RelayRequestError ? BY_CODE[error.code] : undefined;
    return known ?? NO_ANSWER[attempt];
  }
}

export { FailureMessage };
