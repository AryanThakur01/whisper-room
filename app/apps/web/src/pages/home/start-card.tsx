import { Lock } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/elements/card";
import { IconBadge } from "@/components/elements/icon-badge";
import { Text } from "@/components/elements/text";

type StartCardProps = {
  starting: boolean;
  failed: boolean;
  onStart: () => void;
};

/** The "New Whisper Room" card; the name field and lifetime picker join it in later slices. */
function StartCard({ starting, failed, onStart }: StartCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>New Whisper Room</CardTitle>
        <IconBadge tone="accent" size="md">
          <Lock />
        </IconBadge>
      </CardHeader>
      <CardDescription>
        The chat lasts 24 hours and ends for both of you when time runs out.
      </CardDescription>
      {failed && (
        <Text role="alert" tone="danger">
          Couldn't start a chat. Check your connection and try again.
        </Text>
      )}
      <Button size="lg" fullWidth disabled={starting} onClick={onStart}>
        Start a chat
      </Button>
    </Card>
  );
}

export { StartCard };
