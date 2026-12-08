/** Calendar helpers for "Born on this day". Dates are compared in UTC, the same way birth dates are stored. */
export const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
] as const;

export type MonthDay = { month: number; day: number };

/** Day counts in a leap year, so 29 February is a valid birthday. */
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const monthDayOf = (date: Date): MonthDay => ({ month: date.getUTCMonth() + 1, day: date.getUTCDate() });

export const monthDaySlug = ({ month, day }: MonthDay) => `${MONTHS[month - 1]}-${day}`;

export function parseMonthDaySlug(slug: string): MonthDay | null {
  const m = /^([a-z]+)-(\d{1,2})$/.exec(slug.toLowerCase());
  if (!m) return null;
  const month = MONTHS.indexOf(m[1] as (typeof MONTHS)[number]) + 1;
  const day = Number(m[2]);
  if (month < 1 || day < 1 || day > DAYS_IN_MONTH[month - 1]!) return null;
  return { month, day };
}

export const formatMonthDay = ({ month, day }: MonthDay) =>
  `${day} ${MONTHS[month - 1]!.charAt(0).toUpperCase()}${MONTHS[month - 1]!.slice(1)}`;

/** Position of a day within a (leap) year, 0–365. */
const ordinal = ({ month, day }: MonthDay) => DAYS_IN_MONTH.slice(0, month - 1).reduce((a, b) => a + b, 0) + day - 1;

/** Shifts a calendar day forwards or backwards, wrapping around the year. */
export function shiftMonthDay(md: MonthDay, delta: number): MonthDay {
  let n = (((ordinal(md) + delta) % 366) + 366) % 366;
  let month = 0;
  while (n >= DAYS_IN_MONTH[month]!) n -= DAYS_IN_MONTH[month++]!;
  return { month: month + 1, day: n + 1 };
}

/** Days from `from` until the next occurrence of `to` (0 = same day). */
export const daysUntil = (from: MonthDay, to: MonthDay) => (((ordinal(to) - ordinal(from)) % 366) + 366) % 366;

export const sameMonthDay = (a: MonthDay, b: MonthDay) => a.month === b.month && a.day === b.day;

/** "120 years ago today" style anniversary for a birth date (ISO) on a given year. */
export function anniversaryYears(bornIso: string, onYear: number): number {
  return onYear - new Date(bornIso).getUTCFullYear();
}

type Dated = { born: string | null; name: string };

/** Legends born on the given calendar day. */
export function bornOn<T extends Dated>(legends: T[], md: MonthDay): T[] {
  return legends.filter((l) => l.born !== null && sameMonthDay(monthDayOf(new Date(l.born)), md));
}

/** The next birthdays after `from` (excluding it), nearest first. */
export function upcomingBirthdays<T extends Dated>(legends: T[], from: MonthDay, limit = 4) {
  return legends
    .filter((l) => l.born !== null)
    .map((legend) => {
      const on = monthDayOf(new Date(legend.born!));
      return { legend, on, daysAhead: daysUntil(from, on) };
    })
    .filter((x) => x.daysAhead > 0)
    .sort((a, b) => a.daysAhead - b.daysAhead || a.legend.name.localeCompare(b.legend.name))
    .slice(0, limit);
}

/** Every calendar day with at least one birthday, with how many. */
export function birthdayCalendar(legends: Dated[]): (MonthDay & { count: number })[] {
  const counts = new Map<string, MonthDay & { count: number }>();
  for (const l of legends) {
    if (!l.born) continue;
    const md = monthDayOf(new Date(l.born));
    const key = `${md.month}-${md.day}`;
    const entry = counts.get(key) ?? { ...md, count: 0 };
    entry.count++;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => a.month - b.month || a.day - b.day);
}

/** The visitor's local calendar day (birthdays follow the reader's own date, not the server's). */
export const localMonthDay = (now = new Date()): MonthDay => ({ month: now.getMonth() + 1, day: now.getDate() });
