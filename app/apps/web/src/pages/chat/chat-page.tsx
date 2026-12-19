import { DeadEnd } from "@/components/blocks/dead-end";
import { StageLayout } from "@/components/blocks/stage-layout";
import { useChatSession } from "@/hooks/use-chat-session";
import { useChatTimeLeft } from "@/hooks/use-chat-time-left";
import type { Clock } from "@/hooks/use-countdown";
import {
  isWaitingForGuest,
  type ChatSession,
  type ChatSessions,
} from "@/services/chat/chat-sessions";
import type { Invite } from "@/services/chat/share-link";
import { timeLeft } from "@/utils/time-left";
import { Conversation } from "./conversation";
import { JoinStep } from "./join-step";
import { WaitingRoom } from "./waiting-room";

const EXPIRED = {
  title: "This chat has expired",
  description: "Its time ran out, so everything was erased.",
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
  joinChat: { join(invite: Invite): Promise<unknown> };
  onSend: (text: string) => void;
  onHome: () => void;
};

/** One chat, for host and guest: join it, wait for the guest, or talk. */
function ChatPage({ chatId, invite, sessions, joinChat, ...rest }: ChatPageProps) {
  const session = useChatSession(sessions, chatId);
  if (session) return <OpenChat session={session} sessions={sessions} {...rest} />;
  if (sessions.endReason(chatId) === "expired") return <Ended {...EXPIRED} />;
  if (invite?.chatId === chatId) return <JoinStep invite={invite} joinChat={joinChat} />;
  return <Ended {...NOT_HERE} />;
}

type OpenChatProps = Pick<ChatPageProps, "clock" | "onSend" | "onHome"> & {
  session: ChatSession;
  sessions: Sessions;
};

/** A chat this browser holds: the waiting room until the guest is known, then the conversation. */
function OpenChat({ session, sessions, clock, onSend, onHome }: OpenChatProps) {
  const remaining = useChatTimeLeft(sessions, session.chatId, session.expiresAt, clock);
  const left = timeLeft(remaining);
  if (isWaitingForGuest(session) && session.link)
    return <WaitingRoom link={session.link!} timeLeft={left} onHome={onHome} />;
  const props = { session, remaining, timeLeft: left, onSend, onHome };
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
