/** Payload of the `resume` event: reclaim a seat after a reload or reconnect (API spec section 4). */
export interface ResumeRequest {
  chatId: string;
  token: string;
}

/** The seat reclaimed; the seat's queued messages are delivered right after. */
export interface ResumeResult {
  role: "host" | "guest";
  expiresAt: number;
  peerJoined: boolean;
  peerOnline: boolean;
}
