import { ArrowRight } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
import { LifetimePicker } from "./lifetime-picker";

type StartActionProps = {
  starting: boolean;
  failed: boolean;
  lifetimeOptionsHours: number[];
  lifetimeHours: number;
  onLifetimeChange: (hours: number) => void;
  onStart: () => void;
};

/** The one thing to do on Home: pick how long the chat lasts, then start it; names join in slice 6. */
function StartAction(props: StartActionProps) {
  const { starting, failed, lifetimeOptionsHours, lifetimeHours, onLifetimeChange, onStart } =
    props;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <LifetimePicker
        optionsHours={lifetimeOptionsHours}
        hours={lifetimeHours}
        onChange={onLifetimeChange}
      />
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
        Lasts {lifetimeHours} {lifetimeHours === 1 ? "hour" : "hours"} · ends for both of you
      </Text>
    </div>
  );
}

export { StartAction };
