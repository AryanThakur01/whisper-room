import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
import { LifetimePicker } from "./lifetime-picker";

type StartActionProps = {
  starting: boolean;
  /** What went wrong last time, if anything. */
  error: string | null;
  lifetimeOptionsHours: number[];
  lifetimeHours: number;
  onLifetimeChange: (hours: number) => void;
  onStart: () => void;
  /** The name field, shown first in the same block. */
  children?: ReactNode;
  look?: "card" | "bare";
};

/** Pick how long the chat lasts, then start it. */
function StartAction(props: StartActionProps) {
  const { starting, error, lifetimeOptionsHours, lifetimeHours, onLifetimeChange, onStart } = props;
  return (
    <div
      {...(props.look === "bare" ? {} : { id: "start" })}
      className={
        props.look === "bare"
          ? "flex w-full flex-col gap-3 text-start"
          : "flex w-full max-w-md scroll-mt-24 flex-col gap-3 rounded-card bg-surface p-4 text-start shadow-raised sm:p-5"
      }
    >
      {props.children}
      <LifetimePicker
        optionsHours={lifetimeOptionsHours}
        hours={lifetimeHours}
        onChange={onLifetimeChange}
      />
      {error && (
        <Text role="alert" tone="danger">
          {error}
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
