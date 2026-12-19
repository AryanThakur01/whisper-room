/** Payload of the `leave` event: End chat, by a seat's token (API spec section 4). */
export interface LeaveRequest {
  chatId: string;
  token: string;
}

/** The chat is deleted for both people; also answered when it was already gone. */
export type LeaveResult = Record<string, never>;
