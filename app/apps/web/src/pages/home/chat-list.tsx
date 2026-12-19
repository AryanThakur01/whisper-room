import { Card, CardTitle } from "@/components/elements/card";
import type { Clock } from "@/hooks/use-countdown";
import type { ChatSession, ChatSessions } from "@/services/chat/chat-sessions";
import { ChatRow } from "./chat-row";

type ChatListProps = {
  title: string;
  chats: ChatSession[];
  sessions: Pick<ChatSessions, "end">;
  clock: Clock;
  onOpen: (chatId: string) => void;
};

/** A titled card of chats, soonest to end first; nothing at all when the list is empty. */
function ChatList({ title, chats, sessions, clock, onOpen }: ChatListProps) {
  if (chats.length === 0) return null;
  const headingId = `chat-list-${title.replace(/\W+/g, "-").toLowerCase()}`;
  const soonestFirst = [...chats].sort((a, b) => a.expiresAt - b.expiresAt);
  return (
    <Card asChild className="w-full max-w-md gap-1 p-3 text-start">
      <section aria-labelledby={headingId}>
        <CardTitle id={headingId} className="px-3 pt-2 pb-1">
          {title}
        </CardTitle>
        <ul className="flex flex-col">
          {soonestFirst.map((chat) => (
            <ChatRow
              key={chat.chatId}
              session={chat}
              sessions={sessions}
              clock={clock}
              onOpen={onOpen}
            />
          ))}
        </ul>
      </section>
    </Card>
  );
}

export { ChatList };
