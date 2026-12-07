import { describe, expect, it } from "vitest";
import { CURATED } from "../scripts/data/curation";
import { FIELDS, LIMITS } from "@/lib/constants";
import { RESERVED_SLUGS, slugify } from "@/lib/slug";
import { legendSchema } from "@/lib/validation";

describe("curated legend data", () => {
  it("has unique slugs, names and production ids", () => {
    const unique = (values: unknown[]) => new Set(values).size === values.length;
    expect(unique(CURATED.map((e) => e.slug))).toBe(true);
    expect(unique(CURATED.map((e) => e.name.toLowerCase()))).toBe(true);
    expect(unique(CURATED.filter((e) => e.id).map((e) => e.id))).toBe(true);
  });

  it.each(CURATED.map((e) => [e.name, e] as const))("%s passes the same validation as the legend form", (_name, e) => {
    const result = legendSchema.safeParse({
      name: e.name,
      born: e.born,
      died: e.died ?? "",
      POB: e.POB,
      knownFor: e.knownFor,
      fields: e.fields,
      about: e.bio,
      quote: e.quote ?? "",
      quoteSource: e.quoteSource ?? "",
      sourceUrl: e.sourceUrl,
      images: [],
    });
    expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
  });

  it.each(CURATED.map((e) => [e.name, e] as const))("%s has well-formed curated details", (_name, e) => {
    expect(e.slug).toBe(slugify(e.slug));
    expect(RESERVED_SLUGS.has(e.slug)).toBe(false);
    expect(e.fields.length).toBeGreaterThan(0);
    for (const f of e.fields) expect(FIELDS).toContain(f);
    expect(e.knownFor.length).toBeLessThanOrEqual(LIMITS.knownForChars);
    expect(e.bio.split(/\n{2,}/)).toHaveLength(3);
    expect(e.bio).not.toMatch(/\[\d+\]/);
    expect(e.sourceUrl).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
    if (e.quote) expect(e.quoteSource).toBeTruthy();
    if (e.portrait) expect(e.portrait.credit).toMatch(/ · (Public domain|CC BY|Attribution|Copyrighted free use)/);
  });

  it("gives every new legend a portrait, or records why there is none", () => {
    expect(CURATED.filter((e) => !e.id && !e.portrait && !e.noPortraitReason).map((e) => e.name)).toEqual([]);
  });
});
