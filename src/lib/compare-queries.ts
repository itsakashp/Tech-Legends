import "server-only";
import { connectionsBetween } from "@/lib/compare";
import { getConnectionGraph } from "@/lib/connection-queries";
import { dbConnect } from "@/lib/db";
import { getTimeline } from "@/lib/queries";
import { Legend } from "@/models/Legend";

/** Everything the comparison page shows about two legends, or null if either doesn't exist. */
export async function getComparison(aSlug: string, bSlug: string) {
  await dbConnect();
  const [timeline, graph, extras] = await Promise.all([
    getTimeline(),
    getConnectionGraph(),
    Legend.find({ slug: { $in: [aSlug, bSlug] } })
      .select("slug awards")
      .lean<{ slug: string; awards?: string[] }[]>(),
  ]);
  const a = timeline.find((l) => l.slug === aSlug);
  const b = timeline.find((l) => l.slug === bSlug);
  if (!a || !b) return null;
  const awards = new Map(extras.map((e) => [e.slug, e.awards ?? []]));
  const names = new Map(timeline.map((l) => [l.id, { slug: l.slug, name: l.name }]));
  const { direct, mutual } = connectionsBetween(a.id, b.id, graph.edges);

  return {
    a: { ...a, awards: awards.get(a.slug) ?? [] },
    b: { ...b, awards: awards.get(b.slug) ?? [] },
    direct: direct.map((e) => ({ ...e, fromName: names.get(e.from)?.name ?? "", toName: names.get(e.to)?.name ?? "" })),
    mutual: mutual.flatMap((id) => (names.has(id) ? [names.get(id)!] : [])),
  };
}
