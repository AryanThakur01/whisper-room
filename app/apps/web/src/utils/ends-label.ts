const DAY = 24 * 60 * 60 * 1000;

/** "Ends today, 8:34 PM" or "Ends tomorrow, 8:34 AM"; chats last at most a day. */
function endsLabel(expiresAt: number, now: number, locale?: string): string {
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(
    expiresAt,
  );
  const sameDay = new Date(expiresAt).toDateString() === new Date(now).toDateString();
  const nextDay = new Date(expiresAt).toDateString() === new Date(now + DAY).toDateString();
  const day = sameDay
    ? "today"
    : nextDay
      ? "tomorrow"
      : new Intl.DateTimeFormat(locale, { weekday: "long" }).format(expiresAt);
  return `Ends ${day}, ${time}`;
}

export { endsLabel };
