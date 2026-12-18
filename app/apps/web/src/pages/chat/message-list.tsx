import { useEffect, useRef } from "react";
import type { ChatMessage } from "@/services/chat/chat-sessions";
import { MessageBubble } from "./message-bubble";

/** The conversation, oldest first; keeps the newest message in view. */
function MessageList({ messages }: { messages: ChatMessage[] }) {
  const end = useRef<HTMLLIElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  return (
    <ol role="log" aria-label="Messages" aria-live="polite" className="flex w-full flex-col gap-3">
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}
      <li ref={end} aria-hidden="true" />
    </ol>
  );
}

export { MessageList };
