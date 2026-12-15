import { Field } from "@/components/blocks/field";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/elements/card";
import { Input } from "@/components/elements/input";
import { Text } from "@/components/elements/text";
import { WaitingDots } from "@/components/elements/waiting-dots";

const WAITING = "Waiting for the other person to join…";

/** Shown once the chat exists: the link to send and a waiting state. */
function ShareCard({ link }: { link: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your chat is ready</CardTitle>
      </CardHeader>
      <CardDescription>
        Send this link to one person. The chat locks once they join.
      </CardDescription>
      <Field label="Share link">
        <Input
          readOnly
          value={link}
          className="font-mono text-code-sm"
          onFocus={(e) => e.target.select()}
        />
      </Field>
      <div className="flex items-center gap-3">
        <WaitingDots label={WAITING} />
        <Text tone="muted" aria-hidden="true">
          {WAITING}
        </Text>
      </div>
    </Card>
  );
}

export { ShareCard };
