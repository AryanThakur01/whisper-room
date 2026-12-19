import { useState } from "react";
import { DeadEnd } from "@/components/blocks/dead-end";
import { Hero, Highlight } from "@/components/blocks/hero";
import { PrivacyBadges } from "@/components/blocks/privacy-badges";
import { StageLayout } from "@/components/blocks/stage-layout";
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
  joinChat: { join(invite: Invite): Promise<unknown> };
};

/** What a guest sees on a chat page they don't hold yet; once joined, the page shows the chat. */
function JoinStep({ invite, joinChat }: JoinStepProps) {
  const [state, setState] = useState<JoinState>("idle");

  const join = async () => {
    setState("joining");
    try {
      await joinChat.join(invite);
    } catch (error) {
      setState(JoinFailure.of(error));
    }
  };

  if (state in DEAD_ENDS) {
    return (
      <StageLayout>
        <DeadEnd {...DEAD_ENDS[state as keyof typeof DEAD_ENDS]} />
      </StageLayout>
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
        <JoinAction failed={state === "unavailable"} onJoin={join} />
      )}
      <PrivacyBadges />
    </StageLayout>
  );
}

export { JoinStep };
