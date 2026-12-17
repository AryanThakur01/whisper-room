import { Card, CardDescription, CardTitle } from "@/components/elements/card";

/** Shown once the guest's first message decrypts; the chat screen replaces it in slice 3. */
function GuestJoinedCard({ name }: { name: string }) {
  return (
    <Card className="w-full max-w-md items-center gap-2 p-6 text-center sm:p-7">
      <CardTitle>{name} joined</CardTitle>
      <CardDescription>Your chat is end to end encrypted and ready.</CardDescription>
    </Card>
  );
}

export { GuestJoinedCard };
