import { useEffect } from "react";
import type { ChatSessions } from "@/services/chat/chat-sessions";
import { useCountdown, type Clock } from "./use-countdown";

/** Milliseconds a chat has left by the relay's clock; at zero this tab ends the chat itself. */
function useChatTimeLeft(
  sessions: Pick<ChatSessions, "end">,
  chatId: string,
  expiresAt: number,
  clock: Clock,
): number {
  const remaining = useCountdown(expiresAt, clock);
  const timeIsUp = remaining <= 0;

  // Without waiting up to a minute for the relay's expiry job.
  useEffect(() => {
    if (timeIsUp) sessions.end(chatId, "expired");
  }, [timeIsUp, sessions, chatId]);

  return Math.max(remaining, 0);
}

export { useChatTimeLeft };
