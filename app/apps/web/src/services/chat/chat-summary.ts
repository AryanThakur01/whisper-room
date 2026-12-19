import { DisplayName } from "@/utils/display-name";
import { startedLabel } from "@/utils/started-label";
import { isWaitingForGuest, type ChatSession } from "./chat-sessions";

// The last hour is when the time-left bar turns amber.
const ENDING_SOON_MS = 60 * 60 * 1000;

/** What a chat list row shows, worked out from the session alone. */
interface ChatSummaryFields {
  title: string;
  preview: string;
  waiting: boolean;
  /** 0 to 1: how much of the chat's whole lifetime is still left. */
  shareLeft: number;
  endingSoon: boolean;
}

class ChatSummary {
  static of(session: ChatSession, now: number): ChatSummaryFields {
    const waiting = isWaitingForGuest(session);
    const left = Math.max(0, session.expiresAt - now);
    const lifetime = session.startedAt === undefined ? 0 : session.expiresAt - session.startedAt;
    return {
      title: waiting ? startedLabel(session.startedAt, now) : DisplayName.show(session.peer?.name),
      preview: waiting ? "Waiting for someone to open the link" : ChatSummary.preview(session),
      waiting,
      // Chats saved before start times were kept have no lifetime to compare with.
      shareLeft: lifetime > 0 ? Math.min(1, left / lifetime) : 1,
      endingSoon: left < ENDING_SOON_MS,
    };
  }

  /** The last real message, yours marked "You:"; the app's own notices don't count. */
  private static preview({ messages }: ChatSession): string {
    const last = messages.findLast((message) => message.from !== "system");
    if (!last) return "No messages yet";
    return last.from === "me" ? `You: ${last.body}` : last.body;
  }
}

export { ChatSummary, type ChatSummaryFields };
