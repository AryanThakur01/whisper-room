import type { ReactNode } from "react";

/** One centred column inside the app shell, for start, join and dead-end screens. */
function StageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 px-5 py-10 text-center">
      {children}
    </div>
  );
}

export { StageLayout };
