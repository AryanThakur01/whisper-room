import type { ReactNode } from "react";
import { AppHeader } from "./app-header";
import { PageBackdrop } from "./page-backdrop";

type SplitLayoutProps = {
  aside: ReactNode;
  children: ReactNode;
};

/** The shared screen frame: header, then context on the left and the action card on the right. */
function SplitLayout({ aside, children }: SplitLayoutProps) {
  const grid =
    "mx-auto grid w-full max-w-7xl flex-1 items-center gap-12 px-4 pb-12 sm:px-8 lg:grid-cols-12";
  return (
    <div className="flex min-h-screen flex-col">
      <PageBackdrop />
      <AppHeader />
      <main className={grid}>
        <div className="lg:col-span-7">{aside}</div>
        <div className="lg:col-span-5">{children}</div>
      </main>
    </div>
  );
}

export { SplitLayout };
