/** schema.org builders for search engines: breadcrumbs and ordered lists of pages. */

export type Crumb = { name: string; path: string };

export function breadcrumbList(site: string, crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...crumbs].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${site}${c.path}`,
    })),
  };
}

export function itemList(site: string, list: { name: string; path: string; description?: string; items: Crumb[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: list.name,
    ...(list.description ? { description: list.description } : {}),
    url: `${site}${list.path}`,
    numberOfItems: list.items.length,
    itemListElement: list.items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, url: `${site}${item.path}` })),
  };
}

/** JSON for a `<script type="application/ld+json">`, with `<` escaped so text can't close the tag. */
export const jsonLdText = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
