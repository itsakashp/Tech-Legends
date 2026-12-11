import "server-only";
import type { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { CitationFlag } from "@/models/CitationFlag";

type FlagRow = { _id: Types.ObjectId; legend: Types.ObjectId; claim: string; note?: string; createdAt: Date };

/** Open "citation needed" flags on one legend, oldest first. */
export async function getOpenCitations(legendId: string) {
  await dbConnect();
  const rows = await CitationFlag.find({ legend: legendId, status: "open" }).sort({ createdAt: 1 }).lean<FlagRow[]>();
  return rows.map((r) => ({ id: String(r._id), claim: r.claim }));
}

/** Number of open flags per legend id. */
export async function openCitationCounts(): Promise<Map<string, number>> {
  await dbConnect();
  const rows = await CitationFlag.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { status: "open" } },
    { $group: { _id: "$legend", n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
}

/** Every open flag, oldest first, for the admin queue. */
export async function getCitationQueue() {
  await dbConnect();
  const rows = await CitationFlag.find({ status: "open" })
    .sort({ createdAt: 1 })
    .populate<{ legend: { slug?: string; name: string; _id: Types.ObjectId } | null }>("legend", "slug name")
    .populate<{ reporter: { username: string } | null }>("reporter", "username")
    .lean();
  return rows.flatMap((r) =>
    r.legend
      ? [
          {
            id: String(r._id),
            claim: r.claim,
            note: r.note ?? "",
            createdAt: r.createdAt.toISOString(),
            legend: { slug: r.legend.slug || String(r.legend._id), name: r.legend.name },
            reporter: r.reporter?.username ?? null,
          },
        ]
      : [],
  );
}
