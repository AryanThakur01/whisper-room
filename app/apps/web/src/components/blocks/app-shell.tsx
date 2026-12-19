import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type AppShellProps = {
  navbar: ReactNode;
  /** False where the page has its own header on a phone (an open chat, with its back arrow). */
  navbarOnPhone?: boolean;
  /** Your chats: a column on desktop; on a phone only where the page asks for it. */
  sidebar?: ReactNode;
  sidebarOnPhone?: boolean;
  /** False where a phone shows only the chats (the chat list as its own screen). */
  mainOnPhone?: boolean;
  /** The open chat's details: a right-hand column on wide screens only. */
  details?: ReactNode;
  children: ReactNode;
};

/** The app frame: navbar on top; on desktop chats, main and details side by side, on a phone one column. */
function AppShell({
  navbar,
  navbarOnPhone = true,
  sidebar,
  sidebarOnPhone = false,
  mainOnPhone = true,
  details,
  children,
}: AppShellProps) {
  return (
    <div className="flex h-svh flex-col bg-canvas">
      <div className={navbarOnPhone ? "contents" : "hidden lg:contents"}>{navbar}</div>
      <div className="flex min-h-0 flex-1 flex-col overflow-auto lg:flex-row lg:gap-4 lg:overflow-hidden lg:p-4">
        {sidebar && (
          <aside
            aria-label="Your chats"
            className={cn(
              "flex-col p-3 lg:flex lg:w-75 lg:flex-none lg:shrink-0 lg:overflow-auto lg:p-0",
              mainOnPhone ? "shrink-0" : "min-h-0 flex-1",
              sidebarOnPhone ? "flex" : "hidden",
            )}
          >
            {sidebar}
          </aside>
        )}
        <main
          className={cn(
            "min-h-0 min-w-0 flex-1 flex-col lg:flex lg:overflow-auto",
            mainOnPhone ? "flex" : "hidden",
          )}
        >
          {children}
        </main>
        {details && (
          <aside
            aria-label="Chat details"
            className="hidden w-73 shrink-0 flex-col gap-4 overflow-auto xl:flex"
          >
            {details}
          </aside>
        )}
      </div>
    </div>
  );
}

export { AppShell };
