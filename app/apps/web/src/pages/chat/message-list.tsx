import { useEffect, useRef } from "react";
import type { ChatMessage } from "@/services/chat/chat-sessions";
import { TriangleAlert } from "lucide-react";
import { Chip } from "@/components/elements/chip";
import { MessageBubble } from "./message-bubble";

/** The conversation, oldest first; keeps the newest message in view. */
function MessageList({ messages }: { messages: ChatMessage[] }) {
  const end = useRef<HTMLLIElement>(null);

  useEffect(() => {
    // Glides to the newest message, unless the system asks for less motion.
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    end.current?.scrollIntoView?.({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [messages.length]);

  return (
    <ol role="log" aria-label="Messages" aria-live="polite" className="flex w-full flex-col gap-3">
      {messages.map((message) =>
        message.from === "system" ? (
          <li key={message.id} role="note" className="self-center">
            <Chip tone="peach" size="sm" className="h-auto whitespace-normal py-1.5 text-center">
              <TriangleAlert aria-hidden="true" />
              {message.body}
            </Chip>
          </li>
        ) : (
          <MessageBubble key={message.id} message={message} />
        ),
      )}
      <li ref={end} aria-hidden="true" />
    </ol>
  );
}

export { MessageList };
