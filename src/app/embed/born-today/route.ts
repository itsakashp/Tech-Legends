import { siteUrl } from "@/lib/env";
import { widgetDays } from "@/lib/feed-queries";
import { widgetHtml, widgetOptions } from "@/lib/feeds";

export const dynamic = "force-dynamic";

/** The embeddable "Born on this day" card. Framing by any site is allowed for /embed/ (see next.config.ts). */
export async function GET(req: Request) {
  const { days, today } = await widgetDays();
  const html = widgetHtml({ site: siteUrl(), days, today, options: widgetOptions(new URL(req.url).searchParams) });
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=1800, s-maxage=1800" },
  });
}
