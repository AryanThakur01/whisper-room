import { Lock } from "lucide-react";
import { DeadEnd } from "@/components/blocks/dead-end";
import { PageBackdrop } from "@/components/blocks/page-backdrop";
import { StageLayout } from "@/components/blocks/stage-layout";
import { Chip } from "@/components/elements/chip";
import { useChatSession } from "@/hooks/use-chat-session";
import type { ChatSessions } from "@/services/chat/chat-sessions";
import { ChatHeader } from "./chat-header";
import { Composer } from "./composer";
import { MessageList } from "./message-list";

// Until names arrive (slice 6), the other person is "Guest".
const UNNAMED = "Guest";

const NOT_OPEN = {
  title: "This chat isn't open here",
  description:
    "Chats live only in the tab that opened them, so a refresh or a new tab can't reopen one.",
};

type ChatPageProps = {
  chatId: string;
  sessions: Pick<ChatSessions, "get" | "subscribe">;
  onSend: (text: string) => void;
};

/** Chat: the conversation between the two people, end to end encrypted. */
function ChatPage({ chatId, sessions, onSend }: ChatPageProps) {
  const session = useChatSession(sessions, chatId);

  if (!session) {
    return (
      <StageLayout>
        <DeadEnd {...NOT_OPEN} />
      </StageLayout>
    );
  }

  return (
    <div className="mx-auto flex h-svh w-full max-w-2xl flex-col gap-4 px-4 py-4">
      <PageBackdrop />
      <ChatHeader peerName={session.peer?.name ?? UNNAMED} />
      <main className="flex flex-1 flex-col items-center gap-4 overflow-y-auto py-2">
        <Chip tone="mint" size="sm" className="h-auto whitespace-normal py-1.5 text-center">
          <Lock aria-hidden="true" />
          Chat secured. Only the two of you can read these.
        </Chip>
        <MessageList messages={session.messages} />
      </main>
      <Composer onSend={onSend} />
    </div>
  );
}

export { ChatPage };
