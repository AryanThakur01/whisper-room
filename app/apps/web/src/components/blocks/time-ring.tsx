// A circle of radius 32 inside an 80 by 80 box; its outline is this long.
const CIRCUMFERENCE = 2 * Math.PI * 32;

/** How much of a chat's lifetime is left, as a ring that empties. */
function TimeRing({ shareLeft, className }: { shareLeft: number; className?: string }) {
  const share = Math.min(1, Math.max(0, shareLeft));
  const percent = Math.round(share * 100);
  return (
    <svg
      viewBox="0 0 80 80"
      role="img"
      aria-label={`${percent}% of the chat's time left`}
      className={className}
    >
      <circle cx="40" cy="40" r="32" fill="none" strokeWidth="8" className="stroke-surface-muted" />
      <circle
        cx="40"
        cy="40"
        r="32"
        fill="none"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${share * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
        transform="rotate(-90 40 40)"
        className="stroke-accent"
      />
    </svg>
  );
}

export { TimeRing };
