import { Card, CardDescription, CardHeader, CardTitle } from "@/components/elements/card";
import { WaitingDots } from "@/components/elements/waiting-dots";

/** Stitch screen 03b: shown while the invite is checked and keys are exchanged. */
function JoiningCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Joining room…</CardTitle>
      </CardHeader>
      <CardDescription>Setting up private keys on your device.</CardDescription>
      <WaitingDots label="Securing the chat" />
    </Card>
  );
}

export { JoiningCard };
