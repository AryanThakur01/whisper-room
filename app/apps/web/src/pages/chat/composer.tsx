import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Input } from "@/components/elements/input";
import { Text } from "@/components/elements/text";

// PRD R9: at most 4,000 characters; the counter appears as the limit gets close.
const MAX_LENGTH = 4000;
const COUNTER_FROM = 3500;

/** The message box and send button at the bottom of the chat. */
function Composer({ onSend }: { onSend: (text: string) => void }) {
  const [draft, setDraft] = useState("");
  const text = draft.trim();
  const tooLong = draft.length > MAX_LENGTH;
  const canSend = text.length > 0 && !tooLong;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSend) return;
    onSend(text);
    setDraft("");
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <Input
          aria-label="Message"
          placeholder="Write a message…"
          className="h-11"
          value={draft}
          aria-invalid={tooLong || undefined}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button
          type="submit"
          size="lg"
          aria-label="Send message"
          disabled={!canSend}
          className="px-3 sm:px-5"
        >
          <span className="hidden sm:inline" aria-hidden="true">
            Send
          </span>
          <Send aria-hidden="true" />
        </Button>
      </div>
      {draft.length > COUNTER_FROM && (
        <Text variant="label-sm" tone={tooLong ? "danger" : "muted"} numeric className="self-end">
          {draft.length} / {MAX_LENGTH}
        </Text>
      )}
    </form>
  );
}

export { Composer };
