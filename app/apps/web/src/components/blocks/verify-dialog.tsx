import type { ReactNode } from "react";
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
  /** The control that opens it; left out when several places open the same dialog. */
  children?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/** R40: both people see the same code; if it matches, nobody swapped a key in between. */
function VerifyDialog({ peerName, safetyCode, children, open, onOpenChange }: VerifyDialogProps) {
  const control = open === undefined ? {} : { open, onOpenChange: onOpenChange ?? (() => {}) };
  return (
    <Dialog {...control}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent>
        <VerifyBody peerName={peerName} safetyCode={safetyCode} />
      </DialogContent>
    </Dialog>
  );
}

/** Mounted only while the popup is open, so the code is computed then and not on every render. */
function VerifyBody({ peerName, safetyCode }: Pick<VerifyDialogProps, "peerName" | "safetyCode">) {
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
