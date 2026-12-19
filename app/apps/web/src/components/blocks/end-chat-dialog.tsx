import { useState, type ReactNode } from "react";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
import { FailureMessage } from "@/services/relay/failure-message";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

type EndChatDialogProps = {
  /** The control that opens it; left out when something else (a menu item) opens it. */
  children?: ReactNode;
  onConfirm: () => Promise<void>;
  /** Set both to open it from outside, as a ⋮ menu does. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/** Asks before ending a chat for both people; stays open with a reason if that fails. */
function EndChatDialog({ children, onConfirm, ...control }: EndChatDialogProps) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = control.open ?? ownOpen;
  const setOpen = (next: boolean) => {
    control.onOpenChange?.(next);
    if (control.open === undefined) setOwnOpen(next);
  };
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changeOpen = (next: boolean) => {
    if (ending) return;
    setError(null);
    setOpen(next);
  };

  const confirm = async () => {
    setEnding(true);
    setError(null);
    try {
      await onConfirm();
      setOpen(false);
    } catch (failure) {
      setError(FailureMessage.of(failure, "end"));
    } finally {
      setEnding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>End this chat?</DialogTitle>
          <DialogDescription>
            It's deleted for both of you and can't be undone. The other person sees that you ended
            it.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <Text role="alert" tone="danger">
            {error}
          </Text>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={ending}>
              Keep chat
            </Button>
          </DialogClose>
          <Button variant="danger" disabled={ending} onClick={confirm}>
            {ending ? "Ending…" : "End for both of us"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { EndChatDialog };
