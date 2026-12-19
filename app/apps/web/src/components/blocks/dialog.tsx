import { useLayoutEffect, useRef, type ComponentProps, type RefObject } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Text } from "@/components/elements/text";
import { cn } from "@/utils/cn";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;

/** The popup itself, with a scrim behind it; focus stays inside until it closes. */
function DialogContent({
  className,
  children,
  onCloseAutoFocus,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  // A dialog opened from a menu or another panel has no trigger to return to, so focus goes
  // back to whatever had it just before the dialog opened.
  const opener = useRef<HTMLElement | null>(null);
  const returnFocus = (event: Event) => {
    onCloseAutoFocus?.(event);
    if (event.defaultPrevented || !opener.current?.isConnected) return;
    event.preventDefault();
    opener.current.focus();
  };
  const classes = cn(
    "fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-1/2 flex-col gap-5",
    "rounded-card bg-surface p-6 shadow-raised focus:outline-none",
    className,
  );
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay data-slot="dialog-overlay" className="fixed inset-0 z-50 bg-scrim" />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={classes}
        onCloseAutoFocus={returnFocus}
        {...props}
      >
        <RememberOpener into={opener} />
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/**
 * Mounts only when the dialog opens; its layout effect runs before Radix moves focus inside,
 * so it sees the element that opened the dialog.
 */
function RememberOpener({ into }: { into: RefObject<HTMLElement | null> }) {
  useLayoutEffect(() => {
    into.current = document.activeElement as HTMLElement | null;
  }, [into]);
  return null;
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
