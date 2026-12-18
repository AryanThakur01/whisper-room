import { Text } from "@/components/elements/text";
import type { ChatMessage } from "@/services/chat/chat-sessions";
import { cn } from "@/utils/cn";

// PRD R10: your own messages show whether they reached the relay.
const STATUS_LABEL: Partial<Record<ChatMessage["status"], string>> = {
  sending: "Sending…",
  sent: "Sent",
  failed: "Not sent",
};

const timeOf = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });

/** One message: yours on the right in the accent colour, theirs on the left. */
function MessageBubble({ message }: { message: ChatMessage }) {
  const mine = message.from === "me";
  const status = mine ? STATUS_LABEL[message.status] : undefined;
  const bubble = cn(
    "max-w-[80%] rounded-bubble px-4 py-2.5 text-start break-words whitespace-pre-wrap",
    mine ? "accent-fill bg-accent text-on-accent shadow-solid" : "bg-surface shadow-raised-sm",
  );

  return (
    <li
      data-from={message.from}
      className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}
    >
      <Text tone="inherit" className={bubble}>
        {message.body}
      </Text>
      <div className="flex gap-2">
        <Text variant="label-sm" tone="muted" numeric>
          {timeOf.format(message.ts)}
        </Text>
        {status && (
          <Text variant="label-sm" tone={message.status === "failed" ? "danger" : "muted"}>
            {status}
          </Text>
        )}
      </div>
    </li>
  );
}

export { MessageBubble };
