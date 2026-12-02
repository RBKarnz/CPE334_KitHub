// Times are shown in the hardware room's time zone, for example "6 Nov 2026, 13:10" (contract F-02 5).
const DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Bangkok",
});

export const formatDateTime = (iso: string) => DATE_TIME.format(new Date(iso));

// With the weekday, for the due-date preview: "Fri 20 Nov 2026, 17:00" (contract F-03 4.3, #71).
const WEEKDAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Asia/Bangkok" });

/** The calendar day in Bangkok, as "2026-12-07", for counting whole days (F11-D9). */
const DAY = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Bangkok" });
const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Bangkok" });

/**
 * Days overdue (contract F-11 F11-D9): whole ICT calendar days from the due date to today.
 * On the due day itself: "Overdue since 17:00 today"; then "1 day overdue", "3 days overdue".
 */
export function daysOverdueText(dueAt: string, now: Date = new Date()): string {
  const days = Math.round((Date.parse(DAY.format(now)) - Date.parse(DAY.format(new Date(dueAt)))) / 86_400_000);
  if (days <= 0) return `Overdue since ${TIME.format(new Date(dueAt))} today`;
  return `${days} day${days === 1 ? "" : "s"} overdue`;
}

export const formatWeekdayDateTime = (iso: string) => `${WEEKDAY.format(new Date(iso))} ${formatDateTime(iso)}`;
