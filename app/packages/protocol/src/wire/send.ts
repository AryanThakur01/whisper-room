import type { EnvelopeJson } from "../envelope";

/** Payload of the `send` event: one encrypted message for the other person (API spec section 4). */
export interface SendRequest {
  chatId: string;
  envelope: EnvelopeJson;
}

/** The queued message's id; the sender's message status becomes "sent". */
export interface SendResult {
  msgId: number;
}
