import "server-only";
import { Types } from "mongoose";
import { cache } from "react";
import type { CurrentUser } from "@/lib/auth/session";
import { groupConnections, type ConnectionEdge, type ConnectionKind } from "@/lib/connections";
import { dbConnect } from "@/lib/db";
import { getTimeline } from "@/lib/queries";
import type { LegendCardData } from "@/lib/types";
import { Connection } from "@/models/Connection";

export type GraphNode = Pick<LegendCardData, "id" | "slug" | "name" | "knownFor" | "image" | "born" | "died" | "fields">;

type Row = {
  _id: Types.ObjectId;
  from: Types.ObjectId;
  to: Types.ObjectId;
  kind: ConnectionKind;
  note?: string;
  author?: Types.ObjectId;
};

const getEdges = cache(async (): Promise<(ConnectionEdge & { author: string | null })[]> => {
  await dbConnect();
  const rows = await Connection.find({}).sort({ _id: 1 }).lean<Row[]>();
  return rows.map((r) => ({
    id: String(r._id),
    kind: r.kind,
    from: String(r.from),
    to: String(r.to),
    note: r.note || "",
    author: r.author ? String(r.author) : null,
  }));
});

const toNode = ({ id, slug, name, knownFor, image, born, died, fields }: LegendCardData): GraphNode => ({
  id,
  slug,
  name,
  knownFor,
  image,
  born,
  died,
  fields,
});

/** Every legend with at least one connection, and every connection. */
export async function getConnectionGraph(): Promise<{ nodes: GraphNode[]; edges: ConnectionEdge[] }> {
  const [legends, edges] = await Promise.all([getTimeline(), getEdges()]);
  const linked = new Set(edges.flatMap((e) => [e.from, e.to]));
  const nodes = legends.filter((l) => linked.has(l.id)).map(toNode);
  const known = new Set(nodes.map((n) => n.id));
  return {
    nodes,
    edges: edges
      .filter((e) => known.has(e.from) && known.has(e.to))
      .map(({ id, kind, from, to, note }) => ({ id, kind, from, to, note })),
  };
}

/** One legend's connections, grouped for its page, with the ones this viewer may remove. */
export async function getLegendConnections(legendId: string, viewer: CurrentUser | null) {
  const [legends, edges] = await Promise.all([getTimeline(), getEdges()]);
  const byId = new Map(legends.map((l) => [l.id, toNode(l)]));
  const mine = edges.filter((e) => e.from === legendId || e.to === legendId);
  return {
    groups: groupConnections(legendId, mine, (id) => byId.get(id)),
    removable: mine.filter((e) => viewer && (viewer.role === "admin" || e.author === viewer.id)).map((e) => e.id),
  };
}
