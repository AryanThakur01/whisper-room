import { useState, type MouseEvent } from "react";
import { EllipsisVertical, Link2, LogOut } from "lucide-react";
import { EndChatDialog } from "@/components/blocks/end-chat-dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/blocks/menu";
import { Button } from "@/components/elements/button";
import { useChatTimeLeft } from "@/hooks/use-chat-time-left";
import type { Clock } from "@/hooks/use-countdown";
import type { ChatSession, ChatSessions } from "@/services/chat/chat-sessions";
import { ChatSummary } from "@/services/chat/chat-summary";
import { cn } from "@/utils/cn";
import { timeLeftShort } from "@/utils/time-left";

type ChatRowProps = {
  session: ChatSession;
  sessions: Pick<ChatSessions, "end">;
  clock: Clock;
  active: boolean;
  onOpen: (chatId: string) => void;
  onEnd: (chatId: string) => Promise<void>;
};

/** One chat in the list: who, the last message, presence, time left; ⋮ to end it. */
function ChatRow({ session, sessions, clock, active, onOpen, onEnd }: ChatRowProps) {
  const [confirming, setConfirming] = useState(false);
  const remaining = useChatTimeLeft(sessions, session.chatId, session.expiresAt, clock);
  const summary = ChatSummary.of(session, clock.now());
  const online = session.peerOnline ?? false;
  // A real link, so a new tab works; a plain click stays in the app.
  const open = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onOpen(session.chatId);
  };

  return (
    <li className="relative">
      <a
        href={`/chats/${session.chatId}`}
        onClick={open}
        aria-current={active ? "page" : undefined}
        className={cn(
          "focus-ring flex items-center gap-3 rounded-tile py-2.5 ps-2.5 pe-11 text-start",
          active ? "bg-tint-lavender" : "hover:bg-surface-muted",
        )}
      >
        <span className="relative shrink-0">
          {summary.waiting ? (
            <span className="grid size-10 place-items-center rounded-tile bg-tint-lavender text-accent">
              <Link2 aria-hidden="true" className="size-4" />
            </span>
          ) : (
            <span className="accent-fill grid size-10 place-items-center rounded-tile bg-accent text-label text-on-accent">
              {summary.title.charAt(0).toUpperCase()}
            </span>
          )}
          {!summary.waiting && (
            <span
              aria-hidden="true"
              className={cn(
                "absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-surface",
                online ? "bg-online" : "bg-offline",
              )}
            />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-label text-ink">{summary.title}</span>
            {summary.waiting ? (
              <span className="shrink-0 rounded-full bg-tint-peach px-1.5 text-label-sm text-warning">
                Waiting
              </span>
            ) : (
              <span className="sr-only">{online ? "Online" : "Offline"}</span>
            )}
          </span>
          <span className="truncate text-body-sm text-ink-muted">{summary.preview}</span>
          <span className="mt-1 flex items-center gap-2">
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-surface-muted">
              <span
                className={cn(
                  "block h-full rounded-full",
                  summary.endingSoon ? "bg-warning" : "bg-accent",
                )}
                style={{ width: `${Math.round(summary.shareLeft * 100)}%` }}
              />
            </span>
            <span
              className={cn(
                "text-label-sm tabular-nums",
                summary.endingSoon ? "text-warning" : "text-ink-muted",
              )}
            >
              {timeLeftShort(remaining)} left
            </span>
          </span>
        </span>
      </a>
      <Menu>
        <MenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Options for ${summary.title}`}
            className="absolute top-2 right-1.5"
          >
            <EllipsisVertical aria-hidden="true" />
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem tone="danger" onSelect={() => setConfirming(true)}>
            <LogOut aria-hidden="true" />
            End chat…
          </MenuItem>
        </MenuContent>
      </Menu>
      <EndChatDialog
        open={confirming}
        onOpenChange={setConfirming}
        onConfirm={() => onEnd(session.chatId)}
      />
    </li>
  );
}

export { ChatRow };
