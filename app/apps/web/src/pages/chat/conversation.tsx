import { Clock, Lock } from "lucide-react";
import { PageBackdrop } from "@/components/blocks/page-backdrop";
import { Chip } from "@/components/elements/chip";
import type { ChatSession } from "@/services/chat/chat-sessions";
import { DisplayName } from "@/utils/display-name";
import { ChatHeader } from "./chat-header";
import { Composer } from "./composer";
import { MessageList } from "./message-list";

// PRD R34: a notice in the chat's last five minutes.
const WARNING_MS = 5 * 60 * 1000;

type ConversationProps = {
  session: ChatSession;
  remaining: number;
  timeLeft: string;
  onSend: (text: string) => void;
  onHome: () => void;
  onEnd: () => Promise<void>;
};

/** The conversation between the two people, end to end encrypted. */
function Conversation({ session, remaining, timeLeft, onSend, onHome, onEnd }: ConversationProps) {
  return (
    <div className="mx-auto flex h-svh w-full max-w-2xl flex-col gap-4 px-4 py-4">
      <PageBackdrop />
      <ChatHeader
        peerName={DisplayName.show(session.peer?.name)}
        peerOnline={session.peerOnline ?? false}
        timeLeft={timeLeft}
        onHome={onHome}
        onEnd={onEnd}
        safetyCode={() => session.channel.safetyCode()}
      />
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

export { Conversation };
