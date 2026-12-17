import { PartyPopper } from "lucide-react";
import { CopyField } from "@/components/blocks/copy-field";
import { Card, CardDescription, CardTitle } from "@/components/elements/card";
import { IconBadge } from "@/components/elements/icon-badge";
import { Text } from "@/components/elements/text";
import { WaitingDots } from "@/components/elements/waiting-dots";

const WAITING = "Waiting for the other person to join…";

/** Shown once the chat exists: the link to send and a waiting state. */
function ShareTicket({ link }: { link: string }) {
  return (
    <Card className="w-full max-w-md items-center gap-5 p-6 text-center sm:p-7">
      <IconBadge tone="accent" className="accent-fill shadow-solid">
        <PartyPopper />
      </IconBadge>
      <div className="flex flex-col gap-1">
        <CardTitle>Your chat is ready</CardTitle>
        <CardDescription>
          Send this link to one person. The chat locks once they join.
        </CardDescription>
      </div>
      <CopyField label="Share link" value={link} />
      <div className="flex items-center gap-3">
        <WaitingDots label={WAITING} />
        <Text variant="body-sm" tone="muted" aria-hidden="true">
          {WAITING}
        </Text>
      </div>
    </Card>
  );
}

export { ShareTicket };
