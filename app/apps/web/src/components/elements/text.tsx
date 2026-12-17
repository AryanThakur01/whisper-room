import type { ComponentProps, ElementType } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const textVariants = cva("", {
  variants: {
    variant: {
      hero: "text-hero-sm md:text-hero",
      display: "text-display-sm md:text-display",
      headline: "text-headline-sm md:text-headline",
      heading: "text-heading",
      title: "text-title",
      "body-lg": "text-body-lg",
      body: "text-body",
      "body-sm": "text-body-sm",
      "label-lg": "text-label-lg",
      label: "text-label",
      "label-sm": "text-label-sm",
      code: "font-mono text-code",
      "code-sm": "font-mono text-code-sm",
      inherit: "",
    },
    tone: {
      default: "text-ink",
      muted: "text-ink-muted",
      disabled: "text-ink-disabled",
      accent: "text-accent",
      danger: "text-danger",
      "on-accent": "text-on-accent",
      inherit: "",
    },
    align: {
      start: "text-start",
      center: "text-center",
      end: "text-end",
    },
    wrap: {
      balance: "text-balance",
      pretty: "text-pretty",
      nowrap: "whitespace-nowrap",
    },
    numeric: {
      true: "tabular-nums",
    },
  },
  defaultVariants: {
    variant: "body",
    tone: "default",
  },
});

type TextVariant = NonNullable<VariantProps<typeof textVariants>["variant"]>;

const defaultElement: Record<TextVariant, ElementType> = {
  hero: "h1",
  display: "h1",
  headline: "h2",
  heading: "h3",
  title: "h4",
  "body-lg": "p",
  body: "p",
  "body-sm": "p",
  "label-lg": "span",
  label: "span",
  "label-sm": "span",
  code: "code",
  "code-sm": "code",
  inherit: "span",
};

type TextProps = ComponentProps<"p"> &
  VariantProps<typeof textVariants> & {
    as?: ElementType;
    asChild?: boolean;
  };

/** Every piece of text in the app; `as` swaps the element, `asChild` styles the child instead. */
function Text({
  as,
  asChild,
  variant,
  tone,
  align,
  wrap,
  numeric,
  className,
  ...props
}: TextProps) {
  const Element = asChild ? Slot : (as ?? defaultElement[variant ?? "body"]);
  const classes = cn(textVariants({ variant, tone, align, wrap, numeric }), className);
  return <Element data-slot="text" className={classes} {...props} />;
}

export { Text, textVariants, type TextProps, type TextVariant };
