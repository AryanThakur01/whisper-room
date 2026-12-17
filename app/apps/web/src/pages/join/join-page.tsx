import { useState } from "react";
import { SplitLayout } from "@/components/blocks/split-layout";
import type { Invite } from "@/chat/share-link";
import { ScreenIntro } from "@/pages/shared/screen-intro";
import { BrokenLinkCard } from "./broken-link-card";
import { JoinCard } from "./join-card";
import { JoiningCard } from "./joining-card";

const INVITED = {
  title: "You're invited to a private chat",
  description: "Messages are end to end encrypted and disappear when the chat ends.",
};

const BROKEN = {
  title: "This link isn't complete",
  description: "Ask the person who sent it to copy the whole link, including the part after #.",
};

type JoinPageProps = {
  invite: Invite | null;
  joinChat: { join(invite: Invite): Promise<void> };
};

/** Join (Stitch screens 03 and 03b): what a guest sees after opening a share link. */
function JoinPage({ invite, joinChat }: JoinPageProps) {
  const [joining, setJoining] = useState(false);

  if (!invite) {
    return (
      <SplitLayout aside={<ScreenIntro {...BROKEN} />}>
        <BrokenLinkCard />
      </SplitLayout>
    );
  }

  const join = () => {
    setJoining(true);
    void joinChat.join(invite);
  };

  return (
    <SplitLayout aside={<ScreenIntro {...INVITED} />}>
      {joining ? <JoiningCard /> : <JoinCard onJoin={join} />}
    </SplitLayout>
  );
}

export { JoinPage };
