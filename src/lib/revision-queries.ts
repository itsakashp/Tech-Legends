import "server-only";
import { Types } from "mongoose";
import { canModify } from "@/lib/auth/guards";
import type { CurrentUser } from "@/lib/auth/session";
import { dbConnect, isObjectId } from "@/lib/db";
import { TRACKED, type Tracked, type TrackedKey } from "@/lib/revisions";
import { Legend } from "@/models/Legend";
import { Revision } from "@/models/Revision";

export type RevisionChange = { key: TrackedKey; before: string | string[]; after: string | string[] };

export type RevisionItem = {
  id: string;
  kind: "create" | "edit" | "suggestion" | "revert";
  status: "applied" | "pending" | "rejected" | "withdrawn";
  summary: string;
  author: string | null;
  reviewer: string | null;
  createdAt: string;
  reviewedAt: string | null;
  changes: RevisionChange[];
  canReview: boolean;
  canRevert: boolean;
  canWithdraw: boolean;
};

type Row = {
  _id: Types.ObjectId;
  kind: RevisionItem["kind"];
  status: RevisionItem["status"];
  summary?: string;
  before?: Partial<Tracked>;
  after?: Partial<Tracked>;
  author?: { _id: Types.ObjectId; username: string } | null;
  reviewer?: { username: string } | null;
  createdAt: Date;
  reviewedAt?: Date;
};

function changesOf(row: Row): RevisionChange[] {
  const after = row.after ?? {};
  const before = row.before ?? {};
  return TRACKED.filter((t) => t.key in after).map((t) => ({
    key: t.key,
    before: before[t.key] ?? (t.kind === "list" ? [] : ""),
    after: after[t.key] ?? (t.kind === "list" ? [] : ""),
  }));
}

/** A legend's history: every applied change for everyone, plus suggestions for the people involved. */
export async function getLegendHistory(param: string, viewer: CurrentUser | null) {
  await dbConnect();
  const filter = isObjectId(param) ? { _id: param } : { slug: param.toLowerCase() };
  const legend = await Legend.findOne(filter).select("name slug author").lean<{
    _id: Types.ObjectId;
    name: string;
    slug?: string;
    author?: Types.ObjectId;
  }>();
  if (!legend) return null;
  const mayModify = canModify(viewer, legend.author);

  const rows = await Revision.find({ legend: legend._id })
    .sort({ createdAt: -1 })
    .limit(200)
    .populate("author", "username")
    .populate("reviewer", "username")
    .lean<Row[]>();

  const items: RevisionItem[] = rows
    .filter((r) => r.status === "applied" || mayModify || (viewer && String(r.author?._id) === viewer.id))
    .map((r) => ({
      id: String(r._id),
      kind: r.kind,
      status: r.status,
      summary: r.summary ?? "",
      author: r.author?.username ?? null,
      reviewer: r.reviewer?.username ?? null,
      createdAt: r.createdAt.toISOString(),
      reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
      changes: changesOf(r),
      canReview: mayModify && r.status === "pending",
      canRevert: mayModify && r.status === "applied" && r.kind !== "create",
      canWithdraw: Boolean(viewer) && r.status === "pending" && String(r.author?._id) === viewer?.id,
    }));

  return {
    legend: { id: String(legend._id), slug: legend.slug || String(legend._id), name: legend.name },
    canModify: mayModify,
    items,
  };
}

/** Counts for the legend page: applied changes and suggestions waiting for review. */
export async function getRevisionCounts(legendId: string) {
  await dbConnect();
  const [applied, pending] = await Promise.all([
    Revision.countDocuments({ legend: legendId, status: "applied" }),
    Revision.countDocuments({ legend: legendId, status: "pending" }),
  ]);
  return { applied, pending };
}

/** Pending suggestions across the site, oldest first, for the admin queue. */
export async function getPendingSuggestions() {
  await dbConnect();
  const rows = await Revision.find({ status: "pending" })
    .sort({ createdAt: 1 })
    .limit(200)
    .populate("author", "username")
    .populate("legend", "name slug")
    .lean<(Row & { legend?: { _id: Types.ObjectId; name: string; slug?: string } | null })[]>();
  return rows
    .filter((r) => r.legend)
    .map((r) => ({
      id: String(r._id),
      summary: r.summary ?? "",
      author: r.author?.username ?? null,
      createdAt: r.createdAt.toISOString(),
      fields: changesOf(r).map((c) => TRACKED.find((t) => t.key === c.key)!.label),
      legend: { name: r.legend!.name, slug: r.legend!.slug || String(r.legend!._id) },
    }));
}
