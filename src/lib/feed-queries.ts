import "server-only";
import type { Types } from "mongoose";
import { bornOn, formatMonthDay, monthDayOf, monthDaySlug, shiftMonthDay, type MonthDay } from "@/lib/birthdays";
import { dbConnect } from "@/lib/db";
import { siteUrl } from "@/lib/env";
import type { FeedItem, WidgetLegend } from "@/lib/feeds";
import { excerpt } from "@/lib/format";
import { portrait, withTransform } from "@/lib/images/url";
import { getTimeline } from "@/lib/queries";
import { Legend } from "@/models/Legend";

/** Square, small portrait for feeds and the widget; absolute so it works off-site. */
function thumb(url: string | null | undefined, size: number) {
  if (!url) return null;
  const src = withTransform(portrait(url, "1:1"), `w_${size},f_auto,q_auto`);
  return src.startsWith("http") ? src : `${siteUrl()}${src}`;
}

/** The newest legends, for /feed.xml. */
export async function latestLegendItems(limit = 30): Promise<FeedItem[]> {
  await dbConnect();
  const rows = await Legend.find({})
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .select("name slug knownFor about images createdAt")
    .lean<
      { _id: Types.ObjectId; name: string; slug?: string; knownFor?: string; about?: string; images?: { url: string }[]; createdAt?: Date }[]
    >();
  const site = siteUrl();
  return rows.map((l) => {
    const link = `${site}/legends/${l.slug || String(l._id)}`;
    return {
      title: l.knownFor ? `${l.name}: ${l.knownFor}` : l.name,
      link,
      guid: link,
      pubDate: l.createdAt ?? l._id.getTimestamp(),
      description: excerpt(l.about ?? "", 400),
      image: thumb(l.images?.[0]?.url, 600),
    };
  });
}

/** One item per recent day that has birthdays, newest first, for /born/feed.xml. */
export async function birthdayItems(now = new Date(), daysBack = 7): Promise<FeedItem[]> {
  const timeline = await getTimeline();
  const site = siteUrl();
  const items: FeedItem[] = [];
  for (let i = 0; i < daysBack; i++) {
    const md: MonthDay = shiftMonthDay(monthDayOf(now), -i);
    const legends = bornOn(timeline, md);
    if (legends.length === 0) continue;
    const date = new Date(Date.UTC(now.getUTCFullYear(), md.month - 1, md.day));
    if (date > now) date.setUTCFullYear(date.getUTCFullYear() - 1);
    const label = formatMonthDay(md);
    const link = `${site}/born/${monthDaySlug(md)}`;
    items.push({
      title: `Born on ${label}: ${legends.map((l) => l.name).join(", ")}`,
      link,
      // A new guid each year so readers show the day again next year.
      guid: `${link}#${date.getUTCFullYear()}`,
      pubDate: date,
      description: legends
        .map((l) => `${l.name} (born ${new Date(l.born!).getUTCFullYear()})${l.knownFor ? `: ${l.knownFor}` : ""}`)
        .join(". "),
      image: thumb(legends[0]!.image, 600),
    });
  }
  return items;
}

/** Birthdays for the UTC day before, of and after `now`, keyed "M-D", for the widget. */
export async function widgetDays(now = new Date()) {
  const timeline = await getTimeline();
  const today = monthDayOf(now);
  const days: Record<string, WidgetLegend[]> = {};
  for (const delta of [-1, 0, 1]) {
    const md = shiftMonthDay(today, delta);
    days[`${md.month}-${md.day}`] = bornOn(timeline, md).map((l) => ({
      name: l.name,
      slug: l.slug,
      year: new Date(l.born!).getUTCFullYear(),
      knownFor: l.knownFor,
      image: thumb(l.image, 88),
    }));
  }
  return { days, today: `${today.month}-${today.day}` };
}
