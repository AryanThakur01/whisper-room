import { Clock, Lock } from "lucide-react";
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
  onVerify: () => void;
  onEnd: () => void;
  onLearn: () => void;
};

/** The conversation between the two people, end to end encrypted. */
function Conversation({ session, remaining, timeLeft, onSend, ...actions }: ConversationProps) {
  return (
    <section
      aria-label="Conversation"
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface lg:rounded-card lg:shadow-raised"
    >
      <ChatHeader
        peerName={DisplayName.show(session.peer?.name)}
        peerOnline={session.peerOnline ?? false}
        timeLeft={timeLeft}
        {...actions}
      />
      <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto px-3 py-4 sm:px-6">
        <Chip
          tone="mint"
          size="sm"
          className="h-auto whitespace-normal py-1.5 text-center text-success"
        >
          <Lock aria-hidden="true" />
          Chat secured. Only the two of you can read these.
        </Chip>
        {remaining <= WARNING_MS && (
          <Chip
            tone="peach"
            size="sm"
            className="h-auto whitespace-normal py-1.5 text-center text-warning"
          >
            <Clock aria-hidden="true" />
            This chat ends in 5 minutes. Messages will disappear.
          </Chip>
        )}
        <MessageList messages={session.messages} />
      </div>
      <div className="border-t border-line p-3 sm:px-4">
        <Composer onSend={onSend} />
      </div>
    </section>
  );
}

export { Conversation };
