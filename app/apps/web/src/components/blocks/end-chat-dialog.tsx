import { useState, type ReactNode } from "react";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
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
  /** The control that opens it; rendered as the trigger. */
  children: ReactNode;
  onConfirm: () => Promise<void>;
};

/** Asks before ending a chat for both people; stays open with a reason if that fails. */
function EndChatDialog({ children, onConfirm }: EndChatDialogProps) {
  const [open, setOpen] = useState(false);
  const [ending, setEnding] = useState(false);
  const [failed, setFailed] = useState(false);

  const changeOpen = (next: boolean) => {
    if (ending) return;
    setFailed(false);
    setOpen(next);
  };

  const confirm = async () => {
    setEnding(true);
    setFailed(false);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      setFailed(true);
    } finally {
      setEnding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>End this chat?</DialogTitle>
          <DialogDescription>
            It's deleted for both of you and can't be undone. The other person sees that you ended
            it.
          </DialogDescription>
        </DialogHeader>
        {failed && (
          <Text role="alert" tone="danger">
            Couldn't end the chat. Check your connection and try again.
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
