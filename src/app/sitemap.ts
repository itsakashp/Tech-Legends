import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { getTimeline } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const legends = await getTimeline();
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/legends`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/timeline`, changeFrequency: "weekly", priority: 0.7 },
    ...legends.map((l) => ({ url: `${base}/legends/${l.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
