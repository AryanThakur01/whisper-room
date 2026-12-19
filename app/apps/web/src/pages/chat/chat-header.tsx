import { ArrowLeft, Clock, Lock } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Chip } from "@/components/elements/chip";
import { IconBadge } from "@/components/elements/icon-badge";
import { Text } from "@/components/elements/text";

type ChatHeaderProps = {
  peerName: string;
  timeLeft: string;
  onHome: () => void;
};

/** Who the chat is with, and how long it has left; names arrive in slice 7 ("Guest" until then). */
function ChatHeader({ peerName, timeLeft, onHome }: ChatHeaderProps) {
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
          <Lock aria-hidden="true" className="size-3" />
          End to end encrypted
        </Text>
      </div>
      <Chip size="sm" className="ms-auto tabular-nums">
        <Clock aria-hidden="true" />
        Ends in {timeLeft}
      </Chip>
    </header>
  );
}

export { ChatHeader };
