import { Card, CardDescription, CardTitle } from "@/components/elements/card";
import { WaitingDots } from "@/components/elements/waiting-dots";

/** Shown while the invite is checked and keys are exchanged. */
function JoiningCard() {
  return (
    <Card className="w-full max-w-md items-center gap-4 p-6 text-center sm:p-7">
      <WaitingDots label="Securing the chat" />
      <div className="flex flex-col gap-2">
        <CardTitle>Joining room…</CardTitle>
        <CardDescription>Setting up private keys on your device.</CardDescription>
      </div>
    </Card>
  );
}

export { JoiningCard };
