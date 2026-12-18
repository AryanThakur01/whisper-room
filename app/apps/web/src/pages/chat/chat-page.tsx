import { useEffect } from "react";
import { Clock, Lock } from "lucide-react";
import { DeadEnd } from "@/components/blocks/dead-end";
import { PageBackdrop } from "@/components/blocks/page-backdrop";
import { StageLayout } from "@/components/blocks/stage-layout";
import { Chip } from "@/components/elements/chip";
import { useChatSession } from "@/hooks/use-chat-session";
import { useCountdown, type Clock as ServerTime } from "@/hooks/use-countdown";
import type { ChatSessions } from "@/services/chat/chat-sessions";
import { timeLeft } from "@/utils/time-left";
import { ChatHeader } from "./chat-header";
import { Composer } from "./composer";
import { MessageList } from "./message-list";

// Until names arrive (slice 6), the other person is "Guest".
const UNNAMED = "Guest";

// PRD R34: a notice in the chat's last five minutes.
const WARNING_MS = 5 * 60 * 1000;

const EXPIRED = {
  title: "This chat has expired",
  description: "Its time ran out, so everything was erased.",
};

const NOT_OPEN = {
  title: "This chat isn't open here",
  description:
    "Chats live only in the tab that opened them, so a refresh or a new tab can't reopen one.",
};

type ChatPageProps = {
  chatId: string;
  sessions: Pick<ChatSessions, "get" | "subscribe" | "end" | "endReason">;
  clock: ServerTime;
  onSend: (text: string) => void;
};

/** Chat: the conversation between the two people, end to end encrypted. */
function ChatPage({ chatId, sessions, clock, onSend }: ChatPageProps) {
  const session = useChatSession(sessions, chatId);
  const remaining = useCountdown(session?.expiresAt ?? 0, clock);
  const timeIsUp = !!session && remaining <= 0;

  // At zero the tab ends the chat itself, without waiting up to a minute for the relay's job.
  useEffect(() => {
    if (timeIsUp) sessions.end(chatId, "expired");
  }, [timeIsUp, sessions, chatId]);

  if (!session || timeIsUp) {
    const expired = timeIsUp || sessions.endReason(chatId) === "expired";
    return (
      <StageLayout>
        <DeadEnd {...(expired ? EXPIRED : NOT_OPEN)} />
      </StageLayout>
    );
  }

  return (
    <div className="mx-auto flex h-svh w-full max-w-2xl flex-col gap-4 px-4 py-4">
      <PageBackdrop />
      <ChatHeader peerName={session.peer?.name ?? UNNAMED} timeLeft={timeLeft(remaining)} />
      <main className="flex flex-1 flex-col items-center gap-4 overflow-y-auto py-2">
        <Chip tone="mint" size="sm" className="h-auto whitespace-normal py-1.5 text-center">
          <Lock aria-hidden="true" />
          Chat secured. Only the two of you can read these.
        </Chip>
        {remaining <= WARNING_MS && (
          <Chip tone="peach" size="sm" className="h-auto whitespace-normal py-1.5 text-center">
            <Clock aria-hidden="true" />
            This chat ends in 5 minutes. Messages will disappear.
          </Chip>
        )}
        <MessageList messages={session.messages} />
      </main>
      <Composer onSend={onSend} />
    </div>
  );
}

export { ChatPage };
