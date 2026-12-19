import { MessagesSquare, Plus } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";

type PickAChatProps = {
  hasChats: boolean;
  onNewChat: () => void;
  onLearn: () => void;
};

/** The app's empty middle on desktop once you have chats: pick one from the list, or start another. */
function PickAChat({ hasChats, onNewChat, onLearn }: PickAChatProps) {
  return (
    <section
      aria-labelledby="pick-a-chat"
      className="flex flex-1 flex-col items-center justify-center gap-4 rounded-card bg-surface p-8 text-center shadow-raised"
    >
      <span
        aria-hidden="true"
        className="grid size-14 place-items-center rounded-card bg-tint-lavender text-accent"
      >
        <MessagesSquare className="size-6" />
      </span>
      <div className="flex max-w-sm flex-col gap-1.5">
        <Text id="pick-a-chat" variant="heading" as="h1">
          {hasChats ? "Pick a chat, or start a new one" : "No chats yet"}
        </Text>
        <Text variant="body-sm" tone="muted">
          {hasChats
            ? "Your chats are on the left. Each one is end to end encrypted and ends on time for both of you."
            : "Start one, then share its link or QR code with one person."}
        </Text>
      </div>
      <div className="flex gap-2">
        <Button onClick={onNewChat}>
          <Plus aria-hidden="true" />
          New chat
        </Button>
        <Button variant="ghost" onClick={onLearn}>
          How it works
        </Button>
      </div>
    </section>
  );
}

export { PickAChat };
