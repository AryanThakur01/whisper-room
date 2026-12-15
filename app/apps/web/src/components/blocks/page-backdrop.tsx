import { cn } from "@/lib/cn";

const BLOBS = [
  "-top-24 -left-24 size-96 bg-blob-1",
  "-right-16 -bottom-24 size-[420px] bg-blob-2",
  "top-1/2 -right-28 size-72 bg-blob-3",
];

/** Soft pastel blobs behind the page; themes without blobs set their colours to transparent. */
function PageBackdrop({ className }: { className?: string }) {
  const classes = cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden", className);
  return (
    <div data-slot="page-backdrop" aria-hidden="true" className={classes}>
      {BLOBS.map((blob) => (
        <div key={blob} className={cn("absolute rounded-full opacity-60 blur-3xl", blob)} />
      ))}
    </div>
  );
}

export { PageBackdrop };
