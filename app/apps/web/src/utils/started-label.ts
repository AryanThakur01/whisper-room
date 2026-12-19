/** "Started 2:14 PM" for today, "Started Fri 2:14 PM" for an earlier day; chats last at most a day. */
function startedLabel(startedAt: number | undefined, now: number, locale?: string): string {
  if (startedAt === undefined) return "Started earlier";
  const sameDay = new Date(startedAt).toDateString() === new Date(now).toDateString();
  const time = { hour: "numeric", minute: "2-digit" } as const;
  const format = sameDay ? time : { ...time, weekday: "short" as const };
  return `Started ${new Intl.DateTimeFormat(locale, format).format(startedAt)}`;
}

export { startedLabel };
