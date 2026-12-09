/** RSS feeds and the embeddable "Born today" widget: pure builders, so they can be tested. */

export const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export type FeedItem = { title: string; link: string; guid: string; pubDate: Date; description: string; image?: string | null };

/** An RSS 2.0 document. Descriptions are plain text; an image, if any, is added as media:content. */
export function buildRss(feed: { title: string; link: string; self: string; description: string; items: FeedItem[] }) {
  const items = feed.items
    .map((item) =>
      [
        "    <item>",
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(item.link)}</link>`,
        `      <guid isPermaLink="false">${escapeXml(item.guid)}</guid>`,
        `      <pubDate>${item.pubDate.toUTCString()}</pubDate>`,
        `      <description>${escapeXml(item.description)}</description>`,
        ...(item.image ? [`      <media:content url="${escapeXml(item.image)}" medium="image" />`] : []),
        "    </item>",
      ].join("\n"),
    )
    .join("\n");
  const updated = feed.items[0]?.pubDate ?? new Date(0);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">',
    "  <channel>",
    `    <title>${escapeXml(feed.title)}</title>`,
    `    <link>${escapeXml(feed.link)}</link>`,
    `    <description>${escapeXml(feed.description)}</description>`,
    "    <language>en</language>",
    `    <lastBuildDate>${updated.toUTCString()}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(feed.self)}" rel="self" type="application/rss+xml" />`,
    items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

export type WidgetLegend = { name: string; slug: string; year: number; knownFor: string; image: string | null };
export type WidgetOptions = { theme: "auto" | "light" | "dark"; limit: number };

export function widgetOptions(params: URLSearchParams): WidgetOptions {
  const theme = params.get("theme");
  const limit = Number(params.get("limit"));
  return {
    theme: theme === "light" || theme === "dark" ? theme : "auto",
    limit: Number.isInteger(limit) && limit >= 1 && limit <= 6 ? limit : 3,
  };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * A self-contained page for an iframe. It renders the server's date, then a tiny script switches
 * to the visitor's own date using the three days of data it carries (enough for every time zone).
 */
export function widgetHtml(opts: {
  site: string;
  days: Record<string, WidgetLegend[]>;
  today: string;
  options: WidgetOptions;
}) {
  const { site, days, today, options } = opts;
  const [month, day] = today.split("-").map(Number);
  const item = (l: WidgetLegend) =>
    `<li><a href="${escapeXml(`${site}/legends/${l.slug}`)}" target="_blank" rel="noopener">` +
    (l.image ? `<img src="${escapeXml(l.image)}" alt="" width="44" height="44" loading="lazy">` : `<span class="ph">${escapeXml(l.name[0] ?? "?")}</span>`) +
    `<span class="t"><b>${escapeXml(l.name)}</b><small>Born ${l.year}${l.knownFor ? ` · ${escapeXml(l.knownFor)}` : ""}</small></span></a></li>`;
  const list = (days[today] ?? []).slice(0, options.limit);
  const data = JSON.stringify({ days, limit: options.limit, months: MONTHS, site }).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Born on this day · Tech Legends</title>
<style>
:root{--bg:#0e0f17;--fg:#e8e9f3;--muted:#9aa0b4;--line:rgba(255,255,255,.1);--accent:#b8f97a;--hover:rgba(255,255,255,.05)}
.light{--bg:#fff;--fg:#0d0e16;--muted:#545a6f;--line:rgba(13,14,22,.1);--accent:#3f7d0e;--hover:rgba(13,14,22,.04)}
@media (prefers-color-scheme:light){.auto{--bg:#fff;--fg:#0d0e16;--muted:#545a6f;--line:rgba(13,14,22,.1);--accent:#3f7d0e;--hover:rgba(13,14,22,.04)}}
*{box-sizing:border-box}html,body{margin:0;background:transparent}
body{font:14px/1.4 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--fg)}
.w{background:var(--bg);border:1px solid var(--line);border-radius:18px;padding:14px 14px 10px}
.k{font:600 10px/1 ui-monospace,monospace;letter-spacing:.2em;text-transform:uppercase;color:var(--accent)}
h1{font-size:18px;margin:6px 0 8px}
ul{list-style:none;margin:0;padding:0}
a{color:inherit;text-decoration:none}
li a{display:flex;gap:10px;align-items:center;padding:7px;border-radius:12px}
li a:hover{background:var(--hover)}
img,.ph{width:44px;height:44px;border-radius:50%;object-fit:cover;flex:none;background:var(--line)}
.ph{display:grid;place-items:center;font-weight:700;color:var(--muted)}
.t{min-width:0;display:flex;flex-direction:column}
.t b{font-weight:600}.t small{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.e{color:var(--muted);margin:6px 0 10px}
.m{display:inline-block;margin-top:6px;font-size:12px;color:var(--muted)}.m:hover{color:var(--fg)}
</style></head>
<body class="${options.theme}"><div class="w">
<div class="k">Born on this day</div>
<h1 id="d">${day} ${MONTHS[month! - 1]}</h1>
<ul id="l">${list.map(item).join("")}</ul>
<p class="e" id="e"${list.length ? " hidden" : ""}>No legends were born today. See who's coming up.</p>
<a class="m" id="m" href="${escapeXml(`${site}/born`)}" target="_blank" rel="noopener">More on Tech Legends →</a>
</div>
<script type="application/json" id="data">${data}</script>
<script>
(function(){
  var c=JSON.parse(document.getElementById("data").textContent),n=new Date(),k=(n.getMonth()+1)+"-"+n.getDate(),l=c.days[k];
  if(!l)return;
  function e(s){return String(s).replace(/[&<>"']/g,function(x){return"&#"+x.charCodeAt(0)+";"})}
  document.getElementById("d").textContent=n.getDate()+" "+c.months[n.getMonth()];
  document.getElementById("l").innerHTML=l.slice(0,c.limit).map(function(p){
    return '<li><a href="'+e(c.site+"/legends/"+p.slug)+'" target="_blank" rel="noopener">'+(p.image?'<img src="'+e(p.image)+'" alt="" width="44" height="44">':'<span class="ph">'+e(p.name.charAt(0))+'</span>')+'<span class="t"><b>'+e(p.name)+"</b><small>Born "+p.year+(p.knownFor?" · "+e(p.knownFor):"")+"</small></span></a></li>";
  }).join("");
  document.getElementById("e").hidden=l.length>0;
})();
</script>
</body></html>`;
}
