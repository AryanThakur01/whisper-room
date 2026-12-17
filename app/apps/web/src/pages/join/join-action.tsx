import { ArrowRight } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";

type JoinActionProps = {
  failed: boolean;
  onJoin: () => void;
};

/** The one thing to do on Join; the name field joins it in slice 6. */
function JoinAction({ failed, onJoin }: JoinActionProps) {
  return (
    <div className="flex w-full flex-col items-center gap-4">
      {failed && (
        <Text role="alert" tone="danger">
          Couldn't reach Whisper Room. Check your connection and try again.
        </Text>
      )}
      <Button size="xl" onClick={onJoin} className="w-full sm:w-auto sm:min-w-72">
        Join chat
        <ArrowRight aria-hidden="true" />
      </Button>
      <Text variant="body-sm" tone="muted">
        Keys are made on this device. Nobody else can read your messages.
      </Text>
    </div>
  );
}

export { JoinAction };
