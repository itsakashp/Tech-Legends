import { siteUrl } from "@/lib/env";
import { latestLegendItems } from "@/lib/feed-queries";
import { buildRss } from "@/lib/feeds";

export const dynamic = "force-dynamic";

/** RSS feed of the newest legends. */
export async function GET() {
  const site = siteUrl();
  const xml = buildRss({
    title: "Tech Legends: new legends",
    link: site,
    self: `${site}/feed.xml`,
    description: "The newest pioneers of computing added to Tech Legends.",
    items: await latestLegendItems(),
  });
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900, s-maxage=900" },
  });
}
