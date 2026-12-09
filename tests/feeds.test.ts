import { describe, expect, it } from "vitest";
import { buildRss, escapeXml, widgetHtml, widgetOptions } from "@/lib/feeds";

describe("RSS", () => {
  const xml = buildRss({
    title: "Tech Legends: new legends",
    link: "https://x.test",
    self: "https://x.test/feed.xml",
    description: "New legends",
    items: [
      {
        title: "Ada & Charles <test>",
        link: "https://x.test/legends/ada-lovelace",
        guid: "https://x.test/legends/ada-lovelace",
        pubDate: new Date("2026-12-09T00:00:00Z"),
        description: 'She wrote "Note G".',
        image: "https://res.cloudinary.com/x/image/upload/a.jpg",
      },
    ],
  });

  it("escapes text and includes the channel essentials", () => {
    expect(xml).toContain("<title>Ada &amp; Charles &lt;test&gt;</title>");
    expect(xml).toContain("<description>She wrote &quot;Note G&quot;.</description>");
    expect(xml).toContain('<atom:link href="https://x.test/feed.xml" rel="self" type="application/rss+xml" />');
    expect(xml).toContain("<pubDate>Wed, 09 Dec 2026 00:00:00 GMT</pubDate>");
    expect(xml).toContain('<media:content url="https://res.cloudinary.com/x/image/upload/a.jpg" medium="image" />');
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
  });

  it("escapes every special character", () => {
    expect(escapeXml(`<a href="x">Tom's & Jerry's</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;Tom&#39;s &amp; Jerry&#39;s&lt;/a&gt;");
  });
});

describe("widget", () => {
  it("reads options with safe defaults", () => {
    expect(widgetOptions(new URLSearchParams("theme=light&limit=5"))).toEqual({ theme: "light", limit: 5 });
    expect(widgetOptions(new URLSearchParams("theme=pink&limit=99"))).toEqual({ theme: "auto", limit: 3 });
  });

  const legend = { name: "Grace <Hopper>", slug: "grace-hopper", year: 1906, knownFor: "COBOL", image: null };

  it("renders today's legends, escaped, and carries data for the visitor's own date", () => {
    const html = widgetHtml({
      site: "https://x.test",
      days: { "12-8": [], "12-9": [legend], "12-10": [] },
      today: "12-9",
      options: { theme: "dark", limit: 3 },
    });
    expect(html).toContain('<body class="dark">');
    expect(html).toContain("<h1 id=\"d\">9 December</h1>");
    expect(html).toContain("<b>Grace &lt;Hopper&gt;</b>");
    expect(html).toContain('href="https://x.test/legends/grace-hopper" target="_blank" rel="noopener"');
    expect(html).toContain('<p class="e" id="e" hidden>');
    // The embedded JSON can't close the script tag early.
    expect(html).not.toContain("Grace <Hopper>");
  });

  it("says so when nobody was born that day", () => {
    const html = widgetHtml({ site: "https://x.test", days: { "1-1": [] }, today: "1-1", options: { theme: "auto", limit: 3 } });
    expect(html).toContain('<p class="e" id="e">No legends were born today');
  });
});
