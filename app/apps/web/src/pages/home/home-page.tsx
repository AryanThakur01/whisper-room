import { useEffect, useState } from "react";
import { StageLayout } from "@/components/blocks/stage-layout";
import type { HostInbox } from "@/services/chat/host-inbox";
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
  hostInbox: Pick<HostInbox, "watch">;
  openChat: (chatId: string) => void;
};

/** Home: start a chat, then share its link. */
function HomePage({ startChat, hostInbox, openChat }: HomePageProps) {
  const [state, setState] = useState<HomeState>({ step: "idle" });
  const readyChat = state.step === "ready" ? state.chat : null;

  // Once the link exists, wait for the guest, then open the chat; stop when leaving the page.
  useEffect(() => {
    if (!readyChat) return;
    return hostInbox.watch(readyChat, () => openChat(readyChat.chatId));
  }, [readyChat, hostInbox, openChat]);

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
