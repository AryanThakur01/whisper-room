import { ArrowRight } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";

type StartActionProps = {
  starting: boolean;
  failed: boolean;
  onStart: () => void;
};

/** The one thing to do on Home; the name field and lifetime picker join it in later slices. */
function StartAction({ starting, failed, onStart }: StartActionProps) {
  return (
    <div className="flex w-full flex-col items-center gap-4">
      {failed && (
        <Text role="alert" tone="danger">
          Couldn't start a chat. Check your connection and try again.
        </Text>
      )}
      <Button
        size="xl"
        disabled={starting}
        onClick={onStart}
        className="w-full sm:w-auto sm:min-w-72"
      >
        Start a chat
        <ArrowRight aria-hidden="true" />
      </Button>
      <Text variant="body-sm" tone="muted">
        Lasts 24 hours · ends for both of you
      </Text>
    </div>
  );
}

export { StartAction };
