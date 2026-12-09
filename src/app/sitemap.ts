import type { MetadataRoute } from "next";
import { getBirthdayCalendar } from "@/lib/birthday-queries";
import { monthDaySlug } from "@/lib/birthdays";
import { siteUrl } from "@/lib/env";
import { getTimeline } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [legends, birthdays] = await Promise.all([getTimeline(), getBirthdayCalendar()]);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/play`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/legends`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/contributors`, changeFrequency: "daily", priority: 0.5 },
    { url: `${base}/timeline`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/connections`, changeFrequency: "weekly", priority: 0.7 },
    ...legends.map((l) => ({ url: `${base}/legends/${l.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...birthdays.map((d) => ({ url: `${base}/born/${monthDaySlug(d)}`, changeFrequency: "yearly" as const, priority: 0.5 })),
  ];
}
