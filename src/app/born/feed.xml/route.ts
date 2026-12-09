import { siteUrl } from "@/lib/env";
import { birthdayItems } from "@/lib/feed-queries";
import { buildRss } from "@/lib/feeds";

export const dynamic = "force-dynamic";

/** RSS feed with an item for each day a tech legend was born, over the past week. */
export async function GET() {
  const site = siteUrl();
  const xml = buildRss({
    title: "Tech Legends: born on this day",
    link: `${site}/born`,
    self: `${site}/born/feed.xml`,
    description: "Which pioneers of computing were born on each day, delivered daily.",
    items: await birthdayItems(),
  });
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=1800, s-maxage=1800" },
  });
}
