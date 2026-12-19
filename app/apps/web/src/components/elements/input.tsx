import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

/** A sunken clay text field; `aria-invalid` turns its focus ring to danger. */
function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  const classes = cn(
    "focus-ring h-10 w-full rounded-control bg-surface-muted px-3.5 text-body text-ink shadow-sunken",
    "placeholder:text-ink-muted disabled:cursor-not-allowed disabled:text-ink-disabled",
    "aria-invalid:outline-2 aria-invalid:outline-danger aria-invalid:focus-visible:outline-danger",
    className,
  );
  return <input data-slot="input" type={type} className={classes} {...props} />;
}

export { Input };
