import { ChevronRight, Link, X } from "lucide-react";
import { EndChatDialog } from "@/components/blocks/end-chat-dialog";
import { Button } from "@/components/elements/button";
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

const STATUS = {
  waiting: { label: "Waiting", tone: "peach" },
  online: { label: "Online", tone: "mint" },
  offline: { label: "Offline", tone: "surface" },
} as const;

type ChatRowProps = {
  session: ChatSession;
  sessions: Pick<ChatSessions, "end">;
  clock: Clock;
  onOpen: (chatId: string) => void;
  onEnd: (chatId: string) => Promise<void>;
};

/** One chat in a list: who it's with (or when it started), its status and the time it has left. */
function ChatRow({ session, sessions, clock, onOpen, onEnd }: ChatRowProps) {
  const remaining = useChatTimeLeft(sessions, session.chatId, session.expiresAt, clock);
  const waiting = isWaitingForGuest(session);
  const name = session.peer?.name || UNNAMED;
  const title = waiting ? startedLabel(session.startedAt, clock.now()) : name;
  const status = waiting ? "waiting" : session.peerOnline ? "online" : "offline";
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onOpen(session.chatId)}
        className="focus-ring clay-motion flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-tile px-3 py-2.5 text-start hover:bg-surface-muted"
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
        <Chip tone={STATUS[status].tone} size="sm">
          {STATUS[status].label}
        </Chip>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
      </button>
      <EndChatDialog onConfirm={() => onEnd(session.chatId)}>
        <Button variant="ghost" size="icon" aria-label="End chat" className="size-10">
          <X aria-hidden="true" />
        </Button>
      </EndChatDialog>
    </li>
  );
}

export { ChatRow };
