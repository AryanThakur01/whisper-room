import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const buttonVariants = cva(
  [
    "focus-ring clay-motion inline-flex shrink-0 cursor-pointer items-center justify-center gap-2",
    "whitespace-nowrap rounded-control select-none [&_svg]:size-4 [&_svg]:shrink-0",
    "disabled:pointer-events-none disabled:bg-surface-disabled disabled:bg-none disabled:text-ink-disabled disabled:shadow-none",
  ],
  {
    variants: {
      variant: {
        primary: [
          "accent-fill bg-accent text-on-accent shadow-solid",
          "hover:shadow-solid-hover",
          "active:scale-(--motion-press) active:shadow-solid-pressed",
        ],
        danger: [
          "danger-fill bg-danger text-on-danger shadow-solid",
          "hover:shadow-solid-hover",
          "active:scale-(--motion-press) active:shadow-solid-pressed",
        ],
        secondary: [
          "bg-surface text-ink shadow-raised-xs",
          "hover:shadow-raised-sm",
          "active:scale-(--motion-press)",
        ],
        ghost: "text-ink-muted hover:bg-surface-muted hover:text-ink active:scale-(--motion-press)",
        "danger-soft":
          "bg-danger-soft text-danger hover:brightness-95 active:scale-(--motion-press)",
      },
      size: {
        sm: "h-9 px-3 text-label",
        md: "h-10 px-4 text-label",
        lg: "h-11 px-5 text-label",
        xl: "h-12 px-6 text-label-lg [&_svg]:size-5",
        icon: "size-10 [&_svg]:size-5",
        "icon-sm": "size-9",
      },
      fullWidth: {
        true: "w-full",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

/** Clay button; with `asChild` it styles its child (a link, say) instead of rendering a button. */
function Button({ variant, size, fullWidth, asChild = false, className, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, fullWidth }), className);
  if (asChild) return <Slot data-slot="button" className={classes} {...props} />;
  return <button data-slot="button" type="button" className={classes} {...props} />;
}

export { Button, buttonVariants, type ButtonProps };
