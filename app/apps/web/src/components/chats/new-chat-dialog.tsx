import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/blocks/dialog";
import type { StartChatDeps } from "@/hooks/use-start-chat";
import { StartChatForm } from "./start-chat-form";

type NewChatDialogProps = Omit<StartChatDeps, "onStarted"> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  openChat: (chatId: string) => void;
};

/** New chat from anywhere: name and length, then straight to the new chat's page. */
function NewChatDialog({ open, onOpenChange, openChat, ...deps }: NewChatDialogProps) {
  const started = (chatId: string) => {
    onOpenChange(false);
    openChat(chatId);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New chat</DialogTitle>
          <DialogDescription>
            You'll get a link and a QR code to share with one person.
          </DialogDescription>
        </DialogHeader>
        <StartChatForm look="bare" {...deps} onStarted={started} />
      </DialogContent>
    </Dialog>
  );
}

export { NewChatDialog };
