import type { EnvelopeJson } from "../envelope";

/** Pushed to the host when the guest takes the seat. */
export interface PeerJoined {
  chatId: string;
}

/** One queued message for this person; they confirm through the callback once handled. */
export interface Delivery {
  chatId: string;
  msgId: number;
  envelope: EnvelopeJson;
}

/** Pushed when the other person's connection opens or closes (API spec section 5). */
export interface Presence {
  chatId: string;
  peer: "online" | "offline";
}

/** Pushed to the other person when someone ends the chat; it is already deleted. */
export interface PeerLeft {
  chatId: string;
}

/** Pushed to everyone in a chat when its time runs out; the chat is already deleted. */
export interface ChatExpired {
  chatId: string;
}
