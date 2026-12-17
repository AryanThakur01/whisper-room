import { useState } from "react";
import { SplitLayout } from "@/components/blocks/split-layout";
import type { HostedChat, StartChat } from "@/chat/start-chat";
import { HomeIntro } from "./home-intro";
import { ShareCard } from "./share-card";
import { StartCard } from "./start-card";

type HomeState =
  | { step: "idle" }
  | { step: "starting" }
  | { step: "failed" }
  | { step: "ready"; chat: HostedChat };

type HomePageProps = {
  startChat: Pick<StartChat, "run">;
};

/** Home (Stitch screen 01): start a chat, then share its link. */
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
    <SplitLayout aside={<HomeIntro />}>
      {state.step === "ready" ? (
        <ShareCard link={state.chat.link} />
      ) : (
        <StartCard
          starting={state.step === "starting"}
          failed={state.step === "failed"}
          onStart={start}
        />
      )}
    </SplitLayout>
  );
}

export { HomePage };
