import type { RelayConfig } from "@whisper-room/protocol";
import type { StartChat } from "@/services/chat/start-chat";
import type { NameMemory } from "@/services/profile/name-memory";
import { StartChatForm } from "@/components/chats/start-chat-form";
import { Chip } from "@/components/elements/chip";
import { Text } from "@/components/elements/text";
import { AppPreview } from "./landing/app-preview";
import { AtAGlance } from "./landing/at-a-glance";
import { HowItWorks } from "./landing/how-it-works";
import { OpenSource } from "./landing/open-source";
import { SecuritySection } from "./landing/security-section";
import { SiteFooter } from "./landing/site-footer";
import { VerifySection } from "./landing/verify-section";

type HomePageProps = {
  startChat: Pick<StartChat, "run">;
  relayConfig: { load(): Promise<RelayConfig> };
  openChat: (chatId: string) => void;
  nameMemory: Pick<NameMemory, "load" | "remember" | "forget">;
};

/** Main page: start a chat, and how Whisper Room keeps it private. */
function HomePage({ openChat, ...deps }: HomePageProps) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-8 sm:px-6 lg:py-10">
      <section
        aria-labelledby="hero-title"
        className="grid items-center gap-10 xl:grid-cols-[1.05fr_1fr]"
      >
        <div className="flex flex-col gap-5">
          <Chip size="sm" className="self-start">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-online" />
            Built on the Signal Protocol · open source
          </Chip>
          <Text id="hero-title" variant="hero" as="h1" wrap="balance">
            Private chats that end on <span className="text-accent">your terms.</span>
          </Text>
          <Text variant="body-lg" tone="muted" className="max-w-xl">
            Start a chat, share one link, talk. Every message is end to end encrypted with a new
            key, nothing readable ever reaches the server, and the chat erases itself when its time
            is up.
          </Text>
          <StartChatForm {...deps} onStarted={openChat} />
        </div>
        <AppPreview />
      </section>
      <AtAGlance />
      <HowItWorks />
      <SecuritySection />
      <VerifySection />
      <OpenSource />
      <SiteFooter />
    </div>
  );
}

export { HomePage };
