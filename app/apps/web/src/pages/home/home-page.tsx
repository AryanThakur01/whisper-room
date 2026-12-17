import { useState } from "react";
import { StageLayout } from "@/components/blocks/stage-layout";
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
};

/** Home: start a chat, then share its link. */
function HomePage({ startChat }: HomePageProps) {
  const [state, setState] = useState<HomeState>({ step: "idle" });

  const start = async () => {
    setState({ step: "starting" });
    try {
      const chat = await startChat.run();
      setState({ step: "ready", chat });
    } catch {
      setState({ step: "failed" });
    }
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
      {state.step === "ready" ? (
        <ShareTicket link={state.chat.link} />
      ) : (
        <StartAction
          starting={state.step === "starting"}
          failed={state.step === "failed"}
          onStart={start}
        />
      )}
      {state.step !== "ready" && <PrivacyBadges />}
    </StageLayout>
  );
}

export { HomePage };
