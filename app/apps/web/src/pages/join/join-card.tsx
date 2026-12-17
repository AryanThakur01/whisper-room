import { Button } from "@/components/elements/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/elements/card";

/** The guest's action card; the name field joins it in slice 6. */
function JoinCard({ onJoin }: { onJoin: () => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Join the chat</CardTitle>
      </CardHeader>
      <CardDescription>
        Keys are created on this device. Nobody else, not even our server, can read your messages.
      </CardDescription>
      <Button size="lg" fullWidth onClick={onJoin}>
        Join chat
      </Button>
    </Card>
  );
}

export { JoinCard };
