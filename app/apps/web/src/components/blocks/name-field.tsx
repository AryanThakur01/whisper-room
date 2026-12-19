import { useId } from "react";
import { Input } from "@/components/elements/input";
import { Text } from "@/components/elements/text";

// PRD R38; the input stops at 64 code units, and DisplayName.clean counts 32 visible characters.
const MAX_LENGTH = 64;

type NameFieldProps = {
  name: string;
  remember: boolean;
  onNameChange: (name: string) => void;
  onRememberChange: (remember: boolean) => void;
};

/** Your name for this chat, sent only inside it, and the choice to keep it on this device. */
function NameField({ name, remember, onNameChange, onRememberChange }: NameFieldProps) {
  const rememberId = useId();
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <Input
        aria-label="Your name"
        value={name}
        maxLength={MAX_LENGTH}
        autoComplete="nickname"
        placeholder="Your name (optional)"
        onChange={(event) => onNameChange(event.target.value)}
        className="text-center"
      />
      <Text asChild variant="label-sm" tone="muted">
        <label htmlFor={rememberId} className="inline-flex cursor-pointer items-center gap-2">
          <input
            id={rememberId}
            type="checkbox"
            checked={remember}
            onChange={(event) => onRememberChange(event.target.checked)}
            className="focus-ring size-3.5 cursor-pointer accent-(--color-accent)"
          />
          Remember my name
        </label>
      </Text>
    </div>
  );
}

export { NameField };
