import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { StageLayout } from "@/components/blocks/stage-layout";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
import type { Invite } from "@/chat/share-link";
import { Hero, Highlight } from "@/pages/shared/hero";
import { PrivacyBadges } from "@/pages/shared/privacy-badges";
import { JoiningCard } from "./joining-card";

const ACTION = "w-full sm:w-auto sm:min-w-72";

type JoinPageProps = {
  invite: Invite | null;
  joinChat: { join(invite: Invite): Promise<void> };
};

/** Join: what a guest sees after opening a share link. */
function JoinPage({ invite, joinChat }: JoinPageProps) {
  const [joining, setJoining] = useState(false);

  if (!invite) {
    return (
      <StageLayout>
        <Hero
          title="This link isn't complete"
          description="Ask the person who sent it to copy the whole link, including the part after #."
        />
        <Button asChild size="xl" className={ACTION}>
          <a href="/">Start your own chat</a>
        </Button>
      </StageLayout>
    );
  }

  const join = () => {
    setJoining(true);
    void joinChat.join(invite);
  };

  return (
    <StageLayout>
      <Hero
        title={
          <>
            You're invited to a <Highlight>private chat</Highlight>
          </>
        }
        description="Messages are end to end encrypted and disappear when the chat ends."
      />
      {joining ? (
        <JoiningCard />
      ) : (
        <div className="flex w-full flex-col items-center gap-4">
          <Button size="xl" onClick={join} className={ACTION}>
            Join chat
            <ArrowRight aria-hidden="true" />
          </Button>
          <Text variant="body-sm" tone="muted">
            Keys are made on this device. Nobody else can read your messages.
          </Text>
        </div>
      )}
      <PrivacyBadges />
    </StageLayout>
  );
}

export { JoinPage };
