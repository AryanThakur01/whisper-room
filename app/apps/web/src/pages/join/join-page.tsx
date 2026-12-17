import { useState } from "react";
import { StageLayout } from "@/components/blocks/stage-layout";
import { JoinFailure } from "@/services/chat/join-failure";
import type { Invite } from "@/services/chat/share-link";
import { Hero, Highlight } from "@/components/blocks/hero";
import { PrivacyBadges } from "@/components/blocks/privacy-badges";
import { DeadEnd } from "./dead-end";
import { JoinAction } from "./join-action";
import { JoinedCard } from "./joined-card";
import { JoiningCard } from "./joining-card";

// Wording from the Stitch designs (screens 10, 11 and 12).
const DEAD_ENDS = {
  incomplete: {
    title: "This link isn't complete",
    description: "Ask the person who sent it to copy the whole link, including the part after #.",
  },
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

type JoinState =
  "idle" | "joining" | "unavailable" | "joined-online" | "joined-offline" | keyof typeof DEAD_ENDS;

type JoinPageProps = {
  invite: Invite | null;
  joinChat: { join(invite: Invite): Promise<{ peerOnline: boolean }> };
};

/** Join: what a guest sees after opening a share link. */
function JoinPage({ invite, joinChat }: JoinPageProps) {
  const [state, setState] = useState<JoinState>(invite ? "idle" : "incomplete");

  const join = async (link: Invite) => {
    setState("joining");
    try {
      const { peerOnline } = await joinChat.join(link);
      setState(peerOnline ? "joined-online" : "joined-offline");
    } catch (error) {
      setState(JoinFailure.of(error));
    }
  };

  if (!invite || state in DEAD_ENDS) {
    const deadEnd = DEAD_ENDS[state as keyof typeof DEAD_ENDS] ?? DEAD_ENDS.incomplete;
    return (
      <StageLayout>
        <DeadEnd {...deadEnd} />
      </StageLayout>
    );
  }

  const renderStep = () => {
    if (state === "joining") return <JoiningCard />;
    if (state === "joined-online") return <JoinedCard peerOnline />;
    if (state === "joined-offline") return <JoinedCard peerOnline={false} />;
    return <JoinAction failed={state === "unavailable"} onJoin={() => join(invite)} />;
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
      {renderStep()}
      <PrivacyBadges />
    </StageLayout>
  );
}

export { JoinPage };
