import { describe, expect, it } from "vitest";
import { FIELDS } from "@/lib/constants";
import { FIELD_BLURBS, fieldFromSlug, fieldOverview, fieldSlug } from "@/lib/fields";

describe("field slugs", () => {
  it("are readable, unique and round-trip", () => {
    expect(fieldSlug("Web & Internet")).toBe("web-and-internet");
    expect(fieldSlug("Human-Computer Interaction")).toBe("human-computer-interaction");
    const slugs = FIELDS.map(fieldSlug);
    expect(new Set(slugs).size).toBe(FIELDS.length);
    for (const f of FIELDS) expect(fieldFromSlug(fieldSlug(f))).toBe(f);
    expect(fieldFromSlug("Artificial-Intelligence")).toBe("Artificial Intelligence");
    expect(fieldFromSlug("cooking")).toBeUndefined();
  });

  it("every field has an introduction", () => {
    for (const f of FIELDS) expect(FIELD_BLURBS[f].length).toBeGreaterThan(40);
  });
});

describe("fieldOverview", () => {
  const legends = [
    { slug: "alan-turing", born: "1912-06-23T00:00:00.000Z", fields: ["Artificial Intelligence", "Algorithms & Theory", "Cryptography & Security"] },
    { slug: "john-mccarthy", born: "1927-09-04T00:00:00.000Z", fields: ["Artificial Intelligence", "Programming Languages"] },
    { slug: "geoffrey-hinton", born: "1947-12-06T00:00:00.000Z", fields: ["Artificial Intelligence", "Algorithms & Theory"] },
    { slug: "linus-torvalds", born: "1969-12-28T00:00:00.000Z", fields: ["Operating Systems", "Open Source"] },
  ];

  it("keeps the field's legends in order with their birth-year span", () => {
    const o = fieldOverview("Artificial Intelligence", legends);
    expect(o.legends.map((l) => l.slug)).toEqual(["alan-turing", "john-mccarthy", "geoffrey-hinton"]);
    expect([o.from, o.to]).toEqual([1912, 1947]);
  });

  it("collects milestones by its legends and ranks related fields by overlap", () => {
    const o = fieldOverview("Artificial Intelligence", legends);
    expect(o.milestones.map((m) => m.title)).toContain("Lisp");
    expect(o.milestones.every((m) => m.legends.some((s) => ["alan-turing", "john-mccarthy", "geoffrey-hinton"].includes(s)))).toBe(true);
    expect(o.related).toEqual(["Algorithms & Theory", "Cryptography & Security", "Programming Languages"]);
  });

  it("handles an empty field", () => {
    expect(fieldOverview("Hardware", legends)).toMatchObject({ legends: [], from: null, to: null, milestones: [], related: [] });
  });
});
