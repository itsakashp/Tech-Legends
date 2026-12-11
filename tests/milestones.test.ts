import { describe, expect, it } from "vitest";
import { CURATED } from "../scripts/data/curation";
import { getMilestone, MILESTONE_KINDS, MILESTONES, milestoneContext, milestonesFor, withPeople } from "@/lib/milestones";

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

  it("have readable, unique slugs and say why they mattered", () => {
    const slugs = MILESTONES.map((m) => m.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toEqual(expect.arrayContaining(["c", "c-plus-plus", "c-sharp", "unix", "dijkstras-algorithm", "artificial-intelligence-is-born", "analytical-engine"]));
    for (const m of MILESTONES) {
      expect(m.slug, m.title).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(m.why.length, m.title).toBeGreaterThan(40);
      expect(m.why.length, m.title).toBeLessThanOrEqual(220);
    }
    expect(getMilestone("UNIX")?.title).toBe("Unix");
    expect(getMilestone("nothing")).toBeUndefined();
  });

  it("gives a milestone its neighbours and nearest of the same kind", () => {
    const c = milestoneContext("unix")!;
    expect(c.prev?.year).toBeLessThanOrEqual(1969);
    expect(c.next?.year).toBeGreaterThanOrEqual(1969);
    expect(c.sameKind).toHaveLength(3);
    expect(c.sameKind.every((m) => m.kind === "software" && m.slug !== "unix")).toBe(true);
    expect(c.sameKind.map((m) => m.year)).toEqual([...c.sameKind.map((m) => m.year)].sort((a, b) => a - b));
    expect(milestoneContext("analytical-engine")?.prev).toBeNull();
    expect(milestoneContext("nope")).toBeNull();
  });

  it("resolves people and drops missing legends", () => {
    const [m] = withPeople([getMilestone("unix")!], [{ slug: "ken-thompson", name: "Ken Thompson", image: null }]);
    expect(m?.people).toEqual([{ slug: "ken-thompson", name: "Ken Thompson", image: null }]);
  });

  it("finds a legend's milestones", () => {
    expect(milestonesFor("alan-turing").map((m) => m.year)).toEqual([1936, 1950]);
    expect(milestonesFor("nobody")).toEqual([]);
  });
});
