import { useId, type ReactElement } from "react";
import { Slot } from "@radix-ui/react-slot";
import { Text } from "@/components/elements/text";
import { cn } from "@/utils/cn";

type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactElement;
};

/** Label, control and one line of help; wires ids and aria so the control is announced fully. */
function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div data-slot="field" className={cn("flex flex-col gap-2", className)}>
      <Text asChild variant="label">
        <label id={labelId} htmlFor={id}>
          {label}
        </label>
      </Text>
      <Slot
        id={id}
        aria-labelledby={labelId}
        aria-describedby={message ? messageId : undefined}
        aria-invalid={error ? true : undefined}
      >
        {children}
      </Slot>
      {message && (
        <Text id={messageId} variant="body-sm" tone={error ? "danger" : "muted"} wrap="pretty">
          {message}
        </Text>
      )}
    </div>
  );
}

export { Field };
