import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const iconBadgeVariants = cva("inline-flex shrink-0 items-center justify-center rounded-full", {
  variants: {
    tone: {
      surface: "bg-surface text-accent",
      lavender: "bg-tint-lavender text-accent",
      accent: "bg-accent text-on-accent",
      danger: "bg-danger text-on-danger",
    },
    size: {
      sm: "size-9 [&_svg]:size-5",
      md: "size-12 [&_svg]:size-6",
    },
  },
  defaultVariants: {
    tone: "surface",
    size: "sm",
  },
});

type IconBadgeProps = ComponentProps<"span"> & VariantProps<typeof iconBadgeVariants>;

/** A round holder for one icon, as on the privacy fact tiles. */
function IconBadge({ tone, size, className, ...props }: IconBadgeProps) {
  const classes = cn(iconBadgeVariants({ tone, size }), className);
  return <span data-slot="icon-badge" aria-hidden="true" className={classes} {...props} />;
}

export { IconBadge };
