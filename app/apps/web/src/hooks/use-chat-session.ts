import { useCallback, useSyncExternalStore } from "react";
import type { ChatSession, ChatSessions } from "@/services/chat/chat-sessions";

/** One chat from the session store; the component redraws whenever that chat changes. */
function useChatSession(
  sessions: Pick<ChatSessions, "get" | "subscribe">,
  chatId: string,
): ChatSession | undefined {
  const subscribe = useCallback(
    (onChange: () => void) => sessions.subscribe(chatId, onChange),
    [sessions, chatId],
  );
  const read = useCallback(() => sessions.get(chatId), [sessions, chatId]);
  return useSyncExternalStore(subscribe, read);
}

export { useChatSession };
