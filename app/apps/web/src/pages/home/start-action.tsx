import type { ReactNode } from "react";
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
  /** The name field, shown first in the same block. */
  children?: ReactNode;
};

/** Pick how long the chat lasts, then start it. */
function StartAction(props: StartActionProps) {
  const { starting, failed, lifetimeOptionsHours, lifetimeHours, onLifetimeChange, onStart } =
    props;
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      {props.children}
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
      <Button size="xl" disabled={starting} onClick={onStart} fullWidth className="mt-1">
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
