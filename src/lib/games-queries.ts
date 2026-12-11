import "server-only";
import { maskName } from "@/lib/daily-game";
import { dbConnect } from "@/lib/db";
import type { GamePerson, Quoted } from "@/lib/games";
import { getTimeline } from "@/lib/queries";
import { Legend } from "@/models/Legend";

export type GameLegend = GamePerson & { image: string | null; knownFor: string };

export async function getGamePeople(): Promise<GameLegend[]> {
  return (await getTimeline()).map(({ slug, name, born, image, knownFor }) => ({ slug, name, born, image, knownFor }));
}

/** Legends with a quote, with their own name hidden in it. */
export async function getQuoted(people: GameLegend[]): Promise<Quoted[]> {
  await dbConnect();
  const rows = await Legend.find({ quote: { $nin: [null, ""] } }).select("slug quote").lean<{ slug?: string; quote: string }[]>();
  const bySlug = new Map(people.map((p) => [p.slug, p]));
  return rows.flatMap((r) => {
    const p = r.slug ? bySlug.get(r.slug) : undefined;
    return p ? [{ slug: p.slug, name: p.name, born: p.born, quote: maskName(r.quote, p.name) }] : [];
  });
}
