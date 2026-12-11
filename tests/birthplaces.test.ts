import { describe, expect, it } from "vitest";
import { birthPlaceId, chooseMatch, clusterPoints, coordinatesFrom, countryOf } from "@/lib/birthplaces";
import type { WikidataEntity } from "@/lib/wikidata";

const claim = (value: unknown) => ({ rank: "normal", mainsnak: { snaktype: "value", datavalue: { value } } });
const person = (id: string, year: number | null, human = true): WikidataEntity =>
  ({
    id,
    claims: {
      P31: [claim({ id: human ? "Q5" : "Q15632617" })],
      ...(year ? { P569: [claim({ time: `+${year}-06-01T00:00:00Z`, precision: 11, calendarmodel: "http://www.wikidata.org/entity/Q1985727" })] } : {}),
      P19: [claim({ id: "Q84" })],
    },
  }) as unknown as WikidataEntity;

describe("birthplaces", () => {
  it("reads rounded coordinates on Earth only", () => {
    const place = (globe: string) =>
      ({ id: "Q84", claims: { P625: [claim({ latitude: 51.507222, longitude: -0.1275, globe })] } }) as unknown as WikidataEntity;
    expect(coordinatesFrom(place("http://www.wikidata.org/entity/Q2"))).toEqual({ lat: 51.51, lng: -0.13 });
    expect(coordinatesFrom(place("http://www.wikidata.org/entity/Q405"))).toBeNull();
    expect(coordinatesFrom(undefined)).toBeNull();
    expect(birthPlaceId(person("Q1", 1900))).toBe("Q84");
  });

  it("accepts only one person born in the right year", () => {
    expect(chooseMatch([person("Q1", 1815), person("Q2", null, false)], 1815)).toBe("Q1");
    expect(chooseMatch([person("Q1", 1815), person("Q3", 1815)], 1815)).toBeNull();
    expect(chooseMatch([person("Q1", 1814)], 1815)).toBeNull();
    expect(chooseMatch([person("Q1", 1815, false)], 1815)).toBeNull();
    expect(chooseMatch([person("Q1", 1815)], null)).toBeNull();
  });

  it("takes the country from a birthplace", () => {
    expect(countryOf("Taipei, Taiwan")).toBe("Taiwan");
    expect(countryOf("London")).toBe("London");
    expect(countryOf("")).toBe("");
  });

  it("groups nearby points and keeps far ones apart", () => {
    const clusters = clusterPoints(
      [
        { slug: "a", x: 100, y: 100 },
        { slug: "b", x: 104, y: 103 },
        { slug: "c", x: 300, y: 50 },
      ],
      8,
    );
    expect(clusters).toHaveLength(2);
    expect(clusters[0]).toMatchObject({ x: 102, y: 101.5 });
    expect(clusters[0]!.items.map((i) => i.slug)).toEqual(["a", "b"]);
    expect(clusterPoints([{ slug: "a", x: 0, y: 0 }, { slug: "b", x: 4, y: 0 }], 2)).toHaveLength(2);
    // A row of dots 6 apart doesn't chain into one group with a radius of 8.
    const row = Array.from({ length: 5 }, (_, i) => ({ slug: `p${i}`, x: i * 6, y: 0 }));
    expect(clusterPoints(row, 8).map((c) => c.items.length)).toEqual([2, 2, 1]);
  });
});
