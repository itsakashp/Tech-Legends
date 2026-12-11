import { describe, expect, it } from "vitest";
import robots, { DISALLOW } from "@/app/robots";

/** Google's matching: `*` is any run of characters, `$` anchors the end, the longest rule wins and Allow wins ties. */
function allowed(path: string) {
  const rules = [{ allow: true, pattern: "/" }, ...DISALLOW.map((pattern) => ({ allow: false, pattern }))];
  const toRegExp = (p: string) => new RegExp(`^${p.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}`);
  const matches = rules.filter((r) => toRegExp(r.pattern).test(path));
  matches.sort((a, b) => b.pattern.length - a.pattern.length || Number(b.allow) - Number(a.allow));
  return matches[0]?.allow ?? true;
}

describe("robots.txt", () => {
  it("lists the rules and the sitemap", () => {
    const result = robots();
    expect(result.rules).toEqual({ userAgent: "*", allow: "/", disallow: DISALLOW });
    expect(result.sitemap).toMatch(/\/sitemap\.xml$/);
  });

  it.each([
    "/api/search?q=ada",
    "/admin/suggestions",
    "/admin/collections/women-in-computing/edit",
    "/settings",
    "/reset-password/abc",
    "/auth/github?next=/legends",
    "/legends/new",
    "/legends/new?wikidata=Q7259",
    "/legends/alan-turing/edit",
    "/legends/alan-turing/edit?step=2",
  ])("blocks %s", (path) => {
    expect(allowed(path)).toBe(false);
  });

  it.each([
    "/",
    "/legends",
    "/legends/alan-turing",
    "/legends/alan-turing/history",
    "/legends/newton",
    "/legends/new-legend-name",
    "/legends/edith-clarke",
    "/u/edith",
    "/u/edit",
    "/collections/editors-picks",
    "/compare/alan-turing-vs-john-von-neumann",
    "/sitemap.xml",
  ])("allows %s", (path) => {
    expect(allowed(path)).toBe(true);
  });
});
