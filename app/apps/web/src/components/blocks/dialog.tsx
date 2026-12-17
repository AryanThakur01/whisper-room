import type { ComponentProps } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Text } from "@/components/elements/text";
import { cn } from "@/utils/cn";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;

/** The popup itself, with a scrim behind it; focus stays inside until it closes. */
function DialogContent({ className, ...props }: ComponentProps<typeof DialogPrimitive.Content>) {
  const classes = cn(
    "fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-1/2 flex-col gap-6",
    "rounded-card bg-surface p-8 shadow-raised focus:outline-none",
    className,
  );
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay data-slot="dialog-overlay" className="fixed inset-0 z-50 bg-scrim" />
      <DialogPrimitive.Content data-slot="dialog-content" className={classes} {...props} />
    </DialogPrimitive.Portal>
  );
}

function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="dialog-header" className={cn("flex flex-col gap-2", className)} {...props} />
  );
}

function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  const classes = cn("flex flex-col-reverse gap-3 sm:flex-row sm:justify-end", className);
  return <div data-slot="dialog-footer" className={classes} {...props} />;
}

function DialogTitle(props: ComponentProps<"h2">) {
  return (
    <DialogPrimitive.Title asChild>
      <Text data-slot="dialog-title" variant="heading" as="h2" wrap="balance" {...props} />
    </DialogPrimitive.Title>
  );
}

function DialogDescription(props: ComponentProps<"p">) {
  return (
    <DialogPrimitive.Description asChild>
      <Text data-slot="dialog-description" tone="muted" wrap="pretty" {...props} />
    </DialogPrimitive.Description>
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
};
