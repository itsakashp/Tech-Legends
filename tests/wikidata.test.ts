import { describe, expect, it } from "vitest";
import {
  cleanDescription,
  fieldsFromLabels,
  formatPlace,
  isHuman,
  julianToGregorian,
  knownForFrom,
  parseWikidataQuery,
  personFromEntity,
  rankAwards,
  referencedIds,
  wikidataDate,
  type Claim,
  type WikidataEntity,
} from "@/lib/wikidata";

const item = (id: string, rank: Claim["rank"] = "normal"): Claim => ({
  rank,
  mainsnak: { snaktype: "value", datavalue: { value: { id } } },
});
const time = (t: string, precision = 11, calendar = "Q1985727"): Claim => ({
  rank: "normal",
  mainsnak: {
    snaktype: "value",
    datavalue: { value: { time: t, precision, calendarmodel: `http://www.wikidata.org/entity/${calendar}` } },
  },
});

describe("Wikidata input parsing", () => {
  it("reads item ids and links", () => {
    expect(parseWikidataQuery(" q7251 ")).toEqual({ kind: "id", id: "Q7251" });
    expect(parseWikidataQuery("https://www.wikidata.org/wiki/Q7251")).toEqual({ kind: "id", id: "Q7251" });
    expect(parseWikidataQuery("https://m.wikidata.org/wiki/Q34253?uselang=en")).toEqual({ kind: "id", id: "Q34253" });
  });

  it("reads Wikipedia article links in any language", () => {
    expect(parseWikidataQuery("https://en.wikipedia.org/wiki/Alan_Turing")).toEqual({
      kind: "wikipedia",
      lang: "en",
      title: "Alan Turing",
    });
    expect(parseWikidataQuery("https://fr.m.wikipedia.org/wiki/Ren%C3%A9_Descartes#Vie")).toEqual({
      kind: "wikipedia",
      lang: "fr",
      title: "René Descartes",
    });
  });

  it("searches plain text and rejects other links", () => {
    expect(parseWikidataQuery("Grace Hopper")).toEqual({ kind: "search", text: "Grace Hopper" });
    expect(parseWikidataQuery("https://example.com/wiki/Q1")).toBeNull();
    expect(parseWikidataQuery("   ")).toBeNull();
  });
});

describe("Wikidata dates", () => {
  it("reads day-precise Gregorian dates", () => {
    expect(wikidataDate(time("+1912-06-23T00:00:00Z").mainsnak!.datavalue!.value)).toEqual({ date: "1912-06-23" });
  });

  it("converts Julian calendar dates", () => {
    expect(julianToGregorian(1642, 12, 25)).toEqual({ y: 1643, m: 1, d: 4 });
    expect(wikidataDate(time("+1642-12-25T00:00:00Z", 11, "Q1985786").mainsnak!.datavalue!.value)).toEqual({
      date: "1643-01-04",
    });
  });

  it("reports year-only dates instead of inventing a day", () => {
    expect(wikidataDate(time("+1815-00-00T00:00:00Z", 9).mainsnak!.datavalue!.value)).toEqual({ year: 1815 });
    expect(wikidataDate(time("+1800-00-00T00:00:00Z", 7).mainsnak!.datavalue!.value)).toBeNull();
    expect(wikidataDate({ time: "nonsense" })).toBeNull();
  });
});

