import "server-only";
import { getConnectionGraph } from "@/lib/connection-queries";
import { chainCandidates, longestChains, shortestChain, stepPhrase } from "@/lib/degrees";
import { getTimeline } from "@/lib/queries";

/** The two legends an address names and the chain between them (null when not linked). */
export async function getChain(pair: string) {
  const [legends, graph] = await Promise.all([getTimeline(), getConnectionGraph()]);
  const bySlug = new Map(legends.map((l) => [l.slug, l]));
  const found = chainCandidates(pair).find(([a, b]) => bySlug.has(a) && bySlug.has(b));
  if (!found) return null;
  const [a, b] = [bySlug.get(found[0])!, bySlug.get(found[1])!];
  const byId = new Map(legends.map((l) => [l.id, l]));
  const steps = shortestChain(graph.edges, a.id, b.id);
  const degree = (id: string) => graph.edges.filter((e) => e.from === id || e.to === id).length;
  return {
    a,
    b,
    connections: { a: degree(a.id), b: degree(b.id) },
    steps: steps?.map((s) => ({ person: byId.get(s.to)!, phrase: stepPhrase(s), note: s.edge.note })) ?? null,
  };
}

/** A few of the longest chains in the graph, as name pairs. */
export async function getSuggestedChains(limit = 4) {
  const [legends, graph] = await Promise.all([getTimeline(), getConnectionGraph()]);
  const byId = new Map(legends.map((l) => [l.id, l]));
  return longestChains(graph.edges, limit).flatMap((c) => {
    const [a, b] = [byId.get(c.from), byId.get(c.to)];
    return a && b ? [{ a: { slug: a.slug, name: a.name }, b: { slug: b.slug, name: b.name }, length: c.length }] : [];
  });
}
