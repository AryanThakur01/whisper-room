import { useEffect, useState } from "react";
import type { RelayConfig } from "@whisper-room/protocol";
import { Hero, Highlight } from "@/components/blocks/hero";
import { PrivacyBadges } from "@/components/blocks/privacy-badges";
import { StageLayout } from "@/components/blocks/stage-layout";
import { useChatList } from "@/hooks/use-chat-list";
import type { Clock } from "@/hooks/use-countdown";
import type { ChatSessions } from "@/services/chat/chat-sessions";
import type { StartChat } from "@/services/chat/start-chat";
import { ChatList } from "./chat-list";
import { StartAction } from "./start-action";

type StartState = "idle" | "starting" | "failed";

// The relay's standard settings, offered when its /api/config can't be reached; it still checks.
const FALLBACK_CONFIG: RelayConfig = {
  lifetimeOptionsHours: [1, 6, 12, 24],
  defaultLifetimeHours: 24,
  maxLifetimeHours: 24,
};

type HomePageProps = {
  startChat: Pick<StartChat, "run">;
  relayConfig: { load(): Promise<RelayConfig> };
  sessions: Pick<ChatSessions, "all" | "subscribeAll" | "end">;
  clock: Clock;
  openChat: (chatId: string) => void;
  endChat: { run(chatId: string): Promise<void> };
};

/** Main page: start a chat, and every chat this browser holds. */
function HomePage({ startChat, relayConfig, sessions, clock, openChat, endChat }: HomePageProps) {
  const [state, setState] = useState<StartState>("idle");
  const [lifetimes, setLifetimes] = useState<RelayConfig | null>(null);
  const [lifetimeHours, setLifetimeHours] = useState<number | null>(null);
  const chats = useChatList(sessions);
  const offered = lifetimes ?? FALLBACK_CONFIG;
  const chosenHours = lifetimeHours ?? offered.defaultLifetimeHours;

  // Load what the relay offers once; fall back to its standard settings if that fails.
  useEffect(() => {
    relayConfig.load().then(setLifetimes, () => setLifetimes(FALLBACK_CONFIG));
  }, [relayConfig]);

  const start = async () => {
    setState("starting");
    try {
      const { chatId } = await startChat.run(chosenHours);
      openChat(chatId);
    } catch {
      setState("failed");
    }
  };

  const onEnd = (chatId: string) => endChat.run(chatId);
  const listProps = { sessions, clock, onOpen: openChat, onEnd };
  return (
    <StageLayout>
      <Hero
        title={
          <>
            Private chat <Highlight>from a link.</Highlight>
          </>
        }
        description="End to end encrypted. No account. Kept only on your device."
      />
      <StartAction
        starting={state === "starting"}
        failed={state === "failed"}
        lifetimeOptionsHours={offered.lifetimeOptionsHours}
        lifetimeHours={chosenHours}
        onLifetimeChange={setLifetimeHours}
        onStart={start}
      />
      <ChatList
        title="Started by you"
        chats={chats.filter((c) => c.role === "host")}
        {...listProps}
      />
      <ChatList title="Joined" chats={chats.filter((c) => c.role === "guest")} {...listProps} />
      {chats.length === 0 && <PrivacyBadges />}
    </StageLayout>
  );
}

export { HomePage };
