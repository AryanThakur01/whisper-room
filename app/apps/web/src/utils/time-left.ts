const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/** "5 h 12 m" while an hour or more is left, then "4 m 52 s" (Stitch screens 04 and 05c). */
function timeLeft(ms: number): string {
  const left = Math.max(0, ms);
  const hours = Math.floor(left / HOUR);
  const minutes = Math.floor((left % HOUR) / MINUTE);
  const seconds = Math.floor((left % MINUTE) / SECOND);
  return hours > 0 ? `${hours} h ${minutes} m` : `${minutes} m ${seconds} s`;
}

/** The largest unit only, for tight spaces such as a chat list row: "18 h", "52 m", "under 1 m". */
function timeLeftShort(ms: number): string {
  const left = Math.max(0, ms);
  if (left >= HOUR) return `${Math.floor(left / HOUR)} h`;
  if (left >= MINUTE) return `${Math.floor(left / MINUTE)} m`;
  return "under 1 m";
}

export { timeLeft, timeLeftShort };
