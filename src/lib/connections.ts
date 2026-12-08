/** Relationships between legends: kinds, wording, grouping and the graph layout. */
import { z } from "zod";

export const CONNECTION_KINDS = [
  { id: "influenced", symmetric: false, outLabel: "Influenced", inLabel: "Influenced by", verb: "influenced" },
  { id: "mentored", symmetric: false, outLabel: "Mentor of", inLabel: "Student of", verb: "mentored" },
  { id: "collaborated", symmetric: true, outLabel: "Worked with", inLabel: "Worked with", verb: "worked with" },
  { id: "cofounded", symmetric: true, outLabel: "Co-founded with", inLabel: "Co-founded with", verb: "co-founded with" },
] as const;

export type ConnectionKind = (typeof CONNECTION_KINDS)[number]["id"];
export const KIND_IDS = CONNECTION_KINDS.map((k) => k.id) as [ConnectionKind, ...ConnectionKind[]];
export const kindInfo = (id: ConnectionKind) => CONNECTION_KINDS.find((k) => k.id === id)!;

export const NOTE_CHARS = 140;

/** How the form phrases a relation, from the point of view of the legend being viewed. */
export const RELATIONS = [
  { id: "influenced:out", label: "influenced" },
  { id: "influenced:in", label: "was influenced by" },
  { id: "mentored:out", label: "mentored" },
  { id: "mentored:in", label: "was mentored by" },
  { id: "collaborated:out", label: "worked with" },
  { id: "cofounded:out", label: "co-founded a company with" },
] as const;
export type RelationId = (typeof RELATIONS)[number]["id"];

export const connectionSchema = z.object({
  relation: z.enum(RELATIONS.map((r) => r.id) as [RelationId, ...RelationId[]], { message: "Pick how they're connected" }),
  other: z.string().trim().min(1, "Pick a legend").max(120),
  note: z.string().trim().max(NOTE_CHARS, `Keep the note under ${NOTE_CHARS} characters`).default(""),
});

/**
 * Turns "this legend <relation> other" into a stored edge. Symmetric kinds are stored with the
 * smaller id first so the same pair can't be saved twice in opposite directions.
 */
export function toEdge(relation: RelationId, self: string, other: string) {
  const [kind, dir] = relation.split(":") as [ConnectionKind, "out" | "in"];
  return dir === "out" ? normalizeEdge(kind, self, other) : normalizeEdge(kind, other, self);
}

export function normalizeEdge(kind: ConnectionKind, from: string, to: string): { kind: ConnectionKind; from: string; to: string } {
  return kindInfo(kind).symmetric && from > to ? { kind, from: to, to: from } : { kind, from, to };
}

export type ConnectionEdge = { id: string; kind: ConnectionKind; from: string; to: string; note: string };

export type LegendConnection<T> = { id: string; kind: ConnectionKind; label: string; note: string; other: T };

/** One legend's connections, grouped under labels like "Influenced by" or "Worked with", in kind order. */
export function groupConnections<T>(
  legendId: string,
  edges: ConnectionEdge[],
  lookup: (id: string) => T | undefined,
): { label: string; kind: ConnectionKind; items: LegendConnection<T>[] }[] {
  const groups = new Map<string, { label: string; kind: ConnectionKind; order: number; items: LegendConnection<T>[] }>();
  for (const edge of edges) {
    if (edge.from !== legendId && edge.to !== legendId) continue;
    const outgoing = edge.from === legendId;
    const other = lookup(outgoing ? edge.to : edge.from);
    if (!other) continue;
    const info = kindInfo(edge.kind);
    const label = outgoing ? info.outLabel : info.inLabel;
    // Incoming directed edges ("Influenced by", "Student of") come before outgoing ones.
    const order = CONNECTION_KINDS.indexOf(info) * 2 + (info.symmetric || !outgoing ? 0 : 1);
    if (!groups.has(label)) groups.set(label, { label, kind: edge.kind, order, items: [] });
    groups.get(label)!.items.push({ id: edge.id, kind: edge.kind, label, note: edge.note, other });
  }
  return [...groups.values()].sort((a, b) => a.order - b.order).map(({ label, kind, items }) => ({ label, kind, items }));
}

/** Small seeded PRNG so the layout is the same on the server, the client and in tests. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Force-directed layout (Fruchterman–Reingold with gentle gravity). Deterministic for a given input.
 * Coordinates are centred on 0,0; callers scale them to fit. `aspect` is the target width / height.
 */
export function layoutGraph(
  count: number,
  links: [number, number][],
  { iterations = 400, seed = 7, aspect = 1, gravity = 0.14 } = {},
) {
  const rand = mulberry32(seed);
  const size = 140 * Math.sqrt(Math.max(count, 1));
  const k = size / Math.sqrt(Math.max(count, 1));
  const pos = Array.from({ length: count }, (_, i) => {
    const angle = (i / Math.max(count, 1)) * Math.PI * 2;
    const radius = size * 0.35 * (0.6 + rand() * 0.4);
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
  let temperature = size / 8;
  const cooling = Math.pow(0.02, 1 / iterations);

  for (let iter = 0; iter < iterations; iter++) {
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        let dx = pos[i]!.x - pos[j]!.x;
        let dy = pos[i]!.y - pos[j]!.y;
        let d = Math.hypot(dx, dy);
        if (d < 0.01) {
          dx = rand() - 0.5;
          dy = rand() - 0.5;
          d = Math.hypot(dx, dy);
        }
        const force = (k * k) / d;
        disp[i]!.x += (dx / d) * force;
        disp[i]!.y += (dy / d) * force;
        disp[j]!.x -= (dx / d) * force;
        disp[j]!.y -= (dy / d) * force;
      }
    }
    for (const [a, b] of links) {
      const dx = pos[a]!.x - pos[b]!.x;
      const dy = pos[a]!.y - pos[b]!.y;
      const d = Math.max(Math.hypot(dx, dy), 0.01);
      const force = (d * d) / k;
      disp[a]!.x -= (dx / d) * force;
      disp[a]!.y -= (dy / d) * force;
      disp[b]!.x += (dx / d) * force;
      disp[b]!.y += (dy / d) * force;
    }
    for (let i = 0; i < count; i++) {
      // Gravity keeps separate clusters from drifting off; pulling harder vertically widens the
      // layout to suit the viewport's aspect ratio.
      disp[i]!.x -= pos[i]!.x * gravity * (k / 10);
      disp[i]!.y -= pos[i]!.y * gravity * aspect * (k / 10);
      const d = Math.hypot(disp[i]!.x, disp[i]!.y);
      if (d > 0) {
        const step = Math.min(d, temperature);
        pos[i]!.x += (disp[i]!.x / d) * step;
        pos[i]!.y += (disp[i]!.y / d) * step;
      }
    }
    temperature *= cooling;
  }
  return pos;
}
