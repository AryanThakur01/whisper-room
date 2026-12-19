import type { ComponentProps } from "react";
import * as MenuPrimitive from "@radix-ui/react-dropdown-menu";
import { cn } from "@/utils/cn";

/**
 * Not modal: a menu item that opens a dialog (End chat…) otherwise leaves the page unclickable
 * after both close. Escape and clicking outside still close it.
 */
function Menu({ modal = false, ...props }: ComponentProps<typeof MenuPrimitive.Root>) {
  return <MenuPrimitive.Root modal={modal} {...props} />;
}
const MenuTrigger = MenuPrimitive.Trigger;

/** The ⋮ menu's panel: keyboard and focus handling come from Radix. */
function MenuContent({
  className,
  sideOffset = 6,
  ...props
}: ComponentProps<typeof MenuPrimitive.Content>) {
  const classes = cn(
    "z-50 min-w-56 rounded-card bg-surface p-1.5 shadow-raised focus:outline-none",
    className,
  );
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        data-slot="menu"
        sideOffset={sideOffset}
        align="end"
        className={classes}
        {...props}
      />
    </MenuPrimitive.Portal>
  );
}

type MenuItemProps = ComponentProps<typeof MenuPrimitive.Item> & { tone?: "default" | "danger" };

function MenuItem({ className, tone = "default", ...props }: MenuItemProps) {
  const classes = cn(
    "flex h-10 cursor-pointer select-none items-center gap-3 rounded-tile px-3 text-label outline-none",
    "data-highlighted:bg-surface-muted [&_svg]:size-4 [&_svg]:shrink-0",
    tone === "danger" ? "text-danger" : "text-ink",
    className,
  );
  return <MenuPrimitive.Item data-slot="menu-item" className={classes} {...props} />;
}

function MenuSeparator({ className, ...props }: ComponentProps<typeof MenuPrimitive.Separator>) {
  return (
    <MenuPrimitive.Separator className={cn("mx-1.5 my-1 h-px bg-line", className)} {...props} />
  );
}

export { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger };
