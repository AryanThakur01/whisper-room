import type { EnvelopeJson } from "../envelope";

/** Payload of the `join` event: the guest's seat token and first envelope, X3DH header included. */
export interface JoinRequest {
  chatId: string;
  token: string;
  envelope: EnvelopeJson;
}

/** What the relay answers `join` with when the guest holds the seat. */
export interface JoinResult {
  expiresAt: number;
  peerOnline: boolean;
}
