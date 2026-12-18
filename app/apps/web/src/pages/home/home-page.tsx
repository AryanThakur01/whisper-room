import { useEffect, useState } from "react";
import { StageLayout } from "@/components/blocks/stage-layout";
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

type HomePageProps = {
  startChat: Pick<StartChat, "run">;
  sessions: Pick<ChatSessions, "get" | "subscribe">;
  openChat: (chatId: string) => void;
};

/** Home: start a chat, then share its link. */
function HomePage({ startChat, sessions, openChat }: HomePageProps) {
  const [state, setState] = useState<HomeState>({ step: "idle" });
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
      const chat = await startChat.run();
      setState({ step: "ready", chat });
    } catch {
      setState({ step: "failed" });
    }
  };

  const renderStep = () => {
    if (state.step === "ready") return <ShareTicket link={state.chat.link} />;
    const starting = state.step === "starting";
    return <StartAction starting={starting} failed={state.step === "failed"} onStart={start} />;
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
