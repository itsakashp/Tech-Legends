/** Six degrees: the shortest chain of recorded connections between two legends. */
import { kindInfo, type ConnectionEdge, type ConnectionKind } from "@/lib/connections";

/** "/degrees/ada-lovelace-to-linus-torvalds" style addresses. */
export const chainSlug = (a: string, b: string) => `${a}-to-${b}`;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Every way to split an address at "-to-" (slugs can contain "to"); the caller keeps the one whose legends exist. */
export function chainCandidates(pair: string): [string, string][] {
  const lower = pair.toLowerCase();
  const out: [string, string][] = [];
  for (let at = lower.indexOf("-to-"); at > 0; at = lower.indexOf("-to-", at + 1)) {
    const a = lower.slice(0, at);
    const b = lower.slice(at + 4);
    if (SLUG.test(a) && SLUG.test(b) && a !== b) out.push([a, b]);
  }
  return out;
}

type Edge = Pick<ConnectionEdge, "kind" | "from" | "to" | "note">;
export type ChainStep = { from: string; to: string; edge: Edge };

function adjacency(edges: Edge[]) {
  const adj = new Map<string, { id: string; edge: Edge }[]>();
  for (const edge of edges) {
    if (edge.from === edge.to) continue;
    (adj.get(edge.from) ?? adj.set(edge.from, []).get(edge.from)!).push({ id: edge.to, edge });
    (adj.get(edge.to) ?? adj.set(edge.to, []).get(edge.to)!).push({ id: edge.from, edge });
  }
  // Same answer every time: visit neighbours in id order.
  for (const list of adj.values()) list.sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
  return adj;
}

function bfs(adj: ReturnType<typeof adjacency>, start: string) {
  const prev = new Map<string, { id: string; edge: Edge } | null>([[start, null]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    for (const next of adj.get(queue[i]!) ?? []) {
      if (prev.has(next.id)) continue;
      prev.set(next.id, { id: queue[i]!, edge: next.edge });
      queue.push(next.id);
    }
  }
  return prev;
}

/** The shortest chain from one legend to another (by id), or null when they aren't linked at all. */
export function shortestChain(edges: Edge[], from: string, to: string): ChainStep[] | null {
  if (from === to) return [];
  const prev = bfs(adjacency(edges), from);
  if (!prev.has(to)) return null;
  const steps: ChainStep[] = [];
  for (let at = to; at !== from; ) {
    const p = prev.get(at)!;
    steps.unshift({ from: p.id, to: at, edge: p.edge });
    at = p.id;
  }
  return steps;
}

const PASSIVE: Record<ConnectionKind, string> = {
  influenced: "was influenced by",
  mentored: "was mentored by",
  collaborated: "worked with",
  cofounded: "co-founded a company with",
};

/** How one step reads in the direction of travel: "influenced", "was mentored by", "worked with". */
export function stepPhrase(step: ChainStep) {
  const info = kindInfo(step.edge.kind);
  if (info.symmetric) return step.edge.kind === "cofounded" ? "co-founded a company with" : info.verb;
  return step.edge.from === step.from ? info.verb : PASSIVE[step.edge.kind];
}

/** The pairs furthest apart (but still linked), for suggestions. Each legend appears at most once. */
export function longestChains(edges: Edge[], limit = 4) {
  const adj = adjacency(edges);
  const pairs: { from: string; to: string; length: number }[] = [];
  for (const start of [...adj.keys()].sort()) {
    const prev = bfs(adj, start);
    for (const id of prev.keys()) {
      if (id <= start) continue;
      let length = 0;
      for (let at = id; at !== start; at = prev.get(at)!.id) length++;
      pairs.push({ from: start, to: id, length });
    }
  }
  pairs.sort((a, b) => b.length - a.length || (a.from + a.to < b.from + b.to ? -1 : 1));
  const used = new Set<string>();
  const out: typeof pairs = [];
  for (const p of pairs) {
    if (out.length >= limit) break;
    if (used.has(p.from) || used.has(p.to)) continue;
    used.add(p.from).add(p.to);
    out.push(p);
  }
  return out;
}
