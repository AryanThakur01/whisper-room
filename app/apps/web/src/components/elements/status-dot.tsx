import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

type Status = "online" | "offline";

const statusClass: Record<Status, string> = {
  online: "bg-online",
  offline: "bg-offline",
};

type StatusDotProps = ComponentProps<"span"> & {
  status: Status;
};

/** A presence dot; pair it with a text label so colour is never the only signal. */
function StatusDot({ status, className, ...props }: StatusDotProps) {
  const classes = cn("inline-block size-2.5 shrink-0 rounded-full", statusClass[status], className);
  return <span data-slot="status-dot" aria-hidden="true" className={classes} {...props} />;
}

export { StatusDot, type Status };
