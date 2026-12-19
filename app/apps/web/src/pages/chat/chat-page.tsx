import { Plus } from "lucide-react";
import { EndedPanel } from "@/components/blocks/ended-panel";
import { Button } from "@/components/elements/button";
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
import { useEffect, useState } from "react";
import { EndChatDialog } from "@/components/blocks/end-chat-dialog";
import { VerifyDialog } from "@/components/blocks/verify-dialog";
import { DisplayName } from "@/utils/display-name";
import { ChatDetails } from "./chat-details";
import { ChatSummary } from "@/services/chat/chat-summary";
import { endsLabel } from "@/utils/ends-label";
import { WaitingDetails } from "./waiting-details";
import { WaitingRoom } from "./waiting-room";

// What each way of ending says; every one of them has already wiped the chat.
const ENDED: Record<Exclude<EndReason, "left">, { title: string; description: string }> = {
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
  /** Opens the explainer of how chats are protected. */
  onLearn?: () => void;
  /** Opens the New chat dialog. */
  onNewChat?: () => void;
};

/** One chat, for host and guest: join it, wait for the guest, or talk. */
function ChatPage({ chatId, invite, sessions, joinChat, nameMemory, ...rest }: ChatPageProps) {
  const { onHome, onNewChat = () => {} } = rest;
  const session = useChatSession(sessions, chatId);
  if (session) return <OpenChat session={session} sessions={sessions} {...rest} />;
  const endReason = sessions.endReason(chatId);
  // You ended it yourself, from here or from the list: straight back to your chats.
  if (endReason === "left") return <BackToChats onHome={onHome} />;
  if (endReason) return <Ended {...ENDED[endReason]} onHome={onHome} onNewChat={onNewChat} />;
  if (invite?.chatId === chatId) {
    return <JoinStep invite={invite} joinChat={joinChat} nameMemory={nameMemory} />;
  }
  return <Ended {...NOT_HERE} onHome={onHome} onNewChat={onNewChat} />;
}

type OpenChatProps = Pick<ChatPageProps, "clock" | "onSend" | "onHome" | "endChat" | "onLearn"> & {
  session: ChatSession;
  sessions: Sessions;
};

/** A chat this browser holds: the waiting room until the guest is known, then the conversation. */
function OpenChat({
  session,
  sessions,
  clock,
  onSend,
  onHome,
  endChat,
  onLearn = () => {},
}: OpenChatProps) {
  const [verifying, setVerifying] = useState(false);
  const [ending, setEnding] = useState(false);
  const remaining = useChatTimeLeft(sessions, session.chatId, session.expiresAt, clock);
  const left = timeLeft(remaining);
  // Back to all chats once the relay has deleted it; a failure keeps the dialog open.
  const onEnd = async () => {
    await endChat.run(session.chatId);
    onHome();
  };
  const open = { onVerify: () => setVerifying(true), onEnd: () => setEnding(true) };
  const endDialog = <EndChatDialog open={ending} onOpenChange={setEnding} onConfirm={onEnd} />;
  if (isWaitingForGuest(session) && session.link) {
    const { title, shareLeft } = ChatSummary.of(session, clock.now());
    return (
      <div className="flex min-h-0 flex-1 gap-4">
        <WaitingRoom
          link={session.link}
          title={title}
          timeLeft={left}
          onHome={onHome}
          onEnd={open.onEnd}
        />
        <div className="hidden xl:flex">
          <WaitingDetails
            shareLeft={shareLeft}
            timeLeft={left}
            endsText={endsLabel(session.expiresAt, clock.now())}
            onEnd={open.onEnd}
          />
        </div>
        {endDialog}
      </div>
    );
  }
  const peerName = DisplayName.show(session.peer?.name);
  return (
    <div className="flex min-h-0 flex-1 gap-4">
      <Conversation
        session={session}
        remaining={remaining}
        timeLeft={left}
        onSend={onSend}
        onHome={onHome}
        onLearn={onLearn}
        {...open}
      />
      <div className="hidden xl:flex">
        <ChatDetails session={session} remaining={remaining} clock={clock} {...open} />
      </div>
      {/* One of each dialog, opened from the header, the ⋮ menu or the details panel. */}
      <VerifyDialog
        peerName={peerName}
        safetyCode={() => session.channel.safetyCode()}
        open={verifying}
        onOpenChange={setVerifying}
      />
      {endDialog}
    </div>
  );
}

type EndedProps = { title: string; description: string; onHome: () => void; onNewChat: () => void };

function Ended({ title, description, onHome, onNewChat }: EndedProps) {
  return (
    <EndedPanel title={title} description={description}>
      <Button onClick={onNewChat}>
        <Plus aria-hidden="true" />
        New chat
      </Button>
      <Button variant="secondary" onClick={onHome}>
        Back to chats
      </Button>
    </EndedPanel>
  );
}

function BackToChats({ onHome }: { onHome: () => void }) {
  useEffect(() => onHome(), [onHome]);
  return null;
}

export { ChatPage };
