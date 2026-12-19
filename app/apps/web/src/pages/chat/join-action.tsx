import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";

type JoinActionProps = {
  /** What went wrong last time, if anything. */
  error: string | null;
  onJoin: () => void;
  /** The name field, shown first in the same block. */
  children?: ReactNode;
};

/** The Join button, with a notice when the relay could not be reached. */
function JoinAction({ error, onJoin, children }: JoinActionProps) {
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      {children}
      {error && (
        <Text role="alert" tone="danger">
          {error}
        </Text>
      )}
      <Button size="xl" onClick={onJoin} fullWidth className="mt-1">
        Join chat
        <ArrowRight aria-hidden="true" />
      </Button>
      <Text variant="body-sm" tone="muted">
        Keys are made on this device, so only you two can read it.
      </Text>
    </div>
  );
}

export { JoinAction };
