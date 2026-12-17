import { useEffect, useState } from "react";
import { StageLayout } from "@/components/blocks/stage-layout";
import type { HostInbox } from "@/services/chat/host-inbox";
import type { HostedChat, StartChat } from "@/services/chat/start-chat";
import { Hero, Highlight } from "@/components/blocks/hero";
import { PrivacyBadges } from "@/components/blocks/privacy-badges";
import { GuestJoinedCard } from "./guest-joined-card";
import { ShareTicket } from "./share-ticket";
import { StartAction } from "./start-action";

type HomeState =
  | { step: "idle" }
  | { step: "starting" }
  | { step: "failed" }
  | { step: "ready"; chat: HostedChat }
  | { step: "joined"; chat: HostedChat; guestName: string };

type HomePageProps = {
  startChat: Pick<StartChat, "run">;
  hostInbox: Pick<HostInbox, "watch">;
};

/** Home: start a chat, then share its link. */
function HomePage({ startChat, hostInbox }: HomePageProps) {
  const [state, setState] = useState<HomeState>({ step: "idle" });
  const readyChat = state.step === "ready" ? state.chat : null;

  // Once the link exists, wait for the guest's first message; stop when leaving the page.
  useEffect(() => {
    if (!readyChat) return;
    return hostInbox.watch(readyChat, (guest) => {
      setState({ step: "joined", chat: readyChat, guestName: guest.name });
    });
  }, [readyChat, hostInbox]);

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
    if (state.step === "joined") return <GuestJoinedCard name={state.guestName} />;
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
