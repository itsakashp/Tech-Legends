import { describe, expect, it } from "vitest";
import { CURATED } from "../scripts/data/curation";
import { MILESTONE_KINDS, MILESTONES, milestonesFor } from "@/lib/milestones";

describe("milestones", () => {
  const slugs = new Set(CURATED.map((l) => l.slug));

  it("are in year order with sensible years", () => {
    const years = MILESTONES.map((m) => m.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(years.every((y) => y >= 1800 && y <= new Date().getFullYear())).toBe(true);
  });

  it("only link curated legends and always link someone", () => {
    for (const m of MILESTONES) {
      expect(m.legends.length, m.title).toBeGreaterThan(0);
      for (const slug of m.legends) expect(slugs.has(slug), `${m.title}: ${slug}`).toBe(true);
    }
  });

  it("have short, unique titles and known kinds", () => {
    const titles = MILESTONES.map((m) => m.title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const m of MILESTONES) {
      expect(m.title.length, m.title).toBeLessThanOrEqual(60);
      expect(m.detail.length, m.title).toBeLessThanOrEqual(140);
      expect(Object.keys(MILESTONE_KINDS)).toContain(m.kind);
    }
  });

  it("finds a legend's milestones", () => {
    expect(milestonesFor("alan-turing").map((m) => m.year)).toEqual([1936, 1950]);
    expect(milestonesFor("nobody")).toEqual([]);
  });
});
