import { ArrowLeft, EllipsisVertical, Link2, LogOut } from "lucide-react";
import { CopyField } from "@/components/blocks/copy-field";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/blocks/menu";
import { QrCode } from "@/components/blocks/qr-code";
import { ShareButton } from "@/components/blocks/share-button";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
import { WaitingDots } from "@/components/elements/waiting-dots";

const WAITING = "Waiting for the other person to join…";

type WaitingRoomProps = {
  link: string;
  title: string;
  timeLeft: string;
  onHome: () => void;
  onEnd: () => void;
};

/** The host's chat until the guest joins: a code to scan and the link to send. */
function WaitingRoom({ link, title, timeLeft, onHome, onEnd }: WaitingRoomProps) {
  return (
    <section
      aria-label="Invite"
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto bg-surface lg:rounded-card lg:shadow-raised"
    >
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
          className="grid size-10 shrink-0 place-items-center rounded-tile bg-tint-lavender text-accent"
        >
          <Link2 className="size-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col ps-1">
          <Text variant="label-lg" as="h1" className="truncate">
            {title}
          </Text>
          <Text variant="label-sm" className="text-warning">
            Waiting for the other person
          </Text>
        </div>
        <Menu>
          <MenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="More options">
              <EllipsisVertical aria-hidden="true" />
            </Button>
          </MenuTrigger>
          <MenuContent>
            <MenuItem tone="danger" onSelect={onEnd}>
              <LogOut aria-hidden="true" />
              End chat…
            </MenuItem>
          </MenuContent>
        </Menu>
      </header>

      <div className="flex flex-1 items-center justify-center p-5 sm:p-8">
        <div className="flex w-full max-w-2xl flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
          <div className="shrink-0 rounded-card bg-surface p-3 shadow-raised">
            <QrCode value={link} label="QR code of the share link" className="size-44 sm:size-48" />
          </div>
          <div className="flex w-full min-w-0 flex-col gap-4 text-center sm:text-start">
            <div className="flex flex-col gap-1.5">
              <Text variant="heading" as="h2">
                Invite one person
              </Text>
              <Text variant="body-sm" tone="muted">
                Send the link, or let them scan the code with their phone camera. The first person
                to open it joins, then the chat locks.
              </Text>
            </div>
            <CopyField label="Share link" value={link} />
            <ShareButton link={link} />
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-start">
              <WaitingDots label={WAITING} />
              <Text variant="body-sm" tone="muted" numeric>
                <span aria-hidden="true">Waiting for them · </span>
                <span>Ends in {timeLeft}</span>
              </Text>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export { WaitingRoom };
