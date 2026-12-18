import { useEffect, useState } from "react";
import { StageLayout } from "@/components/blocks/stage-layout";
import type { RelayConfig } from "@whisper-room/protocol";
import type { ChatSessions } from "@/services/chat/chat-sessions";
import type { HostedChat, StartChat } from "@/services/chat/start-chat";
import { Hero, Highlight } from "@/components/blocks/hero";
import { PrivacyBadges } from "@/components/blocks/privacy-badges";
import { ShareTicket } from "./share-ticket";
import { StartAction } from "./start-action";

type HomeState =
  | { step: "idle" }
  | { step: "starting" }
  | { step: "failed" }
  | { step: "ready"; chat: HostedChat };

// The relay's standard settings, offered when its /api/config can't be reached; it still checks.
const FALLBACK_CONFIG: RelayConfig = {
  lifetimeOptionsHours: [1, 6, 12, 24],
  defaultLifetimeHours: 24,
  maxLifetimeHours: 24,
};

type HomePageProps = {
  startChat: Pick<StartChat, "run">;
  relayConfig: { load(): Promise<RelayConfig> };
  sessions: Pick<ChatSessions, "get" | "subscribe">;
  openChat: (chatId: string) => void;
};

/** Home: start a chat, then share its link. */
function HomePage({ startChat, relayConfig, sessions, openChat }: HomePageProps) {
  const [state, setState] = useState<HomeState>({ step: "idle" });
  const [lifetimes, setLifetimes] = useState<RelayConfig | null>(null);
  const [lifetimeHours, setLifetimeHours] = useState<number | null>(null);
  const offered = lifetimes ?? FALLBACK_CONFIG;
  const chosenHours = lifetimeHours ?? offered.defaultLifetimeHours;

  // Load what the relay offers once; fall back to its standard settings if that fails.
  useEffect(() => {
    relayConfig.load().then(setLifetimes, () => setLifetimes(FALLBACK_CONFIG));
  }, [relayConfig]);
  const readyChat = state.step === "ready" ? state.chat : null;

  // Once the link exists, open the chat as soon as the guest is known; stop when leaving.
  useEffect(() => {
    if (!readyChat) return;
    const { chatId } = readyChat;
    return sessions.subscribe(chatId, () => {
      if (sessions.get(chatId)?.peer) openChat(chatId);
    });
  }, [readyChat, sessions, openChat]);

  const start = async () => {
    setState({ step: "starting" });
    try {
      const chat = await startChat.run(chosenHours);
      setState({ step: "ready", chat });
    } catch {
      setState({ step: "failed" });
    }
  };

  const renderStep = () => {
    if (state.step === "ready") return <ShareTicket link={state.chat.link} />;
    return (
      <StartAction
        starting={state.step === "starting"}
        failed={state.step === "failed"}
        lifetimeOptionsHours={offered.lifetimeOptionsHours}
        lifetimeHours={chosenHours}
        onLifetimeChange={setLifetimeHours}
        onStart={start}
      />
    );
  };

  return (
    <StageLayout>
      <Hero
        title={
          <>
            Private chat <Highlight>from a link.</Highlight>
          </>
        }
        description="End to end encrypted. No account. Nothing stored."
      />
      {renderStep()}
      {(state.step === "idle" || state.step === "starting" || state.step === "failed") && (
        <PrivacyBadges />
      )}
    </StageLayout>
  );
}

export { HomePage };
