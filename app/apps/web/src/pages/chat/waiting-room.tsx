import { ArrowLeft } from "lucide-react";
import { CopyField } from "@/components/blocks/copy-field";
import { QrCode } from "@/components/blocks/qr-code";
import { ShareButton } from "@/components/blocks/share-button";
import { EndChatDialog } from "@/components/blocks/end-chat-dialog";
import { StageLayout } from "@/components/blocks/stage-layout";
import { Button } from "@/components/elements/button";
import { Card, CardDescription, CardTitle } from "@/components/elements/card";
import { Text } from "@/components/elements/text";
import { WaitingDots } from "@/components/elements/waiting-dots";

const WAITING = "Waiting for the other person to join…";

type WaitingRoomProps = {
  link: string;
  timeLeft: string;
  onHome: () => void;
  onEnd: () => Promise<void>;
};

/** The host's chat page until the guest joins: the link to send and a code to scan. */
function WaitingRoom({ link, timeLeft, onHome, onEnd }: WaitingRoomProps) {
  return (
    <StageLayout>
      <Card className="w-full max-w-md items-center gap-5 p-6 text-center sm:p-7">
        <div className="flex flex-col gap-1">
          <CardTitle>Your chat is ready</CardTitle>
          <CardDescription>
            Send the link or let them scan the code. Only one person can join.
          </CardDescription>
        </div>
        <QrCode value={link} label="QR code of the share link" className="size-48 p-2 sm:size-56" />
        <CopyField label="Share link" value={link} />
        <ShareButton link={link} />
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <WaitingDots label={WAITING} />
          <Text variant="body-sm" tone="muted" aria-hidden="true">
            Waiting for them ·
          </Text>
          <Text variant="body-sm" tone="muted" numeric>
            Ends in {timeLeft}
          </Text>
        </div>
      </Card>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onHome}>
          <ArrowLeft aria-hidden="true" />
          All chats
        </Button>
        <EndChatDialog onConfirm={onEnd}>
          <Button variant="ghost" size="sm" className="text-danger hover:text-danger">
            End chat
          </Button>
        </EndChatDialog>
      </div>
    </StageLayout>
  );
}

export { WaitingRoom };
