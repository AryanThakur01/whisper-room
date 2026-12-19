import { ArrowLeft, Clock, X } from "lucide-react";
import { EndChatDialog } from "@/components/blocks/end-chat-dialog";
import { VerifyDialog } from "@/components/blocks/verify-dialog";
import { Button } from "@/components/elements/button";
import { IconBadge } from "@/components/elements/icon-badge";
import { StatusDot } from "@/components/elements/status-dot";
import { Text } from "@/components/elements/text";

type ChatHeaderProps = {
  peerName: string;
  peerOnline: boolean;
  timeLeft: string;
  onHome: () => void;
  onEnd: () => Promise<void>;
  safetyCode: () => readonly string[] | null;
};

/** Who the chat is with, whether they are online, and how long the chat has left. */
function ChatHeader(props: ChatHeaderProps) {
  const { peerName, peerOnline, timeLeft, onHome, onEnd, safetyCode } = props;
  return (
    <header className="flex min-w-0 items-center gap-2 sm:gap-3">
      <Button variant="ghost" size="icon" aria-label="All chats" onClick={onHome}>
        <ArrowLeft aria-hidden="true" />
      </Button>
      <IconBadge tone="accent" size="md" className="size-10 shrink-0 shadow-raised-xs sm:size-12">
        <Text variant="title" tone="inherit" as="span">
          {peerName.charAt(0)}
        </Text>
      </IconBadge>
      {/* Name and status shrink first, so the actions always stay on screen. */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Text variant="title" as="h1" className="truncate">
          {peerName}
        </Text>
        <Text variant="label-sm" tone="muted" numeric className="flex items-center gap-1 truncate">
          <StatusDot status={peerOnline ? "online" : "offline"} />
          <span>{peerOnline ? "Online" : "Offline"}</span>
          <span aria-hidden="true">·</span>
          {/* A clock instead of the word "left" keeps it short on phones; readers still hear it. */}
          <span className="inline-flex min-w-0 items-center gap-1">
            <Clock aria-hidden="true" className="size-3 shrink-0" />
            <span className="truncate">
              {timeLeft}
              <span className="sr-only"> left</span>
            </span>
          </span>
        </Text>
      </div>
      <VerifyDialog peerName={peerName} safetyCode={safetyCode} />
      <EndChatDialog onConfirm={onEnd}>
        <Button variant="ghost" size="icon" aria-label="End chat">
          <X aria-hidden="true" />
        </Button>
      </EndChatDialog>
    </header>
  );
}

export { ChatHeader };
