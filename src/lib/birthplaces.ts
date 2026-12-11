/** Birthplaces on a world map: picking the right Wikidata person, reading coordinates, grouping dots. */
import { claimValues, itemIds, wikidataDate, type WikidataEntity } from "@/lib/wikidata";

export type Coords = { lat: number; lng: number };

/** Coordinate location (P625) of a place, rounded to about a kilometre. */
export function coordinatesFrom(entity: WikidataEntity | undefined): Coords | null {
  const v = claimValues(entity?.claims, "P625")[0] as { latitude?: number; longitude?: number; globe?: string } | undefined;
  if (typeof v?.latitude !== "number" || typeof v.longitude !== "number") return null;
  if (v.globe && !v.globe.endsWith("/Q2")) return null; // Only places on Earth.
  const round = (n: number) => Math.round(n * 100) / 100;
  return { lat: round(v.latitude), lng: round(v.longitude) };
}

export const birthPlaceId = (entity: WikidataEntity | undefined) => itemIds(entity?.claims, "P19")[0] ?? null;

const birthYear = (entity: WikidataEntity) => {
  const d = wikidataDate(claimValues(entity.claims, "P569")[0]);
  return d ? ("year" in d ? d.year : Number(d.date.slice(0, 4))) : null;
};
const isHumanEntity = (entity: WikidataEntity) => itemIds(entity.claims, "P31").includes("Q5");

/** The one search result that is a person born in `year`; anything less certain is skipped. */
export function chooseMatch(entities: WikidataEntity[], year: number | null): string | null {
  if (year === null) return null;
  const hits = entities.filter((e) => isHumanEntity(e) && birthYear(e) === year);
  return hits.length === 1 ? hits[0]!.id : null;
}

/** "Taipei, Taiwan" → "Taiwan". */
export const countryOf = (pob: string) => pob.split(",").pop()?.trim() || "";

export type MapPoint = { slug: string; x: number; y: number };

/**
 * Groups dots within `radius` (in map units) of a group's first dot, so overlapping births share one
 * marker. Measuring from the first dot rather than the moving centre keeps groups from chaining
 * across a whole region.
 */
export function clusterPoints<T extends MapPoint>(points: T[], radius: number): { x: number; y: number; items: T[] }[] {
  const clusters: { x: number; y: number; items: T[] }[] = [];
  for (const p of [...points].sort((a, b) => (a.slug < b.slug ? -1 : 1))) {
    const near = clusters.find((c) => Math.hypot(c.items[0]!.x - p.x, c.items[0]!.y - p.y) <= radius);
    if (near) {
      near.items.push(p);
      near.x = near.items.reduce((s, i) => s + i.x, 0) / near.items.length;
      near.y = near.items.reduce((s, i) => s + i.y, 0) / near.items.length;
    } else {
      clusters.push({ x: p.x, y: p.y, items: [p] });
    }
  }
  return clusters;
}
