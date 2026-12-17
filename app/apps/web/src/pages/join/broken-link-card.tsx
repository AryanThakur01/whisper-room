import { Button } from "@/components/elements/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/elements/card";

/** Offered when an invite can't be used, so the person always has a way forward. */
function BrokenLinkCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Start your own chat</CardTitle>
      </CardHeader>
      <CardDescription>It takes one click and needs no account.</CardDescription>
      <Button asChild size="lg" fullWidth>
        <a href="/">Start your own chat</a>
      </Button>
    </Card>
  );
}

export { BrokenLinkCard };
