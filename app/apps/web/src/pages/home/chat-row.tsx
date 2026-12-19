import { ChevronRight } from "lucide-react";
import { IconBadge } from "@/components/elements/icon-badge";
import { StatusDot } from "@/components/elements/status-dot";
import { Text } from "@/components/elements/text";
import { useChatTimeLeft } from "@/hooks/use-chat-time-left";
import type { Clock } from "@/hooks/use-countdown";
import {
  isWaitingForGuest,
  type ChatSession,
  type ChatSessions,
} from "@/services/chat/chat-sessions";
import { timeLeft } from "@/utils/time-left";

// Until names arrive (slice 7), the other person is "Guest".
const UNNAMED = "Guest";

type ChatRowProps = {
  session: ChatSession;
  sessions: Pick<ChatSessions, "end">;
  clock: Clock;
  onOpen: (chatId: string) => void;
};

/** One chat in a list: who it's with, whether they've joined, and the time it has left. */
function ChatRow({ session, sessions, clock, onOpen }: ChatRowProps) {
  const remaining = useChatTimeLeft(sessions, session.chatId, session.expiresAt, clock);
  const joined = !isWaitingForGuest(session);
  const name = joined ? session.peer?.name || UNNAMED : "Waiting for someone to join";
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(session.chatId)}
        className="focus-ring clay-motion flex w-full cursor-pointer items-center gap-3 rounded-tile px-3 py-3 text-start hover:bg-surface-muted"
      >
        <IconBadge tone={joined ? "accent" : "surface"} size="sm">
          <Text variant="label" tone="inherit" as="span">
            {joined ? name.charAt(0) : "?"}
          </Text>
        </IconBadge>
        <span className="flex min-w-0 flex-1 flex-col">
          <Text variant="label-lg" as="span" className="truncate">
            {name}
          </Text>
          <Text
            variant="label-sm"
            tone="muted"
            as="span"
            className="inline-flex items-center gap-1.5"
          >
            <StatusDot status={joined ? "online" : "offline"} />
            {joined ? "Active" : "Waiting"} · ends in {timeLeft(remaining)}
          </Text>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
      </button>
    </li>
  );
}

export { ChatRow };
