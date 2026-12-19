import { useState } from "react";
import { Lock, MessageSquarePlus, Plus, Search } from "lucide-react";
import { SegmentedControl, SegmentedControlItem } from "@/components/blocks/segmented-control";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
import { useChatList } from "@/hooks/use-chat-list";
import type { Clock } from "@/hooks/use-countdown";
import type { ChatSession, ChatSessions } from "@/services/chat/chat-sessions";
import { ChatSummary } from "@/services/chat/chat-summary";
import { ChatRow } from "./chat-row";

type Filter = "all" | "started" | "joined";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "started", label: "Started" },
  { value: "joined", label: "Joined" },
];

const ROLE_FOR: Record<Filter, ChatSession["role"] | null> = {
  all: null,
  started: "host",
  joined: "guest",
};

type ChatSidebarProps = {
  sessions: Pick<ChatSessions, "all" | "subscribeAll" | "end">;
  clock: Clock;
  openChat: (chatId: string) => void;
  endChat: { run(chatId: string): Promise<void> };
  onNewChat: () => void;
  /** The chat open in the main area, highlighted in the list. */
  activeChatId?: string;
};

/** Every chat this browser holds: search, filter, and each one's time left. Search stays on the device. */
function ChatSidebar({
  sessions,
  clock,
  openChat,
  endChat,
  onNewChat,
  activeChatId,
}: ChatSidebarProps) {
  const chats = useChatList(sessions);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const role = ROLE_FOR[filter];
  const matches = (chat: ChatSession) => {
    if (!needle) return true;
    const { title, preview } = ChatSummary.of(chat, clock.now());
    return `${title} ${preview}`.toLowerCase().includes(needle);
  };
  const visible = chats
    .filter((chat) => role === null || chat.role === role)
    .filter(matches)
    .sort((a, b) => a.expiresAt - b.expiresAt);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 lg:rounded-card lg:bg-surface lg:p-3 lg:shadow-raised">
      <div className="flex items-center justify-between ps-1">
        <Text variant="title" as="h2">
          Chats <span className="ms-1 text-label-sm text-ink-muted">{chats.length}</span>
        </Text>
        <Button variant="secondary" size="sm" aria-label="Create chat" onClick={onNewChat}>
          <Plus aria-hidden="true" />
          Create
        </Button>
      </div>

      {chats.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-card bg-surface p-6 text-center shadow-raised-xs lg:shadow-none">
          <MessageSquarePlus aria-hidden="true" className="size-6 text-accent" />
          <Text variant="label">No chats yet</Text>
          <Text variant="body-sm" tone="muted">
            Start one and share its link.
          </Text>
        </div>
      ) : (
        <>
          <label className="flex h-9 items-center gap-2 rounded-control bg-surface-muted px-3 shadow-sunken focus-within:outline-3 focus-within:outline-focus">
            <Search aria-hidden="true" className="size-4 text-ink-muted" />
            <input
              type="search"
              aria-label="Search chats"
              placeholder="Search chats"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full bg-transparent text-body-sm text-ink outline-none placeholder:text-ink-muted"
            />
          </label>
          <SegmentedControl
            aria-label="Show"
            value={filter}
            onValueChange={(value) => setFilter(value as Filter)}
          >
            {FILTERS.map(({ value, label }) => (
              <SegmentedControlItem key={value} value={value} className="h-8 text-label-sm">
                {label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <ul aria-label="Chats" className="-mx-1 flex min-h-0 flex-col gap-0.5 overflow-auto px-1">
            {visible.map((chat) => (
              <ChatRow
                key={chat.chatId}
                session={chat}
                sessions={sessions}
                clock={clock}
                active={chat.chatId === activeChatId}
                onOpen={openChat}
                onEnd={(chatId) => endChat.run(chatId)}
              />
            ))}
          </ul>
          {visible.length === 0 && (
            <Text variant="body-sm" tone="muted" align="center" className="py-4">
              {needle ? `No chats match “${query.trim()}”.` : "No chats here yet."}
            </Text>
          )}
        </>
      )}
      <Text variant="label-sm" tone="muted" className="mt-auto flex items-center gap-2 ps-1 pt-1">
        <Lock aria-hidden="true" className="size-3.5" />
        Kept encrypted on this device only.
      </Text>
    </div>
  );
}

export { ChatSidebar };
