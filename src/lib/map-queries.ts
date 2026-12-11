import "server-only";
import { countryOf } from "@/lib/birthplaces";
import { eraForYear } from "@/lib/constants";
import { dbConnect } from "@/lib/db";
import { yearOf } from "@/lib/format";
import { getTimeline } from "@/lib/queries";
import { MAP_SIZE, project, regionBoxes, worldOutline } from "@/lib/world-map";
import { Legend } from "@/models/Legend";

export type BirthPoint = { slug: string; name: string; image: string | null; place: string; era: string; x: number; y: number };

export async function getBirthMap() {
  await dbConnect();
  const [legends, rows] = await Promise.all([
    getTimeline(),
    Legend.find({ "birthCoords.lat": { $exists: true } }).select("slug birthCoords").lean<{ slug?: string; birthCoords: { lat: number; lng: number } }[]>(),
  ]);
  const coords = new Map(rows.map((r) => [r.slug, r.birthCoords]));
  const points: BirthPoint[] = legends.flatMap((l) => {
    const c = coords.get(l.slug);
    const p = c ? project(c) : null;
    return p ? [{ slug: l.slug, name: l.name, image: l.image, place: l.POB, era: eraForYear(yearOf(l.born))?.id ?? "modern", ...p }] : [];
  });

  const byCountry = new Map<string, { slug: string; name: string }[]>();
  for (const l of legends) {
    const country = countryOf(l.POB);
    if (country) (byCountry.get(country) ?? byCountry.set(country, []).get(country)!).push({ slug: l.slug, name: l.name });
  }
  const countries = [...byCountry]
    .map(([country, people]) => ({ country, people }))
    .sort((a, b) => b.people.length - a.people.length || a.country.localeCompare(b.country));

  return { ...MAP_SIZE, outline: worldOutline(), regions: regionBoxes(), points, total: legends.length, countries };
}
