import { ArrowLeft, Clock, EllipsisVertical, LogOut, ShieldCheck } from "lucide-react";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/blocks/menu";
import { Button } from "@/components/elements/button";
import { StatusDot } from "@/components/elements/status-dot";
import { Text } from "@/components/elements/text";

type ChatHeaderProps = {
  peerName: string;
  peerOnline: boolean;
  timeLeft: string;
  onHome: () => void;
  onVerify: () => void;
  onEnd: () => void;
  onLearn: () => void;
};

/** Who the chat is with, presence and time left; Verify, and ⋮ for the rest. */
function ChatHeader({
  peerName,
  peerOnline,
  timeLeft,
  onHome,
  onVerify,
  onEnd,
  onLearn,
}: ChatHeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b border-line ps-2 pe-2 sm:ps-4 sm:pe-3">
      <Button
        variant="ghost"
        size="icon"
        aria-label="All chats"
        onClick={onHome}
        className="lg:hidden"
      >
        <ArrowLeft aria-hidden="true" />
      </Button>
      <span
        aria-hidden="true"
        className="accent-fill grid size-10 shrink-0 place-items-center rounded-tile bg-accent text-label text-on-accent"
      >
        {peerName.charAt(0).toUpperCase()}
      </span>
      <div className="flex min-w-0 flex-1 flex-col ps-1">
        <Text variant="label-lg" as="h1" className="truncate">
          {peerName}
        </Text>
        <Text
          variant="label-sm"
          tone="muted"
          numeric
          className="flex items-center gap-1.5 truncate"
        >
          <StatusDot status={peerOnline ? "online" : "offline"} className="size-2" />
          <span>{peerOnline ? "Online" : "Offline"}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex min-w-0 items-center gap-1">
            <Clock aria-hidden="true" className="size-3 shrink-0" />
            <span className="truncate">
              {timeLeft}
              <span className="sr-only"> left</span>
            </span>
          </span>
        </Text>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={onVerify}
        aria-label="Verify"
        className="px-2.5 sm:px-3"
      >
        <ShieldCheck aria-hidden="true" />
        <span className="hidden sm:inline" aria-hidden="true">
          Verify
        </span>
      </Button>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="More options">
            <EllipsisVertical aria-hidden="true" />
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={onVerify}>
            <ShieldCheck aria-hidden="true" />
            Verify safety code
          </MenuItem>
          <MenuItem onSelect={onLearn}>
            <ShieldCheck aria-hidden="true" />
            How this chat is protected
          </MenuItem>
          <MenuSeparator />
          <MenuItem tone="danger" onSelect={onEnd}>
            <LogOut aria-hidden="true" />
            End chat…
          </MenuItem>
        </MenuContent>
      </Menu>
    </header>
  );
}

export { ChatHeader };
