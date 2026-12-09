import { describe, expect, it } from "vitest";
import { CURATED_COLLECTIONS } from "../scripts/data/collections";
import { CURATED } from "../scripts/data/curation";
import { collectionSchema } from "@/lib/collections";

describe("curated collections", () => {
  const slugs = new Set(CURATED.map((l) => l.slug));

  it.each(CURATED_COLLECTIONS.map((c) => [c.slug, c] as const))("%s is valid and only lists curated legends", (_slug, c) => {
    const parsed = collectionSchema.safeParse(c);
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    for (const item of c.items) expect(slugs.has(item.slug), item.slug).toBe(true);
  });

  it("have unique addresses", () => {
    const all = CURATED_COLLECTIONS.map((c) => c.slug);
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("collection validation", () => {
  const base = { title: "Test list", slug: "test-list", items: [{ slug: "a" }, { slug: "b" }] };

  it("accepts a minimal collection and fills defaults", () => {
    expect(collectionSchema.parse(base)).toEqual({ ...base, description: "", items: [{ slug: "a", note: "" }, { slug: "b", note: "" }] });
  });

  it("rejects bad addresses, duplicates and tiny lists", () => {
    expect(collectionSchema.safeParse({ ...base, slug: "Has Spaces" }).success).toBe(false);
    expect(collectionSchema.safeParse({ ...base, slug: "new" }).success).toBe(false);
    expect(collectionSchema.safeParse({ ...base, items: [{ slug: "a" }, { slug: "a" }] }).success).toBe(false);
    expect(collectionSchema.safeParse({ ...base, items: [{ slug: "a" }] }).success).toBe(false);
  });
});
