import { useState } from "react";
import { AppHeader } from "@/components/blocks/app-header";
import { PageBackdrop } from "@/components/blocks/page-backdrop";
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
    <div className="flex min-h-screen flex-col">
      <PageBackdrop />
      <AppHeader />
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-12 px-4 pb-12 sm:px-8 lg:grid-cols-12">
        <HomeIntro className="lg:col-span-7" />
        <div className="lg:col-span-5">
          {state.step === "ready" ? (
            <ShareCard link={state.chat.link} />
          ) : (
            <StartCard
              starting={state.step === "starting"}
              failed={state.step === "failed"}
              onStart={start}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export { HomePage };
