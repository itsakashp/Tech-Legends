import type { MetadataRoute } from "next";
import { getBirthdayCalendar } from "@/lib/birthday-queries";
import { listCollections } from "@/lib/collection-queries";
import { monthDaySlug } from "@/lib/birthdays";
import { getFieldSummaries } from "@/lib/field-queries";
import { MILESTONES } from "@/lib/milestones";
import { siteUrl } from "@/lib/env";
import { getTimeline } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [legends, birthdays, collections, fields] = await Promise.all([
    getTimeline(),
    getBirthdayCalendar(),
    listCollections(),
    getFieldSummaries(),
  ]);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/play`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/play/quotes`, changeFrequency: "daily", priority: 0.5 },
    { url: `${base}/play/order`, changeFrequency: "daily", priority: 0.5 },
    { url: `${base}/legends`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/contributors`, changeFrequency: "daily", priority: 0.5 },
    { url: `${base}/help-wanted`, changeFrequency: "daily", priority: 0.4 },
    { url: `${base}/timeline`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/map`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/milestones`, changeFrequency: "monthly", priority: 0.6 },
    ...MILESTONES.map((m) => ({ url: `${base}/milestones/${m.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${base}/fields`, changeFrequency: "weekly", priority: 0.7 },
    ...fields.filter((f) => f.count > 0).map((f) => ({ url: `${base}/fields/${f.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${base}/widgets`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/connections`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/collections`, changeFrequency: "weekly", priority: 0.7 },
    ...collections.map((c) => ({ url: `${base}/collections/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${base}/compare`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/degrees`, changeFrequency: "weekly", priority: 0.5 },
    ...legends.map((l) => ({ url: `${base}/legends/${l.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...birthdays.map((d) => ({ url: `${base}/born/${monthDaySlug(d)}`, changeFrequency: "yearly" as const, priority: 0.5 })),
  ];
}
