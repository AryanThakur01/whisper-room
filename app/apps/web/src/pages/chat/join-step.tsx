import { useState } from "react";
import { EndedPanel } from "@/components/blocks/ended-panel";
import { Button } from "@/components/elements/button";
import { Hero, Highlight } from "@/components/blocks/hero";
import { PrivacyBadges } from "@/components/blocks/privacy-badges";
import { NameField } from "@/components/blocks/name-field";
import { StageLayout } from "@/components/blocks/stage-layout";
import { useNameChoice } from "@/hooks/use-name-choice";
import type { NameMemory } from "@/services/profile/name-memory";
import { FailureMessage } from "@/services/relay/failure-message";
import { JoinFailure } from "@/services/chat/join-failure";
import type { Invite } from "@/services/chat/share-link";
import { JoinAction } from "./join-action";
import { JoiningCard } from "./joining-card";

// Wording from the Stitch designs (screens 10, 11 and 12).
const DEAD_ENDS = {
  expired: {
    title: "This link has expired",
    description: "The chat ended or its time ran out. Ask for a new link.",
  },
  full: {
    title: "This chat is full",
    description: "Someone has already joined. Ask for a new link.",
  },
  insecure: {
    title: "This chat couldn't be secured",
    description:
      "The keys didn't match the invite link, so we stopped before anything was sent. Ask the person to send the link again.",
  },
};

type JoinState = "idle" | "joining" | "unavailable" | keyof typeof DEAD_ENDS;

type JoinStepProps = {
  invite: Invite;
  joinChat: { join(invite: Invite, name: string): Promise<unknown> };
  nameMemory: Pick<NameMemory, "load" | "remember" | "forget">;
};

/** What a guest sees on a chat page they don't hold yet; once joined, the page shows the chat. */
function JoinStep({ invite, joinChat, nameMemory }: JoinStepProps) {
  const [state, setState] = useState<JoinState>("idle");
  const choice = useNameChoice(nameMemory);
  const [error, setError] = useState<string | null>(null);

  const join = async () => {
    setState("joining");
    setError(null);
    try {
      await joinChat.join(invite, choice.name);
    } catch (error) {
      // Dead ends get their own screen; anything else can be tried again, with the reason.
      setState(JoinFailure.of(error));
      setError(FailureMessage.of(error, "join"));
    }
  };

  if (state in DEAD_ENDS) {
    return (
      <EndedPanel {...DEAD_ENDS[state as keyof typeof DEAD_ENDS]}>
        <Button asChild>
          <a href="/">Start your own chat</a>
        </Button>
      </EndedPanel>
    );
  }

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
      {state === "joining" ? (
        <JoiningCard />
      ) : (
        <JoinAction error={state === "unavailable" ? error : null} onJoin={join}>
          <NameField
            name={choice.name}
            remember={choice.remember}
            onNameChange={choice.changeName}
            onRememberChange={choice.changeRemember}
          />
        </JoinAction>
      )}
      <PrivacyBadges />
    </StageLayout>
  );
}

export { JoinStep };
