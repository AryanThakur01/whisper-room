import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";
import { Text } from "./text";

const cardVariants = cva("flex flex-col", {
  variants: {
    size: {
      card: "gap-6 rounded-card p-8 shadow-raised",
      tile: "gap-3 rounded-tile p-6 shadow-raised-sm",
    },
    tone: {
      surface: "bg-surface",
      muted: "bg-surface-muted",
      lavender: "bg-tint-lavender",
      mint: "bg-tint-mint",
      peach: "bg-tint-peach",
    },
    interactive: {
      true: "clay-motion hover:translate-y-(--motion-lift) hover:shadow-hover",
    },
  },
  defaultVariants: {
    size: "card",
    tone: "surface",
  },
});

type CardProps = ComponentProps<"div"> &
  VariantProps<typeof cardVariants> & {
    asChild?: boolean;
  };

/** A raised clay surface; `tile` is the smaller one used for facts and stats. */
function Card({ size, tone, interactive, asChild = false, className, ...props }: CardProps) {
  const Element = asChild ? Slot : "div";
  const classes = cn(cardVariants({ size, tone, interactive }), className);
  return <Element data-slot="card" className={classes} {...props} />;
}

function CardHeader({ className, ...props }: ComponentProps<"div">) {
  const classes = cn("flex items-start justify-between gap-4", className);
  return <div data-slot="card-header" className={classes} {...props} />;
}

function CardTitle(props: ComponentProps<"h2">) {
  return <Text data-slot="card-title" variant="heading" as="h2" {...props} />;
}

function CardDescription(props: ComponentProps<"p">) {
  return <Text data-slot="card-description" tone="muted" wrap="pretty" {...props} />;
}

function CardContent({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="card-content" className={cn("flex flex-col gap-6", className)} {...props} />
  );
}

function CardFooter({ className, ...props }: ComponentProps<"div">) {
  const classes = cn("flex items-center gap-3 pt-2", className);
  return <div data-slot="card-footer" className={classes} {...props} />;
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, cardVariants };
