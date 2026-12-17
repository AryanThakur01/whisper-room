import type { ReactNode } from "react";
import { AppHeader } from "./app-header";
import { PageBackdrop } from "./page-backdrop";

/** The shared screen frame: header, then one centred column, the same on phones and desktops. */
function StageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <PageBackdrop />
      <AppHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 px-5 pb-12 text-center">
        {children}
      </main>
    </div>
  );
}

export { StageLayout };
