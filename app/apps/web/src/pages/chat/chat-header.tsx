import { ArrowLeft, Clock, X } from "lucide-react";
import { EndChatDialog } from "@/components/blocks/end-chat-dialog";
import { Button } from "@/components/elements/button";
import { Chip } from "@/components/elements/chip";
import { IconBadge } from "@/components/elements/icon-badge";
import { StatusDot } from "@/components/elements/status-dot";
import { Text } from "@/components/elements/text";

type ChatHeaderProps = {
  peerName: string;
  peerOnline: boolean;
  timeLeft: string;
  onHome: () => void;
  onEnd: () => Promise<void>;
};

/** Who the chat is with, and how long it has left; names arrive in slice 7 ("Guest" until then). */
function ChatHeader({ peerName, peerOnline, timeLeft, onHome, onEnd }: ChatHeaderProps) {
  return (
    <header className="flex items-center gap-3">
      <Button variant="ghost" size="icon" aria-label="All chats" onClick={onHome}>
        <ArrowLeft aria-hidden="true" />
      </Button>
      <IconBadge tone="accent" size="md" className="shadow-raised-xs">
        <Text variant="title" tone="inherit" as="span">
          {peerName.charAt(0)}
        </Text>
      </IconBadge>
      <div className="flex flex-col">
        <Text variant="title" as="h1">
          {peerName}
        </Text>
        <Text variant="label-sm" tone="muted" className="inline-flex items-center gap-1">
          <StatusDot status={peerOnline ? "online" : "offline"} />
          {peerOnline ? "Online" : "Offline"}
        </Text>
      </div>
      <Chip size="sm" className="ms-auto tabular-nums">
        <Clock aria-hidden="true" />
        Ends in {timeLeft}
      </Chip>
      <EndChatDialog onConfirm={onEnd}>
        <Button variant="ghost" size="icon" aria-label="End chat">
          <X aria-hidden="true" />
        </Button>
      </EndChatDialog>
    </header>
  );
}

export { ChatHeader };
