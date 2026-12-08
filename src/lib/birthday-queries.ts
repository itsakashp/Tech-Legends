import "server-only";
import { birthdayCalendar, bornOn, upcomingBirthdays, type MonthDay } from "@/lib/birthdays";
import { getTimeline } from "@/lib/queries";
import type { LegendCardData } from "@/lib/types";

export type UpcomingBirthday = { legend: LegendCardData; on: MonthDay; daysAhead: number };

export const getBornOn = async (md: MonthDay) => bornOn(await getTimeline(), md);

export const getUpcomingBirthdays = async (from: MonthDay, limit = 4): Promise<UpcomingBirthday[]> =>
  upcomingBirthdays(await getTimeline(), from, limit);

export const getBirthdayCalendar = async () => birthdayCalendar(await getTimeline());
