import { describe, expect, it } from "vitest";
import { breadcrumbList, itemList, jsonLdText } from "@/lib/structured-data";

describe("structured data", () => {
  it("builds breadcrumbs starting from the home page", () => {
    expect(breadcrumbList("https://x.test", [{ name: "Fields", path: "/fields" }, { name: "Hardware", path: "/fields/hardware" }])).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://x.test/" },
        { "@type": "ListItem", position: 2, name: "Fields", item: "https://x.test/fields" },
        { "@type": "ListItem", position: 3, name: "Hardware", item: "https://x.test/fields/hardware" },
      ],
    });
  });

  it("builds ordered lists with absolute URLs", () => {
    const list = itemList("https://x.test", { name: "AI", path: "/fields/ai", items: [{ name: "Ada", path: "/legends/ada" }] });
    expect(list).toMatchObject({ "@type": "ItemList", url: "https://x.test/fields/ai", numberOfItems: 1 });
    expect(list.itemListElement).toEqual([{ "@type": "ListItem", position: 1, name: "Ada", url: "https://x.test/legends/ada" }]);
    expect(list).not.toHaveProperty("description");
  });

  it("escapes text that could close the script tag", () => {
    expect(jsonLdText({ name: "</script><b>" })).toBe('{"name":"\\u003c/script>\\u003cb>"}');
  });
});
