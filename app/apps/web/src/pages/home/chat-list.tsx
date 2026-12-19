import { Card } from "@/components/elements/card";
import { Text } from "@/components/elements/text";
import type { Clock } from "@/hooks/use-countdown";
import type { ChatSession, ChatSessions } from "@/services/chat/chat-sessions";
import { ChatRow } from "./chat-row";

type ChatListProps = {
  title: string;
  chats: ChatSession[];
  sessions: Pick<ChatSessions, "end">;
  clock: Clock;
  onOpen: (chatId: string) => void;
  onEnd: (chatId: string) => Promise<void>;
};

/** A titled card of chats, soonest to end first; nothing at all when the list is empty. */
function ChatList({ title, chats, sessions, clock, onOpen, onEnd }: ChatListProps) {
  if (chats.length === 0) return null;
  const headingId = `chat-list-${title.replace(/\W+/g, "-").toLowerCase()}`;
  const soonestFirst = [...chats].sort((a, b) => a.expiresAt - b.expiresAt);
  return (
    <Card asChild className="w-full max-w-md gap-1 p-3 text-start">
      <section aria-labelledby={headingId}>
        <Text id={headingId} as="h2" variant="label" tone="muted" className="px-3 pt-1 pb-1">
          {title}
        </Text>
        <ul className="flex flex-col">
          {soonestFirst.map((chat) => (
            <ChatRow
              key={chat.chatId}
              session={chat}
              sessions={sessions}
              clock={clock}
              onOpen={onOpen}
              onEnd={onEnd}
            />
          ))}
        </ul>
      </section>
    </Card>
  );
}

export { ChatList };
