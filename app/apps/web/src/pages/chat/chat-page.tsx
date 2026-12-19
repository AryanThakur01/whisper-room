import { DeadEnd } from "@/components/blocks/dead-end";
import { StageLayout } from "@/components/blocks/stage-layout";
import { useChatSession } from "@/hooks/use-chat-session";
import { useChatTimeLeft } from "@/hooks/use-chat-time-left";
import type { Clock } from "@/hooks/use-countdown";
import {
  isWaitingForGuest,
  type ChatSession,
  type ChatSessions,
  type EndReason,
} from "@/services/chat/chat-sessions";
import type { Invite } from "@/services/chat/share-link";
import type { NameMemory } from "@/services/profile/name-memory";
import { timeLeft } from "@/utils/time-left";
import { Conversation } from "./conversation";
import { JoinStep } from "./join-step";
import { WaitingRoom } from "./waiting-room";

// What each way of ending says; every one of them has already wiped the chat.
const ENDED: Record<EndReason, { title: string; description: string }> = {
  expired: {
    title: "This chat has expired",
    description: "Its time ran out, so everything was erased.",
  },
  "peer-left": {
    title: "The other person ended this chat",
    description: "Everything in it was erased.",
  },
  ended: {
    title: "This chat has ended",
    description: "It was ended while you were away, so everything was erased.",
  },
  left: {
    title: "You ended this chat",
    description: "Everything in it was erased for both of you.",
  },
};

const NOT_HERE = {
  title: "This chat isn't on this device",
  description: "Chats are kept only in the browser that started or joined them.",
};

type Sessions = Pick<ChatSessions, "get" | "subscribe" | "end" | "endReason">;

type ChatPageProps = {
  chatId: string;
  invite: Invite | null;
  sessions: Sessions;
  clock: Clock;
  joinChat: { join(invite: Invite, name: string): Promise<unknown> };
  nameMemory: Pick<NameMemory, "load" | "remember" | "forget">;
  endChat: { run(chatId: string): Promise<void> };
  onSend: (text: string) => void;
  onHome: () => void;
};

/** One chat, for host and guest: join it, wait for the guest, or talk. */
function ChatPage({ chatId, invite, sessions, joinChat, nameMemory, ...rest }: ChatPageProps) {
  const session = useChatSession(sessions, chatId);
  if (session) return <OpenChat session={session} sessions={sessions} {...rest} />;
  const endReason = sessions.endReason(chatId);
  if (endReason) return <Ended {...ENDED[endReason]} />;
  if (invite?.chatId === chatId) {
    return <JoinStep invite={invite} joinChat={joinChat} nameMemory={nameMemory} />;
  }
  return <Ended {...NOT_HERE} />;
}

type OpenChatProps = Pick<ChatPageProps, "clock" | "onSend" | "onHome" | "endChat"> & {
  session: ChatSession;
  sessions: Sessions;
};

/** A chat this browser holds: the waiting room until the guest is known, then the conversation. */
function OpenChat({ session, sessions, clock, onSend, onHome, endChat }: OpenChatProps) {
  const remaining = useChatTimeLeft(sessions, session.chatId, session.expiresAt, clock);
  const left = timeLeft(remaining);
  // Back to all chats once the relay has deleted it; a failure keeps the dialog open.
  const onEnd = async () => {
    await endChat.run(session.chatId);
    onHome();
  };
  if (isWaitingForGuest(session) && session.link)
    return <WaitingRoom link={session.link!} timeLeft={left} onHome={onHome} onEnd={onEnd} />;
  const props = { session, remaining, timeLeft: left, onSend, onHome, onEnd };
  return <Conversation {...props} />;
}

function Ended(deadEnd: { title: string; description: string }) {
  return (
    <StageLayout>
      <DeadEnd {...deadEnd} />
    </StageLayout>
  );
}

export { ChatPage };
