import { Card, CardDescription, CardTitle } from "@/components/elements/card";

/** Shown once the guest holds the seat; the chat screen replaces it in slice 3. */
function JoinedCard({ peerOnline }: { peerOnline: boolean }) {
  const note = peerOnline
    ? "They can see you've joined."
    : "They'll see you've joined when they're back.";
  return (
    <Card className="w-full max-w-md items-center gap-2 p-6 text-center sm:p-7">
      <CardTitle>You're in</CardTitle>
      <CardDescription>{note}</CardDescription>
    </Card>
  );
}

export { JoinedCard };
