import { useCallback, useSyncExternalStore } from "react";
import type { ChatSession, ChatSessions } from "@/services/chat/chat-sessions";

/** Every chat in the store; the component redraws when any chat starts, changes or ends. */
function useChatList(sessions: Pick<ChatSessions, "all" | "subscribeAll">): ChatSession[] {
  const subscribe = useCallback(
    (onChange: () => void) => sessions.subscribeAll(onChange),
    [sessions],
  );
  const read = useCallback(() => sessions.all(), [sessions]);
  return useSyncExternalStore(subscribe, read);
}

export { useChatList };
