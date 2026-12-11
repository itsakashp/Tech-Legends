import "server-only";
import { Types } from "mongoose";
import { cache } from "react";
import { dbConnect } from "@/lib/db";
import { getTimeline } from "@/lib/queries";
import type { LegendCardData } from "@/lib/types";
import { Collection } from "@/models/Collection";

type Row = {
  _id: Types.ObjectId;
  slug: string;
  title: string;
  description?: string;
  items?: { legend: Types.ObjectId; note?: string }[];
  updatedAt?: Date;
};

export type CollectionSummary = { slug: string; title: string; description: string; count: number; covers: string[] };

const allCollections = cache(async () => {
  await dbConnect();
  return Collection.find({}).sort({ createdAt: 1 }).lean<Row[]>();
});

async function cardsById() {
  return new Map((await getTimeline()).map((l) => [l.id, l]));
}

/** Every collection with its size and a few portraits for its card. */
export async function listCollections(): Promise<CollectionSummary[]> {
  const [rows, cards] = await Promise.all([allCollections(), cardsById()]);
  return rows.map((r) => {
    const legends = (r.items ?? []).map((i) => cards.get(String(i.legend))).filter((l): l is LegendCardData => Boolean(l));
    return {
      slug: r.slug,
      title: r.title,
      description: r.description ?? "",
      count: legends.length,
      covers: legends.flatMap((l) => (l.image ? [l.image] : [])).slice(0, 4),
    };
  });
}

/** One collection with its legends in order, skipping any that were deleted. */
export async function getCollection(slug: string) {
  const [rows, cards] = await Promise.all([allCollections(), cardsById()]);
  const row = rows.find((r) => r.slug === slug.toLowerCase());
  if (!row) return null;
  return {
    id: String(row._id),
    slug: row.slug,
    title: row.title,
    description: row.description ?? "",
    updatedAt: row.updatedAt?.toISOString() ?? null,
    items: (row.items ?? []).flatMap((i) => {
      const legend = cards.get(String(i.legend));
      return legend ? [{ legend, note: i.note ?? "" }] : [];
    }),
  };
}

/** Collections that include a legend, for links on its page. */
export async function getCollectionsFor(legendId: string) {
  const rows = await allCollections();
  return rows.filter((r) => r.items?.some((i) => String(i.legend) === legendId)).map((r) => ({ slug: r.slug, title: r.title }));
}

/** Collections that share at least `min` legends with a set, most shared first. */
export async function collectionsFeaturing(legendIds: Set<string>, min = 2, limit = 3): Promise<CollectionSummary[]> {
  const [rows, summaries] = await Promise.all([allCollections(), listCollections()]);
  return rows
    .map((r, i) => ({ summary: summaries[i]!, shared: (r.items ?? []).filter((item) => legendIds.has(String(item.legend))).length }))
    .filter((c) => c.shared >= min)
    .sort((a, b) => b.shared - a.shared)
    .slice(0, limit)
    .map((c) => c.summary);
}
