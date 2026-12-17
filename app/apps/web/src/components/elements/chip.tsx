import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const chipVariants = cva(
  "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full text-label shadow-raised-xs [&_svg]:size-4",
  {
    variants: {
      tone: {
        surface: "bg-surface text-ink",
        lavender: "bg-tint-lavender text-ink",
        mint: "bg-tint-mint text-ink",
        peach: "bg-tint-peach text-ink",
        accent: "bg-accent text-on-accent",
        danger: "bg-danger text-on-danger",
      },
      size: {
        sm: "h-7 px-3 text-label-sm",
        md: "h-9 px-4",
      },
    },
    defaultVariants: {
      tone: "surface",
      size: "md",
    },
  },
);

type ChipProps = ComponentProps<"span"> &
  VariantProps<typeof chipVariants> & {
    asChild?: boolean;
  };

/** A small clay pill for short facts such as "End to end encrypted". */
function Chip({ tone, size, asChild = false, className, ...props }: ChipProps) {
  const Element = asChild ? Slot : "span";
  const classes = cn(chipVariants({ tone, size }), className);
  return <Element data-slot="chip" className={classes} {...props} />;
}

export { Chip, chipVariants };
