import { Lock } from "lucide-react";
import { IconBadge } from "@/components/elements/icon-badge";
import { Text } from "@/components/elements/text";

/** Who the chat is with; their name arrives in slice 6, so it's "Guest" until then. */
function ChatHeader({ peerName }: { peerName: string }) {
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
    </header>
  );
}

export { ChatHeader };
