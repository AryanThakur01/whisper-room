import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

type VerifyDialogProps = {
  peerName: string;
  /** Read when the popup opens; null while the code can't be made yet. */
  safetyCode: () => readonly string[] | null;
};

/** R40: both people see the same code; if it matches, nobody swapped a key in between. */
function VerifyDialog({ peerName, safetyCode }: VerifyDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="shrink-0 px-3">
          <ShieldCheck aria-hidden="true" />
          {/* Icon only on phones; the name stays for screen readers. */}
          <span className="sr-only sm:not-sr-only">Verify</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <VerifyBody peerName={peerName} safetyCode={safetyCode} />
      </DialogContent>
    </Dialog>
  );
}

/** Mounted only while the popup is open, so the code is computed then and not on every render. */
function VerifyBody({ peerName, safetyCode }: VerifyDialogProps) {
  const code = safetyCode();
  return (
    <>
      <DialogHeader>
        <DialogTitle>Verify this chat</DialogTitle>
        <DialogDescription>
          {code
            ? `Compare these numbers with ${peerName}, in person or on a call. If they match, nobody is listening in between.`
            : `The code is available once ${peerName}'s first message arrives.`}
        </DialogDescription>
      </DialogHeader>
      {code && (
        <ol
          aria-label="Safety code"
          className="grid grid-cols-3 gap-x-4 gap-y-2 rounded-tile bg-surface-muted p-4 shadow-sunken"
        >
          {code.map((group, index) => (
            <Text key={index} as="li" variant="code" align="center" numeric>
              {group}
            </Text>
          ))}
        </ol>
      )}
    </>
  );
}

export { VerifyDialog };
