import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

/**
 * Robots rules match by prefix, so form pages that share a parent with public pages are anchored
 * with `$` (and `?` for query strings). Otherwise `/legends/new` would also block a legend such as
 * `/legends/newton`, and an `/edit` rule would catch `/legends/edith-clarke` or `/u/edith`.
 */
export const DISALLOW = [
  "/api/",
  "/admin/",
  "/settings",
  "/reset-password/",
  "/auth/",
  "/legends/new$",
  "/legends/new?",
  "/legends/*/edit$",
  "/legends/*/edit?",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: DISALLOW },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
