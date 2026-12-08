import { describe, expect, it } from "vitest";
import {
  anniversaryYears,
  birthdayCalendar,
  bornOn,
  upcomingBirthdays,
  daysUntil,
  formatMonthDay,
  monthDayOf,
  monthDaySlug,
  parseMonthDaySlug,
  shiftMonthDay,
} from "@/lib/birthdays";

describe("birthday calendar helpers", () => {
  it("round-trips URL slugs", () => {
    expect(monthDaySlug({ month: 12, day: 9 })).toBe("december-9");
    expect(parseMonthDaySlug("december-9")).toEqual({ month: 12, day: 9 });
    expect(parseMonthDaySlug("February-29")).toEqual({ month: 2, day: 29 });
  });

  it("rejects impossible or malformed dates", () => {
    expect(parseMonthDaySlug("february-30")).toBeNull();
    expect(parseMonthDaySlug("april-31")).toBeNull();
    expect(parseMonthDaySlug("smarch-1")).toBeNull();
    expect(parseMonthDaySlug("december-0")).toBeNull();
    expect(parseMonthDaySlug("december9")).toBeNull();
  });

  it("formats and reads dates in UTC", () => {
    expect(formatMonthDay({ month: 12, day: 9 })).toBe("9 December");
    expect(monthDayOf(new Date("1906-12-09T00:00:00Z"))).toEqual({ month: 12, day: 9 });
  });

  it("moves between days across month and year boundaries", () => {
    expect(shiftMonthDay({ month: 12, day: 31 }, 1)).toEqual({ month: 1, day: 1 });
    expect(shiftMonthDay({ month: 1, day: 1 }, -1)).toEqual({ month: 12, day: 31 });
    expect(shiftMonthDay({ month: 2, day: 28 }, 1)).toEqual({ month: 2, day: 29 });
    expect(shiftMonthDay({ month: 2, day: 29 }, 1)).toEqual({ month: 3, day: 1 });
  });

  it("counts days until the next occurrence", () => {
    expect(daysUntil({ month: 12, day: 9 }, { month: 12, day: 10 })).toBe(1);
    expect(daysUntil({ month: 12, day: 9 }, { month: 12, day: 9 })).toBe(0);
    expect(daysUntil({ month: 12, day: 31 }, { month: 1, day: 1 })).toBe(1);
  });

  it("computes birthday anniversaries", () => {
    expect(anniversaryYears("1906-12-09T00:00:00.000Z", 2026)).toBe(120);
  });

  it("finds birthdays, upcoming ones and the calendar", () => {
    const legends = [
      { name: "Grace Hopper", born: "1906-12-09T00:00:00.000Z" },
      { name: "Ada Lovelace", born: "1815-12-10T00:00:00.000Z" },
      { name: "Charles Babbage", born: "1791-12-26T00:00:00.000Z" },
      { name: "Linus Torvalds", born: "1969-12-28T00:00:00.000Z" },
      { name: "John von Neumann", born: "1903-12-28T00:00:00.000Z" },
      { name: "Unknown", born: null },
    ];
    const dec9 = { month: 12, day: 9 };
    expect(bornOn(legends, dec9).map((l) => l.name)).toEqual(["Grace Hopper"]);
    expect(upcomingBirthdays(legends, dec9, 2).map((u) => [u.legend.name, u.daysAhead])).toEqual([
      ["Ada Lovelace", 1],
      ["Charles Babbage", 17],
    ]);
    expect(birthdayCalendar(legends).find((d) => d.day === 28)).toEqual({ month: 12, day: 28, count: 2 });
  });
});
