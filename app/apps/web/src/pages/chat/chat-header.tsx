import { Clock, Lock } from "lucide-react";
import { Chip } from "@/components/elements/chip";
import { IconBadge } from "@/components/elements/icon-badge";
import { Text } from "@/components/elements/text";

/** Who the chat is with, and how long it has left; names arrive in slice 6 ("Guest" until then). */
type ChatHeaderProps = {
  peerName: string;
  timeLeft: string;
};

function ChatHeader({ peerName, timeLeft }: ChatHeaderProps) {
  return (
    <header className="flex items-center gap-3">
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