describe("Wikidata text helpers", () => {
  it("cleans descriptions for the Known for field", () => {
    expect(cleanDescription("British mathematician and computer scientist (1912–1954)")).toBe(
      "British mathematician and computer scientist",
    );
    expect(cleanDescription("american computer scientist")).toBe("American computer scientist");
    const long = cleanDescription("x ".repeat(80) + "end");
    expect(long.length).toBeLessThanOrEqual(90);
    expect(long.endsWith("…")).toBe(true);
  });

  it("prefers notable works that fit", () => {
    expect(knownForFrom(["Linux kernel", "Git"], "Finnish software engineer (born 1969)")).toBe("Linux kernel and Git");
    expect(knownForFrom(["A", "B", "C", "D"], "")).toBe("A, B and C");
    expect(knownForFrom(["y".repeat(95)], "Finnish software engineer (born 1969)")).toBe("Finnish software engineer");
  });

  it("maps occupations and fields of work to field tags", () => {
    expect(fieldsFromLabels(["programming language", "computer scientist", "Finnish software engineer"])).toEqual([
      "Programming Languages",
      "Software Engineering",
    ]);
    expect(
      fieldsFromLabels(["artificial intelligence", "cryptography", "mathematician", "entrepreneur", "operating system"]),
    ).toHaveLength(4);
  });

  it("puts the best-known awards first", () => {
    expect(rankAwards(["Smith's Prize", "Fellow of the Royal Society", "Turing Award", "Turing Award"])).toEqual([
      "Turing Award",
      "Fellow of the Royal Society",
      "Smith's Prize",
    ]);
    expect(rankAwards(Array.from({ length: 10 }, (_, i) => `Prize ${i}`))).toHaveLength(6);
  });

  it("formats birthplaces", () => {
    expect(formatPlace("Helsinki", "Finland")).toBe("Helsinki, Finland");
    expect(formatPlace("Singapore", "Singapore")).toBe("Singapore");
    expect(formatPlace("", "Finland")).toBe("Finland");
  });
});

describe("building form values from an entity", () => {
  const entity: WikidataEntity = {
    id: "Q34253",
    labels: { en: { value: "Linus Torvalds" } },
    descriptions: { en: { value: "Finnish software engineer (born 1969)" } },
    sitelinks: { enwiki: { url: "https://en.wikipedia.org/wiki/Linus_Torvalds" } },
    claims: {
      P31: [item("Q5")],
      P569: [time("+1969-12-28T00:00:00Z")],
      P19: [item("Q1757")],
      P18: [
        { rank: "normal", mainsnak: { snaktype: "value", datavalue: { value: "Second.jpg" } } },
        { rank: "preferred", mainsnak: { snaktype: "value", datavalue: { value: "Linus Torvalds (cropped).jpg" } } },
      ],
      P106: [item("Q5482740"), item("Q99", "deprecated")],
      P800: [item("Q14579"), item("Q186055")],
      P166: [item("Q1"), item("Q2")],
    },
  };
  const labels = {
    Q1757: "Helsinki",
    Q5482740: "programmer",
    Q99: "deprecated occupation",
    Q14579: "Linux kernel",
    Q186055: "Git",
    Q1: "Lovelace Medal",
    Q2: "Millennium Technology Prize",
  };

  it("collects the items it needs labels for, skipping deprecated statements", () => {
    expect(referencedIds(entity).sort()).toEqual(["Q1", "Q14579", "Q1757", "Q186055", "Q2", "Q5482740"].sort());
    expect(isHuman(entity)).toBe(true);
    expect(isHuman({ id: "Q1", claims: { P31: [item("Q515")] } })).toBe(false);
  });

  it("fills every form field Wikidata covers", () => {
    expect(personFromEntity(entity, labels, "Finland")).toEqual({
      id: "Q34253",
      name: "Linus Torvalds",
      knownFor: "Linux kernel and Git",
      born: "1969-12-28",
      died: "",
      POB: "Helsinki, Finland",
      fields: ["Software Engineering", "Operating Systems"],
      awards: ["Millennium Technology Prize", "Lovelace Medal"],
      sourceUrl: "https://en.wikipedia.org/wiki/Linus_Torvalds",
      image: "Linus Torvalds (cropped).jpg",
      notes: [],
    });
  });

  it("notes missing or imprecise birth dates", () => {
    const yearOnly = { ...entity, claims: { ...entity.claims, P569: [time("+1969-00-00T00:00:00Z", 9)] } };
    expect(personFromEntity(yearOnly, labels, "").notes).toEqual(["Wikidata only gives the year of birth (1969)."]);
    const none = { ...entity, claims: { ...entity.claims, P569: [] }, sitelinks: {} };
    const person = personFromEntity(none, labels, "");
    expect(person.notes).toEqual(["Wikidata has no date of birth for this person."]);
    expect(person.sourceUrl).toBe("https://www.wikidata.org/wiki/Q34253");
  });
});
