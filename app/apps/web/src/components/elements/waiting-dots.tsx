import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

const DOT_DELAYS = ["0ms", "160ms", "320ms"];

type WaitingDotsProps = ComponentProps<"span"> & {
  label?: string;
};

/** Three softly bouncing dots for "waiting for the other person". */
function WaitingDots({ label = "Waiting", className, ...props }: WaitingDotsProps) {
  return (
    <span
      data-slot="waiting-dots"
      role="status"
      className={cn("inline-flex gap-1.5", className)}
      {...props}
    >
      <span className="sr-only">{label}</span>
      {DOT_DELAYS.map((delay) => (
        <span
          key={delay}
          aria-hidden="true"
          style={{ animationDelay: delay }}
          className="size-2.5 animate-bounce-dot rounded-full bg-accent shadow-raised-xs motion-reduce:animate-none"
        />
      ))}
    </span>
  );
}

export { WaitingDots };
