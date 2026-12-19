import { ChevronRight, Link } from "lucide-react";
import { Chip } from "@/components/elements/chip";
import { IconBadge } from "@/components/elements/icon-badge";
import { Text } from "@/components/elements/text";
import { useChatTimeLeft } from "@/hooks/use-chat-time-left";
import type { Clock } from "@/hooks/use-countdown";
import {
  isWaitingForGuest,
  type ChatSession,
  type ChatSessions,
} from "@/services/chat/chat-sessions";
import { startedLabel } from "@/utils/started-label";
import { timeLeft } from "@/utils/time-left";

// Until names arrive (slice 7), the other person is "Guest".
const UNNAMED = "Guest";

type ChatRowProps = {
  session: ChatSession;
  sessions: Pick<ChatSessions, "end">;
  clock: Clock;
  onOpen: (chatId: string) => void;
};

/** One chat in a list: who it's with (or when it started), its status and the time it has left. */
function ChatRow({ session, sessions, clock, onOpen }: ChatRowProps) {
  const remaining = useChatTimeLeft(sessions, session.chatId, session.expiresAt, clock);
  const waiting = isWaitingForGuest(session);
  const name = session.peer?.name || UNNAMED;
  const title = waiting ? startedLabel(session.startedAt, clock.now()) : name;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(session.chatId)}
        className="focus-ring clay-motion flex w-full cursor-pointer items-center gap-3 rounded-tile px-3 py-2.5 text-start hover:bg-surface-muted"
      >
        <IconBadge tone={waiting ? "lavender" : "accent"}>
          {waiting ? (
            <Link />
          ) : (
            <Text variant="label" tone="inherit" as="span">
              {name.charAt(0)}
            </Text>
          )}
        </IconBadge>
        <span className="flex min-w-0 flex-1 flex-col">
          <Text variant="label-lg" as="span" className="truncate">
            {title}
          </Text>
          <Text variant="label-sm" tone="muted" as="span" numeric>
            Ends in {timeLeft(remaining)}
          </Text>
        </span>
        <Chip tone={waiting ? "peach" : "mint"} size="sm">
          {waiting ? "Waiting" : "Active"}
        </Chip>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
      </button>
    </li>
  );
}

export { ChatRow };
